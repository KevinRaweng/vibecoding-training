// OpenStreetMap data access: boundary from Nominatim, places from Overpass.
// Both services are free and community-run, so results are cached in
// localStorage and requests are kept to a minimum (Nominatim allows at most
// one request per second).
import turfArea from "@turf/area";
import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import { categories, classify } from "../data/categories.js";
import { SARAWAK_BOUNDS } from "../data/towns.js";

const NOMINATIM = "https://nominatim.openstreetmap.org";
// Public Overpass instances, tried in order if one is down or overloaded.
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
const CACHE_PREFIX = "kte:v1:";
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function cacheGet(key) {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const { at, value } = JSON.parse(raw);
    return Date.now() - at < CACHE_TTL_MS ? value : null;
  } catch {
    return null;
  }
}
function cacheSet(key, value) {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ at: Date.now(), value }));
  } catch {
    /* storage full or disabled: run without cache */
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJSON(url, options = {}) {
  const res = await fetch(url, { ...options, headers: { Accept: "application/json", ...(options.headers || {}) } });
  const host = new URL(url).host;
  if (!res.ok) throw new Error(`${host} answered ${res.status}`);
  // Overpass can answer 200 with an HTML error page when it is overloaded.
  try {
    return await res.json();
  } catch {
    throw new Error(`${host} sent an error page instead of data`);
  }
}

const isPolygon = (g) => g && (g.type === "Polygon" || g.type === "MultiPolygon");
// Only administrative or place areas count: a search can also match a single building.
const isArea = (r) => isPolygon(r.geojson) && (r.category === "boundary" || r.category === "place");
const inSarawak = (lat, lon) =>
  lat >= SARAWAK_BOUNDS.south && lat <= SARAWAK_BOUNDS.north && lon >= SARAWAK_BOUNDS.west && lon <= SARAWAK_BOUNDS.east;

function toBoundary(r) {
  const [south, north, west, east] = r.boundingbox.map(Number);
  const feature = { type: "Feature", properties: {}, geometry: r.geojson };
  return {
    feature,
    bbox: { south, north, west, east },
    name: r.display_name,
    osmType: r.osm_type,
    osmId: r.osm_id,
    population: r.extratags?.population ?? null,
    populationDate: r.extratags?.["population:date"] ?? null,
    wikidata: r.extratags?.wikidata ?? null,
    areaKm2: turfArea(feature) / 1e6,
  };
}

/** Find the town's boundary polygon on Nominatim. */
export async function fetchBoundary(town, { signal } = {}) {
  const key = `boundary:${town.id}`;
  const cached = cacheGet(key);
  if (cached) return cached;

  const common = "format=jsonv2&polygon_geojson=1&extratags=1&polygon_threshold=0.0001";
  let found = null;

  if (town.osm.relationId) {
    const res = await getJSON(`${NOMINATIM}/lookup?osm_ids=R${town.osm.relationId}&${common}`, { signal });
    if (res[0] && isPolygon(res[0].geojson)) found = res[0];
  } else {
    for (const [i, q] of town.osm.queries.entries()) {
      if (i > 0) await sleep(1100); // Nominatim usage policy: max 1 request/second
      const res = await getJSON(
        `${NOMINATIM}/search?${common}&countrycodes=my&limit=5&q=${encodeURIComponent(q)}`,
        { signal }
      );
      found = res.find((r) => isArea(r) && inSarawak(Number(r.lat), Number(r.lon)));
      if (found) break;
    }
  }

  if (!found) throw new Error("No boundary for this area was found in OpenStreetMap.");
  const boundary = toBoundary(found);
  cacheSet(key, boundary);
  return boundary;
}

function overpassQuery({ south, west, north, east }) {
  const bbox = `${south},${west},${north},${east}`;
  // Group tag values by key so the query stays small.
  const byKey = {};
  for (const c of categories) {
    for (const [k, values] of Object.entries(c.match)) {
      byKey[k] ||= new Set();
      values.forEach((v) => byKey[k].add(v));
    }
  }
  const lines = Object.entries(byKey).map(([k, set]) => `  nwr["${k}"~"^(${[...set].join("|")})$"](${bbox});`);
  return `[out:json][timeout:30];\n(\n${lines.join("\n")}\n);\nout center tags;`;
}

/** Fetch places inside the boundary from Overpass and classify them. */
export async function fetchPlaces(town, boundary, { signal } = {}) {
  const key = `places:${town.id}:${boundary.osmType}${boundary.osmId}`;
  const cached = cacheGet(key);
  if (cached) return cached;

  const body = new URLSearchParams({ data: overpassQuery(boundary.bbox) });
  let data, lastError;
  for (const url of OVERPASS) {
    try {
      data = await getJSON(url, { method: "POST", body, signal });
      break;
    } catch (e) {
      if (signal?.aborted) throw e;
      lastError = e;
    }
  }
  if (!data) throw lastError;

  const places = [];
  for (const el of data.elements || []) {
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (lat == null || lon == null) continue;
    // Keep only places inside the real boundary, not just its bounding box.
    if (!booleanPointInPolygon([lon, lat], boundary.feature)) continue;
    const category = classify(el.tags);
    if (!category) continue;
    const tags = el.tags || {};
    places.push({
      id: `${el.type}/${el.id}`,
      lat,
      lon,
      category,
      name: tags.name || tags["name:en"] || tags["name:ms"] || null,
      kind: tags.amenity || tags.shop || tags.leisure || tags.tourism || tags.office || "",
      street: tags["addr:street"] || null,
    });
  }
  cacheSet(key, places);
  return places;
}

export const osmUrl = (type, id) => `https://www.openstreetmap.org/${type}/${id}`;
