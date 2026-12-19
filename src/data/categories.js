// Place categories pulled from OpenStreetMap tags.
// Colours: validated categorical palette, fixed order. Each category also has a
// letter glyph so identity never depends on colour alone.
export const categories = [
  { id: "food",       label: "Food & drink",  glyph: "F", color: "#257de0",
    match: { amenity: ["restaurant", "cafe", "fast_food", "food_court", "bar", "pub"] } },
  { id: "shopping",   label: "Shopping",      glyph: "S", color: "#f47230",
    match: { shop: ["supermarket", "mall", "convenience", "department_store"], amenity: ["marketplace"] } },
  { id: "education",  label: "Education",     glyph: "E", color: "#00b894",
    match: { amenity: ["school", "college", "university", "kindergarten"] } },
  { id: "health",     label: "Health",        glyph: "H", color: "#f2a600",
    match: { amenity: ["hospital", "clinic", "doctors", "pharmacy", "dentist"] } },
  { id: "worship",    label: "Worship",       glyph: "W", color: "#ee7fac",
    match: { amenity: ["place_of_worship"] } },
  { id: "leisure",    label: "Parks & sport", glyph: "P", color: "#008a17",
    match: { leisure: ["park", "garden", "sports_centre", "stadium", "playground"] } },
  { id: "tourism",    label: "Tourism",       glyph: "T", color: "#6a4ce2",
    match: { tourism: ["attraction", "museum", "viewpoint", "hotel", "gallery"] } },
  { id: "civic",      label: "Civic",         glyph: "C", color: "#ec4647",
    match: { amenity: ["townhall", "police", "post_office", "fire_station", "courthouse", "library"], office: ["government"] } },
];

export const categoryById = Object.fromEntries(categories.map((c) => [c.id, c]));

export function classify(tags = {}) {
  for (const c of categories) {
    for (const [key, values] of Object.entries(c.match)) {
      if (values.includes(tags[key])) return c.id;
    }
  }
  return null;
}
