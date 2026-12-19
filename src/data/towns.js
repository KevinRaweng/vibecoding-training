// Towns shown in the app. Only towns with an `osm` config are wired to live
// OpenStreetMap data; the rest are listed as "coming soon".
//
// `osm.queries` are tried in order against Nominatim until one returns a
// boundary polygon inside Sarawak. Once the right OSM object is confirmed,
// set `osm.relationId` to pin it (faster and deterministic).
export const towns = [
  {
    id: "kuching-north",
    name: "Kuching North (Petra Jaya)",
    type: "city",
    parent: "Kuching District",
    osm: {
      // Dewan Bandaraya Kuching Utara (Kuching North City Hall) local-authority
      // boundary, confirmed on Nominatim on 2026-12-19.
      relationId: 13087897,
      queries: [
        "Kuching Utara, Sarawak, Malaysia",
        "Kuching North, Sarawak, Malaysia",
        "Petra Jaya, Kuching, Sarawak, Malaysia",
      ],
    },
  },
  { id: "kuching-south", name: "Kuching South", type: "city", parent: "Kuching District" },
  { id: "padawan", name: "Padawan", type: "suburb", parent: "Kuching District" },
  { id: "batu-kawa", name: "Batu Kawa", type: "suburb", parent: "Kuching District" },
  { id: "matang", name: "Matang", type: "suburb", parent: "Kuching District" },
  { id: "santubong", name: "Santubong", type: "outer", parent: "Kuching District" },
  { id: "bako", name: "Bako", type: "outer", parent: "Kuching District" },
  { id: "kota-samarahan", name: "Kota Samarahan", type: "outer", parent: "Samarahan Division (neighbouring)" },
  { id: "bau", name: "Bau", type: "outer", parent: "Bau District" },
  { id: "lundu", name: "Lundu", type: "outer", parent: "Lundu District" },
];

export const typeLabel = { city: "City", suburb: "Suburban", outer: "Outer district" };
export const typeOrder = { city: 0, suburb: 1, outer: 2 };

// Rough start view over Kuching city before any boundary has loaded.
export const START_VIEW = { center: [1.56, 110.36], zoom: 11 };

// Rough box around Sarawak, used to reject search results from elsewhere.
export const SARAWAK_BOUNDS = { south: 0.8, north: 5.1, west: 109.5, east: 115.8 };
