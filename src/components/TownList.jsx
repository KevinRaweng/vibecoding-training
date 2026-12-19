import { useMemo, useState } from "react";
import { typeLabel, typeOrder } from "../data/towns.js";

const FILTERS = [["all", "All"], ["city", "City"], ["suburb", "Suburban"], ["outer", "Outer district"]];

export default function TownList({ towns, selectedId, onSelect, sheetOpen, onToggleSheet }) {
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("az");

  const items = useMemo(() => {
    const list = towns.filter((t) => filter === "all" || t.type === filter);
    return list.sort((a, b) =>
      sort === "za" ? b.name.localeCompare(a.name)
      : sort === "live" ? Number(!!b.osm) - Number(!!a.osm) || a.name.localeCompare(b.name)
      : sort === "type" ? typeOrder[a.type] - typeOrder[b.type] || a.name.localeCompare(b.name)
      : a.name.localeCompare(b.name));
  }, [towns, filter, sort]);

  return (
    <aside id="town-sheet" aria-label="Towns"
      className={`absolute inset-x-0 bottom-0 z-20 flex h-[72%] flex-col rounded-t-2xl bg-base-100 shadow-[0_-6px_24px_rgba(16,40,36,.15)] transition-transform duration-300
        md:static md:h-auto md:min-h-0 md:translate-y-0 md:rounded-none md:border-r md:border-base-300 md:shadow-none
        ${sheetOpen ? "translate-y-0" : "translate-y-[calc(100%-124px)]"}`}>
      <button type="button" onClick={onToggleSheet} aria-expanded={sheetOpen} aria-controls="town-sheet"
        className="flex flex-col items-center gap-1.5 pt-2 pb-1 text-sm text-base-content/70 md:hidden">
        <span className="h-1 w-10 rounded-full bg-base-300" aria-hidden="true" />
        {sheetOpen ? "Show map" : "Show all towns"}
      </button>

      <div className="border-b border-base-300 px-4 pt-2 pb-3 md:pt-4">
        <h2 className="mb-2.5 flex justify-between text-xs font-semibold uppercase tracking-wider text-base-content/50 max-md:hidden">
          Towns <span className="normal-case tracking-normal">{items.length} of {towns.length}</span>
        </h2>
        <div role="group" aria-label="Filter by area type" className="flex gap-1.5 max-md:overflow-x-auto md:flex-wrap">
          {FILTERS.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}
              className={`btn btn-sm shrink-0 rounded-full ${filter === id ? "btn-primary" : "btn-outline border-base-300 font-normal"}`}>
              {label}
            </button>
          ))}
        </div>
        <label className={`mt-3 items-center gap-2 text-sm text-base-content/70 ${sheetOpen ? "flex" : "hidden md:flex"}`}>
          Sort
          <select className="select select-sm flex-1" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="az">A–Z</option>
            <option value="za">Z–A</option>
            <option value="live">Live data first</option>
            <option value="type">By area type</option>
          </select>
        </label>
      </div>

      <ul role="listbox" aria-label="Town list" className="min-h-0 flex-1 overflow-auto p-2">
        {items.length === 0 && <li className="p-6 text-center text-sm opacity-60">No towns match this filter.</li>}
        {items.map((t) => {
          const sel = t.id === selectedId;
          return (
            <li key={t.id}>
              <button type="button" role="option" aria-selected={sel} onClick={() => onSelect(t.id)}
                className={`flex w-full items-center gap-3 rounded-lg p-2.5 text-left hover:bg-base-200 ${sel ? "bg-primary/10 shadow-[inset_3px_0_0_var(--color-primary)]" : ""}`}>
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 font-bold text-primary" aria-hidden="true">{t.name[0]}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{t.name}</span>
                  <span className="block text-xs text-base-content/60">{typeLabel[t.type]} · {t.parent}</span>
                </span>
                {t.osm
                  ? <span className="badge badge-sm badge-success badge-soft shrink-0">Live data</span>
                  : <span className="badge badge-sm badge-ghost shrink-0">Soon</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
