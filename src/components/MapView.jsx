import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { GeoJSON, MapContainer, Marker, Popup, TileLayer, Tooltip, ZoomControl, useMap } from "react-leaflet";
import { categories, categoryById } from "../data/categories.js";
import { START_VIEW } from "../data/towns.js";
import { osmUrl } from "../lib/osm.js";

const iconCache = {};
function iconFor(categoryId) {
  if (iconCache[categoryId]) return iconCache[categoryId];
  const c = categoryById[categoryId];
  return (iconCache[categoryId] = L.divIcon({
    className: "",
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -10],
    // White fill + coloured ring + letter: identity is never colour alone.
    html: `<span style="display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#fff;border:2.5px solid ${c.color};box-shadow:0 0 0 2px #fff,0 1px 3px rgba(0,0,0,.3);font:700 11px/1 system-ui,sans-serif;color:#1b2422">${c.glyph}</span>`,
  }));
}

/** Fits the map to a boundary, leaving room for panels that cover the map. */
function FitTo({ bounds, padding, fitKey }) {
  const map = useMap();
  useEffect(() => {
    if (!bounds) return;
    map.fitBounds(bounds, { paddingTopLeft: padding.topLeft, paddingBottomRight: padding.bottomRight, maxZoom: 15 });
    // Re-fit when asked (fitKey) and once the boundary first arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, bounds ? bounds.flat().join(",") : ""]);
  return null;
}

function FlyTo({ place }) {
  const map = useMap();
  useEffect(() => {
    if (place) map.flyTo([place.lat, place.lon], 17, { duration: 0.8 });
  }, [place, map]);
  return null;
}

/** Leaflet needs a nudge when its container changes size (sheets, panels, rotation). */
function ResizeWatcher() {
  const map = useMap();
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);
  return null;
}

export default function MapView({
  wiredTown, boundary, places, selected, enabled, onToggleCategory, onSelectWired, focusPlace, fitKey, padding,
}) {
  const markerRefs = useRef({});
  // Layers panel starts collapsed on phones so it does not cover the map.
  const [layersOpen] = useState(() => !matchMedia("(max-width: 767px)").matches);
  const visible = useMemo(
    () => (selected && places.status === "ready" ? places.data.filter((p) => enabled.has(p.category)) : []),
    [selected, places, enabled]
  );
  const counts = useMemo(() => {
    const out = {};
    if (places.status === "ready") for (const p of places.data) out[p.category] = (out[p.category] || 0) + 1;
    return out;
  }, [places]);

  useEffect(() => {
    if (focusPlace) setTimeout(() => markerRefs.current[focusPlace.id]?.openPopup(), 850);
  }, [focusPlace]);

  const bounds = boundary.status === "ready"
    ? [[boundary.data.bbox.south, boundary.data.bbox.west], [boundary.data.bbox.north, boundary.data.bbox.east]]
    : null;

  return (
    <section aria-label="Map" className="relative isolate min-h-0">
      <MapContainer center={START_VIEW.center} zoom={START_VIEW.zoom} zoomControl={false} className="h-full w-full">
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <ZoomControl position="topright" />
        <ResizeWatcher />
        <FitTo bounds={bounds} padding={padding} fitKey={fitKey} />
        <FlyTo place={focusPlace} />

        {boundary.status === "ready" && (
          <GeoJSON
            key={`${boundary.data.osmId}-${selected}`}
            data={boundary.data.feature}
            style={{
              color: selected ? "#0f4c45" : "#16695f",
              weight: selected ? 3 : 2,
              dashArray: selected ? null : "6 4",
              fillColor: "#16695f",
              fillOpacity: selected ? 0.06 : 0.14,
            }}
            eventHandlers={{
              click: onSelectWired,
              mouseover: (e) => !selected && e.layer.setStyle({ fillOpacity: 0.24 }),
              mouseout: (e) => !selected && e.layer.setStyle({ fillOpacity: 0.14 }),
            }}
          >
            {!selected && <Tooltip sticky>{wiredTown.name}: click to explore</Tooltip>}
          </GeoJSON>
        )}

        {visible.map((p) => (
          <Marker key={p.id} position={[p.lat, p.lon]} icon={iconFor(p.category)}
            ref={(m) => { if (m) markerRefs.current[p.id] = m; }}>
            <Popup>
              <strong>{p.name || "Unnamed"}</strong>
              <br />
              <span style={{ opacity: 0.7 }}>{categoryById[p.category].label} · {p.kind.replaceAll("_", " ")}</span>
              {p.street && <><br />{p.street}</>}
              <br />
              <a href={osmUrl(...p.id.split("/"))} target="_blank" rel="noreferrer">View on OpenStreetMap</a>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Category layers: only meaningful once places are loaded */}
      {selected && places.status === "ready" && (
        <details open={layersOpen} className="absolute top-4 left-4 z-[1000] w-56 rounded-box bg-base-100 shadow-lg max-md:top-3 max-md:left-3 max-md:w-52 [&:not([open])]:w-auto">
          <summary className="flex cursor-pointer items-center gap-2 px-4 py-2.5 text-sm font-semibold">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 13 9 5 9-5" /></svg>
            Place layers
          </summary>
          <ul className="max-h-[45vh] overflow-auto px-3 pb-3">
            {categories.map((c) => (
              <li key={c.id}>
                <label className="flex cursor-pointer items-center gap-2.5 rounded-md px-1 py-1.5 text-sm hover:bg-base-200">
                  <input type="checkbox" className="checkbox checkbox-xs checkbox-primary" checked={enabled.has(c.id)} onChange={() => onToggleCategory(c.id)} />
                  <span className="grid size-5 place-items-center rounded-full border-2 bg-white text-[10px] font-bold" style={{ borderColor: c.color }} aria-hidden="true">{c.glyph}</span>
                  <span className="flex-1">{c.label}</span>
                  <span className="text-xs tabular-nums text-base-content/60">{counts[c.id] || 0}</span>
                </label>
              </li>
            ))}
          </ul>
        </details>
      )}

      {/* Status messages over the map */}
      <div className="pointer-events-none absolute inset-x-0 top-4 z-[1000] flex justify-center px-16 max-md:top-auto max-md:bottom-[136px]">
        {boundary.status === "loading" && <span className="alert alert-soft py-2 text-sm shadow"><span className="loading loading-spinner loading-xs" />Loading {wiredTown.name} boundary from OpenStreetMap…</span>}
        {boundary.status === "error" && <span className="alert alert-error alert-soft py-2 text-sm shadow">Couldn’t load the boundary: {boundary.error}</span>}
        {selected && places.status === "loading" && <span className="alert alert-soft py-2 text-sm shadow"><span className="loading loading-spinner loading-xs" />Loading places from OpenStreetMap…</span>}
        {boundary.status === "ready" && !selected && <span className="alert alert-info alert-soft py-2 text-sm shadow">Tip: click the outlined {wiredTown.name} area to explore it</span>}
      </div>
    </section>
  );
}
