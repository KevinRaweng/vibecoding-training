import { useMemo, useRef, useState } from "react";
import { categoryById } from "../data/categories.js";
import { typeLabel } from "../data/towns.js";

const NAV = ["Map", "Towns", "Compare", "About the data"];

export default function Header({ towns, places, onPickTown, onPickPlace }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    const t = towns
      .filter((x) => x.name.toLowerCase().includes(s))
      .map((x) => ({ kind: "town", id: x.id, label: x.name, sub: `${typeLabel[x.type]} · ${x.parent}` }));
    const p = (places || [])
      .filter((x) => x.name && x.name.toLowerCase().includes(s))
      .slice(0, 8)
      .map((x) => ({ kind: "place", id: x.id, label: x.name, sub: `${categoryById[x.category].label} · Kuching North`, place: x }));
    return [...t, ...p];
  }, [q, towns, places]);

  const pick = (r) => {
    setQ(r.label);
    setOpen(false);
    inputRef.current?.blur();
    r.kind === "town" ? onPickTown(r.id) : onPickPlace(r.place);
  };

  const onKey = (e) => {
    if (!results.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % results.length); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + results.length) % results.length); }
    if (e.key === "Enter") { e.preventDefault(); pick(results[active] || results[0]); }
    if (e.key === "Escape") setOpen(false);
  };

  return (
    <header className="navbar relative z-30 min-h-16 gap-3 bg-primary px-4 text-primary-content max-md:flex-wrap max-md:pb-3">
      <a href="#" className="flex flex-1 items-center gap-3 md:flex-none" aria-label="Kuching Town Explorer home">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/15" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 3 3 6v15l6-3 6 3 6-3V3l-6 3-6-3Z" /><path d="M9 3v15M15 6v15" /></svg>
        </span>
        <span>
          <h1 className="text-lg font-bold leading-tight tracking-tight">Kuching Town Explorer</h1>
          <p className="text-xs opacity-75 max-md:hidden">Maps of towns across Kuching, Sarawak</p>
        </span>
      </a>

      <nav aria-label="Primary" className="ml-4 hidden xl:block">
        <ul className="menu menu-horizontal gap-1 p-0">
          {NAV.map((n, i) => (
            <li key={n}>
              <a href="#" aria-current={i === 0 ? "page" : undefined}
                className={i === 0 ? "bg-white/15 font-semibold text-white" : "text-white/80 hover:bg-white/10 hover:text-white"}>{n}</a>
            </li>
          ))}
        </ul>
      </nav>

      <div role="search" className="relative ml-auto w-full max-w-md max-md:order-last max-md:max-w-none">
        <label className="input w-full rounded-full border-white/20 bg-white/15 text-white focus-within:bg-white focus-within:text-base-content">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="opacity-70" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <span className="sr-only">Search towns and places</span>
          <input ref={inputRef} type="search" value={q} placeholder="Search a town or place…" autoComplete="off"
            className="placeholder:text-current placeholder:opacity-70"
            role="combobox" aria-expanded={open && results.length > 0} aria-controls="search-results"
            onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0); }}
            onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 120)} onKeyDown={onKey} />
        </label>
        {open && q.trim() && (
          <ul id="search-results" role="listbox"
            className="menu absolute inset-x-0 top-full z-40 mt-2 max-h-80 flex-nowrap overflow-auto rounded-box bg-base-100 p-2 text-base-content shadow-xl">
            {results.length === 0 && <li className="px-3 py-2 text-sm opacity-60">No matching town or place</li>}
            {results.map((r, i) => (
              <li key={r.kind + r.id}>
                <button type="button" role="option" aria-selected={i === active}
                  className={`flex flex-col items-start gap-0 ${i === active ? "bg-base-200" : ""}`}
                  onMouseDown={(e) => { e.preventDefault(); pick(r); }}>
                  <span>{r.label}</span>
                  <span className="text-xs opacity-60">{r.sub}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="dropdown dropdown-end xl:hidden">
        <button type="button" tabIndex={0} className="btn btn-square btn-ghost bg-white/15 text-white" aria-label="Open menu">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
        <ul tabIndex={0} className="menu dropdown-content z-40 mt-2 w-52 rounded-box bg-base-100 p-2 text-base-content shadow-xl">
          {NAV.map((n, i) => (
            <li key={n}><a href="#" className={i === 0 ? "menu-active" : ""}>{n}</a></li>
          ))}
        </ul>
      </div>
    </header>
  );
}
