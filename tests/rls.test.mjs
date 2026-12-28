// Database security tests: runs every migration on an in-memory PostgreSQL
// (PGlite) with minimal Supabase stubs (auth schema, roles, storage), then
// checks Row Level Security and the guard triggers as anon / user / admin.
//
//   npm test
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const MIG = join(import.meta.dirname, "..", "supabase", "migrations");

const SUPABASE_STUBS = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

create schema auth;
grant usage on schema auth to anon, authenticated;
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text, raw_user_meta_data jsonb, email_confirmed_at timestamptz,
  confirmation_sent_at timestamptz);
create function auth.jwt() returns jsonb language sql stable as
  $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;

create schema storage;
grant usage on schema storage to anon, authenticated;
create table storage.buckets (id text primary key, name text, public boolean,
  file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
grant all on storage.objects to authenticated;
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as
  $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
`;

const U = {
  alice: "00000000-0000-0000-0000-00000000000a",
  bob: "00000000-0000-0000-0000-00000000000b",
  admin: "00000000-0000-0000-0000-0000000000ad",
};

async function asRole(role, sub, aal = "aal1") {
  await db.exec("reset role");
  const claims = sub ? JSON.stringify({ sub, role, aal }) : "";
  await db.query("select set_config('request.jwt.claims', $1, false)", [claims]);
  await db.exec(`set role ${role}`);
}
const asAnon = () => asRole("anon", null);
const asUser = (id, aal) => asRole("authenticated", id, aal);
async function asSystem() {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claims', '', false)");
}

async function rejects(promise, re) {
  await assert.rejects(promise, (e) => (re ? re.test(e.message) : true));
}

let cityId;
const tournament = (over = {}) => ({
  slug: "t-" + Math.random().toString(36).slice(2, 8),
  title: "Moncton Fall Classic",
  summary: "A friendly doubles tournament for all levels.",
  organizer_name: "Moncton Pickleball",
  city_id: cityId,
  venue_name: "CEPS",
  venue_address: "18 Antonine-Maillet Ave, Moncton",
  start_date: "2099-06-01",
  start_time: "09:00",
  court_type: "indoor",
  levels: "{3.0,3.5}",
  categories: "{mixed_doubles}",
  is_free: true,
  registration_url: "https://example.org/register",
  ...over,
});

async function insertTournament(row) {
  const cols = Object.keys(row);
  const sql = `insert into public.tournaments (owner_id, ${cols.join(",")})
    values (auth.uid(), ${cols.map((_, i) => "$" + (i + 1)).join(",")}) returning *`;
  return (await db.query(sql, Object.values(row))).rows[0];
}

before(async () => {
  await db.exec(SUPABASE_STUBS);
  for (const f of readdirSync(MIG).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(join(MIG, f), "utf8"));
  }
  await db.query(
    `insert into auth.users (id, email, raw_user_meta_data) values
      ($1, 'alice@example.com', '{"display_name":"Alice","locale":"fr","terms_accepted":"true"}'),
      ($2, 'bob@example.com',   '{"display_name":"Bob"}'),
      ($3, 'admin@example.com', '{"display_name":"Admin"}')`,
    [U.alice, U.bob, U.admin],
  );
  await db.query("update public.profiles set role = 'admin' where id = $1", [U.admin]);
  cityId = (await db.query("select id from public.cities where slug = 'moncton'")).rows[0].id;
});

test("sign-up trigger creates a profile with locale and terms", async () => {
  await asSystem();
  const { rows } = await db.query("select * from public.profiles where id = $1", [U.alice]);
  assert.equal(rows[0].display_name, "Alice");
  assert.equal(rows[0].preferred_locale, "fr");
  assert.ok(rows[0].terms_accepted_at);
});

test("cities are seeded and public", async () => {
  await asAnon();
  const { rows } = await db.query("select count(*)::int n from public.cities");
  assert.ok(rows[0].n > 150);
});

test("owner cannot self-publish or set admin-only fields", async () => {
  await asUser(U.alice);
  const t = await insertTournament(tournament({ status: "published", verified: true, featured_until: "2099-01-01" }));
  assert.equal(t.status, "pending");
  assert.equal(t.verified, false);
  assert.equal(t.featured_until, null);
  assert.equal(t.owner_id, U.alice);
  await rejects(db.query("update public.tournaments set status = 'published' where id = $1", [t.id]), /status_not_allowed/);
});

test("anon sees only published listings; other users cannot see pending ones", async () => {
  await asUser(U.alice);
  const t = await insertTournament(tournament());
  await asAnon();
  assert.equal((await db.query("select * from public.tournaments where id = $1", [t.id])).rows.length, 0);
  await asUser(U.bob);
  assert.equal((await db.query("select * from public.tournaments where id = $1", [t.id])).rows.length, 0);
  await asUser(U.alice);
  assert.equal((await db.query("select * from public.tournaments where id = $1", [t.id])).rows.length, 1);
});

test("anon cannot insert listings", async () => {
  await asAnon();
  await rejects(insertTournament(tournament()));
});

test("users cannot edit or delete someone else's listing (IDOR)", async () => {
  await asUser(U.alice);
  const t = await insertTournament(tournament());
  await asUser(U.bob);
  const upd = await db.query("update public.tournaments set title = 'Hacked title' where id = $1 returning id", [t.id]);
  assert.equal(upd.rows.length, 0);
  const del = await db.query("delete from public.tournaments where id = $1 returning id", [t.id]);
  assert.equal(del.rows.length, 0);
  // and cannot insert a listing owned by Alice
  const r = await db.query(
    `insert into public.tournaments (owner_id, slug, title, summary, organizer_name, city_id, venue_name, venue_address,
       start_date, start_time, court_type, levels, categories, is_free, registration_url)
     values ($1, 'spoof-xyz', 'Spoofed', 'Spoofed listing summary', 'Xavier', $2, 'Venue', 'Somewhere 1', '2099-01-01', '10:00',
       'indoor', '{all}', '{other}', true, 'https://x.org') returning owner_id`, [U.alice, cityId]);
  assert.equal(r.rows[0].owner_id, U.bob, "owner_id is forced to the caller");
});

test("admin without MFA (aal1) has no admin rights", async () => {
  await asUser(U.alice);
  const t = await insertTournament(tournament());
  await asUser(U.admin, "aal1");
  assert.equal((await db.query("select public.is_admin() a")).rows[0].a, false);
  assert.equal((await db.query("select * from public.tournaments where id = $1", [t.id])).rows.length, 0);
  await rejects(db.query("select public.admin_stats()"), /forbidden/);
});

test("admin with MFA approves, and the action is audited", async () => {
  await asUser(U.alice);
  const t = await insertTournament(tournament());
  await asUser(U.admin, "aal2");
  const r = await db.query("update public.tournaments set status = 'published' where id = $1 returning *", [t.id]);
  assert.equal(r.rows[0].status, "published");
  assert.ok(r.rows[0].published_at);
  const log = await db.query("select * from public.audit_logs where target_id = $1", [t.id]);
  assert.equal(log.rows[0].action, "status:published");
  assert.equal(log.rows[0].actor_id, U.admin);
  await asAnon();
  assert.equal((await db.query("select * from public.tournaments where id = $1", [t.id])).rows.length, 1);
});

test("rejection requires a reason", async () => {
  await asUser(U.alice);
  const t = await insertTournament(tournament());
  await asUser(U.admin, "aal2");
  await rejects(db.query("update public.tournaments set status = 'rejected' where id = $1", [t.id]), /rejection_reason_required/);
  const r = await db.query(
    "update public.tournaments set status = 'rejected', rejection_reason = 'Missing venue' where id = $1 returning status", [t.id]);
  assert.equal(r.rows[0].status, "rejected");
});

test("important edit on a published listing triggers a new review; minor edit does not", async () => {
  await asUser(U.alice);
  const t = await insertTournament(tournament());
  await asUser(U.admin, "aal2");
  await db.query("update public.tournaments set status = 'published' where id = $1", [t.id]);
  await asUser(U.alice);
  let r = await db.query("update public.tournaments set registration_status = 'full' where id = $1 returning status", [t.id]);
  assert.equal(r.rows[0].status, "published", "minor change keeps it published");
  r = await db.query("update public.tournaments set venue_address = '1 Other Street, Moncton' where id = $1 returning status", [t.id]);
  assert.equal(r.rows[0].status, "pending", "important change goes back to review");
});

test("times, end date, fee and deadline can change on a published tournament without review", async () => {
  await asUser(U.alice);
  const t = await insertTournament(tournament());
  await asUser(U.admin, "aal2");
  await db.query("update public.tournaments set status = 'published' where id = $1", [t.id]);
  await asUser(U.alice);
  let r = await db.query(
    `update public.tournaments set start_time = '09:30', end_date = start_date + 1, end_time = '17:00',
       is_free = false, entry_fee = 42, registration_deadline = start_date - 2, max_participants = 64,
       status = 'pending'
     where id = $1 returning status`, [t.id]);
  assert.equal(r.rows[0].status, "published", "practical details stay published even if the app sends 'pending'");
  for (const [col, val] of [["title", "Nouveau titre du tournoi"], ["registration_url", "https://example.com/new"], ["start_date", "2031-01-01"]]) {
    await asUser(U.admin, "aal2");
    await db.query("update public.tournaments set status = 'published' where id = $1", [t.id]);
    await asUser(U.alice);
    r = await db.query(`update public.tournaments set ${col} = $2 where id = $1 returning status`, [t.id, val]);
    assert.equal(r.rows[0].status, "pending", `${col} still needs a review`);
  }
});

test("owner can cancel and delete own listing", async () => {
  await asUser(U.alice);
  const t = await insertTournament(tournament());
  let r = await db.query("update public.tournaments set status = 'cancelled' where id = $1 returning status", [t.id]);
  assert.equal(r.rows[0].status, "cancelled");
  r = await db.query("delete from public.tournaments where id = $1 returning id", [t.id]);
  assert.equal(r.rows.length, 1);
});

test("official tournament cannot be published without a verified sanction", async () => {
  await asUser(U.alice);
  const t = await insertTournament(tournament({
    kind: "official", sanctioning_body: "Pickleball Canada", sanction_proof_url: "https://example.org/sanction" }));
  await asUser(U.admin, "aal2");
  await rejects(db.query("update public.tournaments set status = 'published' where id = $1", [t.id]), /official_requires_verified_sanction/);
  const r = await db.query(
    "update public.tournaments set status = 'published', sanction_verified = true where id = $1 returning *", [t.id]);
  assert.equal(r.rows[0].sanction_verified, true);
  assert.ok(r.rows[0].sanction_verified_at);
  // owner editing the sanction resets verification and sends it back to review
  await asUser(U.alice);
  const e = await db.query("update public.tournaments set sanctioning_body = 'Other body' where id = $1 returning *", [t.id]);
  assert.equal(e.rows[0].sanction_verified, false);
  assert.equal(e.rows[0].status, "pending");
});

test("official tournament requires sanction fields", async () => {
  await asUser(U.alice);
  await rejects(insertTournament(tournament({ kind: "official" })), /tournaments_official/);
});

test("contact or registration link is required", async () => {
  await asUser(U.alice);
  await rejects(insertTournament(tournament({ registration_url: null })), /tournaments_contact/);
});

test("unsafe URLs are rejected by the database", async () => {
  await asUser(U.alice);
  await rejects(insertTournament(tournament({ registration_url: "javascript:alert(1)" })));
});

test("users cannot promote themselves or unsuspend themselves", async () => {
  await asUser(U.bob);
  await db.query("update public.profiles set role = 'admin', is_suspended = false, display_name = 'Bobby' where id = $1", [U.bob]);
  await asSystem();
  const { rows } = await db.query("select role, display_name from public.profiles where id = $1", [U.bob]);
  assert.equal(rows[0].role, "user");
  assert.equal(rows[0].display_name, "Bobby");
  await asUser(U.bob);
  assert.equal((await db.query("select * from public.profiles where id = $1", [U.alice])).rows.length, 0,
    "cannot read other profiles");
});

test("suspended user cannot create listings", async () => {
  await asUser(U.admin, "aal2");
  await db.query("update public.profiles set is_suspended = true where id = $1", [U.bob]);
  await asUser(U.bob);
  await rejects(insertTournament(tournament()));
  await asUser(U.admin, "aal2");
  await db.query("update public.profiles set is_suspended = false where id = $1", [U.bob]);
  const log = await db.query("select action from public.audit_logs where target_id = $1 order by id", [U.bob]);
  assert.deepEqual(log.rows.map((r) => r.action), ["suspend", "unsuspend"]);
});

test("anyone can report; only admins read reports", async () => {
  await asAnon();
  await db.query("insert into public.reports (listing_type, listing_id, reason) values ('club', gen_random_uuid(), 'fraudulent')");
  await rejects(db.query(
    "insert into public.reports (listing_type, listing_id, reason, status) values ('club', gen_random_uuid(), 'other', 'resolved')"));
  assert.equal((await db.query("select * from public.reports")).rows.length, 0);
  await asUser(U.admin, "aal2");
  assert.ok((await db.query("select * from public.reports")).rows.length >= 1);
});

test("audit log and rate limits are not writable from the API", async () => {
  await asUser(U.alice);
  await rejects(db.query("insert into public.audit_logs (action, target_type) values ('x', 'y')"));
  await rejects(db.query("select * from public.rate_limits"));
  assert.equal((await db.query("select * from public.audit_logs")).rows.length, 0);
});

test("rate limiter allows N calls per window", async () => {
  await asAnon();
  const results = [];
  for (let i = 0; i < 4; i++) {
    results.push((await db.query("select public.check_rate_limit('test:ip', 3, 60) ok")).rows[0].ok);
  }
  assert.deepEqual(results, [true, true, true, false]);
});

test("view tracking counts only published listings and owners can read their stats", async () => {
  await asUser(U.alice);
  const t = await insertTournament(tournament());
  await asAnon();
  await db.query("select public.track_listing_event('tournament', $1, 'view')", [t.id]);
  await asUser(U.admin, "aal2");
  await db.query("update public.tournaments set status = 'published' where id = $1", [t.id]);
  await asAnon();
  await db.query("select public.track_listing_event('tournament', $1, 'view')", [t.id]);
  await db.query("select public.track_listing_event('tournament', $1, 'click')", [t.id]);
  assert.equal((await db.query("select * from public.listing_views")).rows.length, 0, "anon cannot read stats");
  await asUser(U.alice);
  const { rows } = await db.query("select views, outbound_clicks from public.listing_views where listing_id = $1", [t.id]);
  assert.deepEqual(rows[0], { views: 1, outbound_clicks: 1 });
  await asUser(U.bob);
  assert.equal((await db.query("select * from public.listing_views where listing_id = $1", [t.id])).rows.length, 0);
});

test("past tournaments expire", async () => {
  await asUser(U.alice);
  const t = await insertTournament(tournament({ start_date: "2020-01-01" }));
  await asUser(U.admin, "aal2");
  await db.query("update public.tournaments set status = 'published' where id = $1", [t.id]);
  await asSystem();
  await db.query("select public.expire_past_tournaments()");
  const { rows } = await db.query("select status from public.tournaments where id = $1", [t.id]);
  assert.equal(rows[0].status, "expired");
  await asUser(U.alice);
  await rejects(db.query("update public.tournaments set status = 'pending' where id = $1", [t.id]), /listing_expired/);
  await asAnon();
  await rejects(db.query("select public.expire_past_tournaments()"));
});

test("groups and clubs follow the same rules", async () => {
  await asUser(U.alice);
  const g = (await db.query(
    `insert into public.play_groups (owner_id, slug, title, summary, city_id, levels, group_type, frequency, group_lang,
      is_free, accepts_new_members, contact_email, status)
     values (auth.uid(), 'g-1', 'Tuesday Dinkers', 'Casual doubles every Tuesday night.', $1, '{all}', 'recreational',
      'weekly', 'bilingual', true, true, 'group@example.org', 'published') returning *`, [cityId])).rows[0];
  assert.equal(g.status, "pending");
  const c = (await db.query(
    `insert into public.clubs (owner_id, slug, title, summary, city_id, address, court_type, languages, levels,
      accepts_new_members, website_url, verified)
     values (auth.uid(), 'c-1', 'Club Pickleball Dieppe', 'Club with 6 indoor courts and lessons.', $1, '1 Rue Main, Dieppe',
      'indoor', '{fr,en}', '{all}', true, 'https://club.example.org', true) returning *`, [cityId])).rows[0];
  assert.equal(c.verified, false);
  await asUser(U.admin, "aal2");
  const v = await db.query("update public.clubs set verified = true, status = 'published' where id = $1 returning *", [c.id]);
  assert.equal(v.rows[0].verified, true);
  assert.ok(v.rows[0].verified_at);
  await asUser(U.bob);
  assert.equal((await db.query("update public.play_groups set title = 'x' where id = $1 returning id", [g.id])).rows.length, 0);
});

test("storage: users write only in their own folder", async () => {
  await asUser(U.alice);
  await db.query(`insert into storage.objects (bucket_id, name) values ('listing-images', $1)`, [`${U.alice}/a.webp`]);
  await rejects(db.query(`insert into storage.objects (bucket_id, name) values ('listing-images', $1)`, [`${U.bob}/a.webp`]));
});

test("account deletion cascades to profile and listings", async () => {
  await asUser(U.bob);
  await insertTournament(tournament());
  await db.query("select public.delete_my_account()");
  await asSystem();
  assert.equal((await db.query("select * from public.profiles where id = $1", [U.bob])).rows.length, 0);
  assert.equal((await db.query("select * from public.tournaments where owner_id = $1", [U.bob])).rows.length, 0);
  await asAnon();
  await rejects(db.query("select public.delete_my_account()"));
});

test("admin RPCs work with MFA", async () => {
  await asUser(U.admin, "aal2");
  const s = (await db.query("select public.admin_stats() s")).rows[0].s;
  assert.ok(s.users_total >= 2);
  const users = (await db.query("select * from public.admin_list_users('alice', 10)")).rows;
  assert.equal(users[0].email, "alice@example.com");
  await asUser(U.alice);
  await rejects(db.query("select * from public.admin_list_users(null, 10)"), /forbidden/);
  await rejects(db.query("select * from public.admin_user_contact($1)", [U.admin]), /forbidden/);
});

test("anonymous visitor counts: unique per window, admin-only", async () => {
  await asAnon();
  // today: one new browser, one back after 3 days, one back after 20 days, one back after 60 days
  for (const gap of [null, 3, 20, 60]) await db.query("select public.track_visit($1)", [gap]);
  await db.query("select public.track_visit(0)"); // same-day repeat: ignored
  await rejects(db.query("select * from public.site_visits"));
  await rejects(db.query("select public.admin_visit_stats()"));
  // 5 days ago: one browser back after 10 days, one back after 2 days
  await asSystem();
  await db.query(`insert into public.site_visits (day, gap, visitors)
                  values ((now() at time zone 'America/Moncton')::date - 5, 10, 1),
                         ((now() at time zone 'America/Moncton')::date - 5, 2, 1)`);
  await asUser(U.alice);
  await rejects(db.query("select public.admin_visit_stats()"), /forbidden/);
  await asUser(U.admin, "aal2");
  const s = (await db.query("select public.admin_visit_stats() s")).rows[0].s;
  assert.equal(s.visitors_today, 4);
  // A visit counts in a window only if the previous visit was before the window started.
  // 7 days (from today-6): today new / 20 / 60 (not 3) + day-5 gaps 10 and 2 (prev. day-15, day-7)
  assert.equal(s.visitors_7d, 5);
  // 30 days (from today-29): today new / 60 only
  assert.equal(s.visitors_30d, 2);
  assert.equal(s.visitors_total, 1);
  const daily = (await db.query("select * from public.admin_visit_daily()")).rows;
  assert.equal(daily.length, 30);
  assert.equal(Number(daily[29].visitors), 4);
  assert.equal(Number(daily[24].visitors), 2);
  await asUser(U.alice);
  await rejects(db.query("select * from public.admin_visit_daily()"), /forbidden/);
});

test("all-time figures and unconfirmed accounts: admin-only", async () => {
  for (const f of ["admin_all_time_stats", "admin_unconfirmed_users"]) {
    await asAnon();
    await rejects(db.query(`select * from public.${f}()`), /permission denied/);
    await asUser(U.alice);
    await rejects(db.query(`select * from public.${f}()`), /forbidden/);
    await asUser(U.admin, "aal1"); // admin without MFA
    await rejects(db.query(`select * from public.${f}()`), /forbidden/);
  }
  await asSystem();
  const sum = async (q) => Number((await db.query(q)).rows[0].n);
  const visits = await sum("select sum(visitors) n from public.site_visits");
  const views = await sum("select coalesce(sum(views), 0) n from public.listing_views");
  await db.query("update auth.users set email_confirmed_at = now() where id = $1", [U.bob]);
  await asUser(U.admin, "aal2");
  const s = (await db.query("select public.admin_all_time_stats() s")).rows[0].s;
  assert.equal(s.visits, visits);
  assert.equal(s.visitors, 1);
  assert.equal(s.listing_views, views);
  assert.equal(s.daily.length, 6); // first counted day is 5 days ago; empty days included
  assert.equal(s.daily.reduce((n, d) => n + d.visitors, 0), visits);
  const ids = (await db.query("select id from public.admin_unconfirmed_users()")).rows.map((r) => r.id);
  assert.ok(ids.includes(U.alice));
  assert.ok(!ids.includes(U.bob));
  await asSystem();
  await db.query("update auth.users set email_confirmed_at = null where id = $1", [U.bob]);
});

test("listings can be bilingual; other languages are rejected", async () => {
  await asUser(U.alice);
  const t = await insertTournament(tournament({ content_lang: "bilingual" }));
  assert.equal(t.content_lang, "bilingual");
  await rejects(insertTournament(tournament({ content_lang: "es" })));
});

test("search_text is accent-folded and maintained by trigger", async () => {
  await asUser(U.alice);
  const t = await insertTournament(tournament({ title: "Défi Été à Édmundston", summary: "Tournoi amical pour cœurs vaillants." }));
  assert.match(t.search_text, /defi ete a edmundston/);
  assert.match(t.search_text, /coeurs/);
  await db.query("update public.tournaments set title = 'Classique Néguac' where id = $1", [t.id]);
  const { rows } = await db.query("select search_text from public.tournaments where id = $1", [t.id]);
  assert.match(rows[0].search_text, /classique neguac/);
  assert.equal((await db.query("select public.fold('ÉLÈVE Œuvre l’été') f")).rows[0].f, "eleve oeuvre l ete");
});

test("expired tournaments are public; pending past ones are not", async () => {
  await asUser(U.alice);
  const pub = await insertTournament(tournament({ start_date: "2021-05-01" }));
  const hidden = await insertTournament(tournament({ start_date: "2021-05-02" }));
  await asUser(U.admin, "aal2");
  await db.query("update public.tournaments set status = 'published' where id = $1", [pub.id]);
  await asSystem();
  await db.query("select public.expire_past_tournaments()");
  await asAnon();
  const ids = (await db.query("select id from public.tournaments where id = any($1)", [[pub.id, hidden.id]])).rows.map((r) => r.id);
  assert.deepEqual(ids, [pub.id]);
});

test("2027 import runs twice without duplicates and stays hidden until approved", async () => {
  await asSystem();
  const sql = readFileSync(join(MIG, "..", "imports", "tournois-2027.sql"), "utf8");
  await db.exec(sql);
  await db.exec(sql);
  const q = "select status, contact_email from public.tournaments where slug ~ '^(new-years-bash|icebreaker|rendez-vous-v|backspin|ms-nb|freddy)'";
  const { rows } = await db.query(q);
  assert.equal(rows.length, 10);
  assert.ok(rows.every((r) => r.status === "pending" && [null, "support@picklenb.ca"].includes(r.contact_email)));
  await asAnon();
  assert.equal((await db.query(q)).rows.length, 0);
});
