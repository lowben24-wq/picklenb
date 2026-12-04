-- =============================================================================
-- PickleNB — 0004 storage: one public bucket for listing images.
-- Files live under "<user id>/<random>.webp"; users can only write in their
-- own folder. Size and MIME type are also enforced by the bucket itself.
-- Images are re-encoded to WebP in the browser (which strips EXIF / GPS
-- metadata) and checked again on the server before upload.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-images', 'listing-images', true, 2097152,
        array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "listing images: owner insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-images'
              and (storage.foldername(name))[1] = (select auth.uid())::text
              and not (select public.is_suspended()));

create policy "listing images: owner update" on storage.objects for update to authenticated
  using (bucket_id = 'listing-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "listing images: owner or admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-images'
         and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));

-- Public read goes through the public bucket URL; listing the bucket is limited to owners.
create policy "listing images: owner list" on storage.objects for select to authenticated
  using (bucket_id = 'listing-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
