import { useCallback, useMemo, useState } from "react";
import Header from "./components/Header.jsx";
import TownList from "./components/TownList.jsx";
import MapView from "./components/MapView.jsx";
import DetailPanel from "./components/DetailPanel.jsx";
import { towns } from "./data/towns.js";
import { categories } from "./data/categories.js";
import { useTownData } from "./lib/useTownData.js";
import { useMedia } from "./lib/useMedia.js";

const wiredTown = towns.find((t) => t.osm);

export default function App() {
  const [selectedId, setSelectedId] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [enabled, setEnabled] = useState(() => new Set(categories.map((c) => c.id)));
  const [focusPlace, setFocusPlace] = useState(null);
  const [fitKey, setFitKey] = useState(0);

  const isMobile = useMedia("(max-width: 767px)");
  const isTablet = useMedia("(min-width: 768px) and (max-width: 1279px)");

  const town = towns.find((t) => t.id === selectedId) || null;
  const wiredSelected = selectedId === wiredTown.id;
  const { boundary, places, retry } = useTownData(wiredTown, wiredSelected);

  const select = useCallback((id) => {
    setSelectedId(id);
    setDetailOpen(true);
    setSheetOpen(false);
    setFocusPlace(null);
    if (id === wiredTown.id) setFitKey((k) => k + 1);
  }, []);

  const focus = useCallback((place) => {
    setSelectedId(wiredTown.id);
    setFocusPlace(place);
    setEnabled((s) => (s.has(place.category) ? s : new Set([...s, place.category])));
    // On phones, drop the details sheet so the place is visible on the map.
    if (isMobile) setDetailOpen(false);
  }, [isMobile]);

  const toggleCategory = useCallback((id) => {
    setEnabled((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }, []);

  // Keep the fitted boundary clear of panels that sit on top of the map.
  const padding = useMemo(() => {
    if (isMobile) return { topLeft: [20, 20], bottomRight: [20, Math.round(innerHeight * 0.55)] };
    // Left padding leaves room for the "Place layers" panel.
    if (isTablet) return { topLeft: [250, 20], bottomRight: [Math.min(380, innerWidth * 0.5) + 20, 20] };
    return { topLeft: [260, 40], bottomRight: [40, 40] };
  }, [isMobile, isTablet]);

  return (
    <div className="grid h-dvh grid-rows-[auto_1fr]">
      <Header
        towns={towns}
        places={places.status === "ready" ? places.data : []}
        onPickTown={select}
        onPickPlace={focus}
      />
      <main className="relative grid min-h-0 md:grid-cols-[280px_1fr] xl:grid-cols-[300px_1fr_380px]">
        <TownList
          towns={towns}
          selectedId={selectedId}
          onSelect={select}
          sheetOpen={sheetOpen}
          onToggleSheet={() => setSheetOpen((o) => !o)}
        />
        <MapView
          wiredTown={wiredTown}
          boundary={boundary}
          places={places}
          selected={wiredSelected}
          enabled={enabled}
          onToggleCategory={toggleCategory}
          onSelectWired={() => select(wiredTown.id)}
          focusPlace={focusPlace}
          fitKey={fitKey}
          padding={padding}
        />
        <DetailPanel
          town={town}
          boundary={boundary}
          places={places}
          enabled={enabled}
          onToggleCategory={toggleCategory}
          onFocusPlace={focus}
          onRetry={retry}
          open={detailOpen && !!town}
          onClose={() => setDetailOpen(false)}
        />
      </main>
    </div>
  );
}
