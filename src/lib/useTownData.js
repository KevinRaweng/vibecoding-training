import { useCallback, useEffect, useState } from "react";
import { fetchBoundary, fetchPlaces } from "./osm.js";

/**
 * Loads a wired town's boundary straight away (so it can be drawn and clicked
 * on the map) and its places only once `wantPlaces` is true.
 */
export function useTownData(town, wantPlaces) {
  const [boundary, setBoundary] = useState({ status: "idle" });
  const [places, setPlaces] = useState({ status: "idle" });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    if (!town?.osm) return;
    const ctrl = new AbortController();
    setBoundary({ status: "loading" });
    fetchBoundary(town, { signal: ctrl.signal })
      .then((data) => setBoundary({ status: "ready", data }))
      .catch((e) => !ctrl.signal.aborted && setBoundary({ status: "error", error: e.message }));
    return () => ctrl.abort();
  }, [town, attempt]);

  useEffect(() => {
    if (!wantPlaces || boundary.status !== "ready") return;
    const ctrl = new AbortController();
    setPlaces({ status: "loading" });
    fetchPlaces(town, boundary.data, { signal: ctrl.signal })
      .then((data) => setPlaces({ status: "ready", data }))
      .catch((e) => !ctrl.signal.aborted && setPlaces({ status: "error", error: e.message }));
    return () => ctrl.abort();
  }, [town, boundary, wantPlaces, attempt]);

  return { boundary, places, retry };
}
