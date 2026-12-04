"use client";
// Searchable city field (accessible combobox). Only New Brunswick communities
// from the `cities` table can be chosen; matching ignores accents and case.
// The form receives the city id through a hidden input named `name`.
import { useId, useMemo, useRef, useState } from "react";
import type { Locale } from "@/config/site";
import { fold } from "@/lib/format";
import { cityName, type City } from "@/lib/listings";

export function CityPicker({
  locale, cities, name, value, onChange, label, placeholder, noMatch, hint, error,
}: {
  locale: Locale;
  cities: City[];
  name: string;
  value: string;
  onChange: (id: string) => void;
  label: string;
  placeholder: string;
  noMatch: string;
  hint: string;
  error?: React.ReactNode;
}) {
  const uid = useId();
  const listId = `${uid}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const selected = cities.find((c) => String(c.id) === value) ?? null;
  const [query, setQuery] = useState<string | null>(null); // null = show the selected name
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const sorted = useMemo(
    () => [...cities].sort((a, b) => cityName(a, locale).localeCompare(cityName(b, locale), locale)),
    [cities, locale],
  );
  const matches = useMemo(() => {
    const q = fold((query ?? "").trim());
    if (!q) return sorted.slice(0, 50);
    const starts: City[] = [];
    const contains: City[] = [];
    for (const c of sorted) {
      const n = fold(`${c.name_en} ${c.name_fr}`);
      const own = fold(cityName(c, locale));
      if (own.startsWith(q) || n.split(/[\s-]+/).some((w) => w.startsWith(q))) starts.push(c);
      else if (n.includes(q)) contains.push(c);
    }
    return [...starts, ...contains].slice(0, 50);
  }, [query, sorted, locale]);

  const display = query ?? (selected ? cityName(selected, locale) : "");

  function choose(c: City) {
    onChange(String(c.id));
    setQuery(null);
    setOpen(false);
    inputRef.current?.setCustomValidity("");
  }

  // The visible input carries the validity, so the browser's "required" message shows on it.
  function validate(el: HTMLInputElement, id = value) {
    el.setCustomValidity(id ? "" : placeholder);
  }

  return (
    <div className="relative">
      <label htmlFor={`${uid}-input`} className="label">{label}</label>
      <input
        ref={(el) => {
          inputRef.current = el;
          if (el) validate(el);
        }}
        id={`${uid}-input`}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && matches[active] ? `${uid}-opt-${matches[active].id}` : undefined}
        autoComplete="off"
        placeholder={placeholder}
        value={display}
        className="input"
        onFocus={(e) => { setOpen(true); e.currentTarget.select(); }}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
          if (value) onChange("");
          validate(e.target, "");
        }}
        onBlur={() => {
          // keep the list open long enough for a click on an option
          setTimeout(() => {
            setOpen(false);
            // an exact (accent-insensitive) name typed without clicking still counts
            if (query !== null && !value) {
              const exact = cities.find((c) => fold(cityName(c, locale)) === fold(query.trim()));
              if (exact) choose(exact);
            }
          }, 150);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, matches.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
          else if (e.key === "Enter" && open && matches[active]) { e.preventDefault(); choose(matches[active]); }
          else if (e.key === "Escape") { setOpen(false); setQuery(null); }
        }}
      />
      <input type="hidden" name={name} value={value} />
      <span className="help">{hint}</span>
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-line bg-white py-1 shadow-lg"
        >
          {matches.length === 0 && <li className="px-3 py-2 text-sm text-muted">{noMatch}</li>}
          {matches.map((c, i) => (
            <li
              key={c.id}
              id={`${uid}-opt-${c.id}`}
              role="option"
              aria-selected={String(c.id) === value}
              className={`cursor-pointer px-3 py-2 text-sm ${i === active ? "bg-forest-50 text-forest" : ""}`}
              onMouseDown={(e) => { e.preventDefault(); choose(c); }}
              onMouseEnter={() => setActive(i)}
            >
              <span className="font-medium">{cityName(c, locale)}</span>
              {c.region && <span className="ml-2 text-xs text-muted">{c.region}</span>}
            </li>
          ))}
        </ul>
      )}
      {error}
    </div>
  );
}
