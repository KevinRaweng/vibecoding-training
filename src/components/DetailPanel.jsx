import { useMemo, useState } from "react";
import { categories, categoryById } from "../data/categories.js";
import { typeLabel } from "../data/towns.js";
import { osmUrl } from "../lib/osm.js";

const nf = new Intl.NumberFormat("en-MY");

function Stat({ label, value, note }) {
  return (
    <div className="rounded-lg bg-base-200 px-3 py-2.5">
      <div className="text-xs text-base-content/60">{label}</div>
      <div className="text-lg font-bold tabular-nums">{value}</div>
      {note && <div className="text-[11px] text-base-content/50">{note}</div>}
    </div>
  );
}

/** Single-series bar list: one hue, direct labels, values at the bar end. */
function CategoryBars({ counts, enabled, onToggle }) {
  const rows = categories.map((c) => ({ ...c, n: counts[c.id] || 0 })).sort((a, b) => b.n - a.n);
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <ul className="space-y-1.5" aria-label="Places by category">
      {rows.map((r) => (
        <li key={r.id}>
          <button type="button" onClick={() => onToggle(r.id)} aria-pressed={enabled.has(r.id)}
            title={`${r.label}: ${r.n} place${r.n === 1 ? "" : "s"}. Click to ${enabled.has(r.id) ? "hide" : "show"} on the map.`}
            className={`grid w-full grid-cols-[7.5rem_1fr_2.5rem] items-center gap-2 rounded-md px-1 py-1 text-left text-sm hover:bg-base-200 ${enabled.has(r.id) ? "" : "opacity-45"}`}>
            <span className="flex items-center gap-1.5 truncate">
              <span className="grid size-4 shrink-0 place-items-center rounded-full border-2 bg-white text-[8px] font-bold" style={{ borderColor: r.color }} aria-hidden="true">{r.glyph}</span>
              {r.label}
            </span>
            <span className="h-2.5 rounded-full bg-base-200">
              <span className="block h-full rounded-full bg-secondary" style={{ width: `${(r.n / max) * 100}%`, minWidth: r.n ? 4 : 0 }} />
            </span>
            <span className="text-right tabular-nums text-base-content/70">{r.n}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export default function DetailPanel({ town, boundary, places, enabled, onToggleCategory, onFocusPlace, onRetry, open, onClose }) {
  const [tab, setTab] = useState("overview");
  const [placeQuery, setPlaceQuery] = useState("");

  const counts = useMemo(() => {
    const out = {};
    if (places.status === "ready") for (const p of places.data) out[p.category] = (out[p.category] || 0) + 1;
    return out;
  }, [places]);

  const named = useMemo(() => {
    if (places.status !== "ready") return [];
    const q = placeQuery.trim().toLowerCase();
    return places.data
      .filter((p) => p.name && enabled.has(p.category) && (!q || p.name.toLowerCase().includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [places, enabled, placeQuery]);

  const shell = `absolute inset-x-0 bottom-0 z-30 h-[62%] overflow-auto rounded-t-2xl bg-base-100 shadow-[0_-8px_28px_rgba(16,40,36,.2)] transition-transform duration-300
    md:inset-x-auto md:top-0 md:right-0 md:h-full md:w-[min(380px,90%)] md:rounded-none md:shadow-[-8px_0_24px_rgba(16,40,36,.15)]
    xl:static xl:w-auto xl:border-l xl:border-base-300 xl:shadow-none
    ${open ? "translate-y-0 md:translate-x-0" : "translate-y-[105%] md:translate-y-0 md:translate-x-[105%] xl:translate-x-0"}`;

  if (!town) {
    return (
      <aside aria-label="Town details" className={shell}>
        <div className="grid h-full place-items-center p-8 text-center text-base-content/60">
          <div>
            <svg className="mx-auto mb-3 text-base-300" width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
            <h2 className="mb-1 text-lg font-bold text-base-content">Select a town</h2>
            <p className="text-sm">Click Kuching North on the map, or choose a town from the list.</p>
          </div>
        </div>
      </aside>
    );
  }

  const b = boundary.status === "ready" ? boundary.data : null;
  const loading = town.osm && (boundary.status === "loading" || places.status === "loading" || places.status === "idle");
  const error = boundary.status === "error" ? boundary.error : places.status === "error" ? places.error : null;

  return (
    <aside aria-label="Town details" aria-live="polite" className={shell}>
      <div className="relative flex h-32 items-end bg-gradient-to-br from-secondary to-primary p-4 text-primary-content md:h-36">
        <button type="button" onClick={onClose} aria-label="Close details" className="btn btn-circle btn-sm absolute top-3 right-3 border-0 bg-white/90 text-base-content xl:hidden">✕</button>
        <div>
          <p className="text-xs opacity-80">{town.parent} › {town.name}</p>
          <h2 className="text-2xl font-bold leading-tight tracking-tight">{town.name}</h2>
          <div className="mt-1.5 flex gap-1.5">
            <span className="badge badge-sm border-0 bg-white/20 text-white">{typeLabel[town.type]}</span>
            {town.osm && <span className="badge badge-sm border-0 bg-white/20 text-white">Live OpenStreetMap data</span>}
          </div>
        </div>
      </div>

      <div className="p-5">
        {!town.osm && (
          <div role="status" className="alert alert-soft">
            <span>Live map data isn’t connected for {town.name} yet. Kuching North is the first area wired up; others follow the same pattern.</span>
          </div>
        )}

        {town.osm && error && (
          <div role="alert" className="alert alert-error alert-soft flex-col items-start">
            <span>Couldn’t load OpenStreetMap data: {error}</span>
            <button type="button" className="btn btn-sm" onClick={onRetry}>Try again</button>
          </div>
        )}

        {town.osm && loading && !error && (
          <div className="space-y-3" aria-label="Loading">
            <div className="grid grid-cols-2 gap-2.5">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-16" />)}</div>
            <div className="skeleton h-4 w-2/3" />
            {[0, 1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-3" />)}
          </div>
        )}

        {town.osm && b && places.status === "ready" && (
          <>
            <div role="tablist" className="tabs tabs-border -mx-1 mb-4">
              {[["overview", "Overview"], ["places", `Places (${named.length})`], ["source", "Data source"]].map(([id, label]) => (
                <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                  className={`tab ${tab === id ? "tab-active font-semibold" : ""}`}>{label}</button>
              ))}
            </div>

            {tab === "overview" && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <Stat label="Area" value={`${b.areaKm2.toFixed(1)} km²`} note="Computed from OSM boundary" />
                  <Stat label="Places mapped" value={nf.format(places.data.length)} note="In the 8 categories" />
                  <Stat label="Named places" value={nf.format(places.data.filter((p) => p.name).length)} />
                  <Stat label="Population" value={b.population ? (Number.isFinite(Number(b.population)) ? nf.format(Number(b.population)) : b.population) : "—"}
                    note={b.population ? `OSM tag${b.populationDate ? `, ${b.populationDate}` : ""}` : "Not recorded in OSM"} />
                </div>
                <h3 className="mt-5 mb-2 text-sm font-semibold">Places by category</h3>
                <CategoryBars counts={counts} enabled={enabled} onToggle={onToggleCategory} />
                <p className="mt-2 text-xs text-base-content/50">Click a category to show or hide it on the map. Counts reflect what volunteers have mapped in OpenStreetMap, not an official census.</p>
              </>
            )}

            {tab === "places" && (
              <>
                <label className="input input-sm mb-3 w-full">
                  <span className="sr-only">Filter places</span>
                  <input type="search" placeholder="Filter places…" value={placeQuery} onChange={(e) => setPlaceQuery(e.target.value)} />
                </label>
                {named.length === 0 && <p className="text-sm opacity-60">No named places match.</p>}
                <ul className="divide-y divide-base-200">
                  {named.slice(0, 200).map((p) => (
                    <li key={p.id}>
                      <button type="button" onClick={() => onFocusPlace(p)} className="flex w-full items-center gap-3 py-2 text-left text-sm hover:bg-base-200">
                        <span className="grid size-6 shrink-0 place-items-center rounded-full border-2 bg-white text-[10px] font-bold" style={{ borderColor: categoryById[p.category].color }} aria-hidden="true">{categoryById[p.category].glyph}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{p.name}</span>
                          <span className="block text-xs capitalize text-base-content/55">{categoryById[p.category].label} · {p.kind.replaceAll("_", " ")}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                {named.length > 200 && <p className="mt-2 text-xs opacity-60">Showing 200 of {named.length}. Filter to narrow down.</p>}
              </>
            )}

            {tab === "source" && (
              <div className="space-y-3 text-sm">
                <p><span className="font-semibold">Boundary:</span>{" "}
                  <a className="link link-primary" href={osmUrl(b.osmType, b.osmId)} target="_blank" rel="noreferrer">{b.osmType} {b.osmId}</a>
                  <br /><span className="text-base-content/60">{b.name}</span></p>
                <p><span className="font-semibold">Places:</span> OpenStreetMap, queried live through the Overpass API and filtered to the boundary.</p>
                <p><span className="font-semibold">Map tiles:</span> OpenStreetMap standard tiles.</p>
                <p className="text-base-content/60">© OpenStreetMap contributors, available under the Open Database Licence (ODbL). Results are cached in your browser for 7 days.</p>
              </div>
            )}

            <div className="mt-5 flex gap-2.5">
              <a className="btn btn-primary flex-1" href={osmUrl(b.osmType, b.osmId)} target="_blank" rel="noreferrer">Open in OpenStreetMap</a>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
