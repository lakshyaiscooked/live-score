import { useEffect, useRef, useState } from "react";
import { api } from "./api";

// Generic loader: const { data, loading, error, reload } = useFetch("/matches")
export function useFetch(path, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    if (!path) return;
    api(path)
      .then((data) => alive && setState({ data, loading: false, error: "" }))
      .catch((e) => alive && setState({ data: null, loading: false, error: e.message }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, tick, ...deps]);
  return { ...state, reload: () => setTick((t) => t + 1) };
}

// Poll REST endpoints so live score updates work across Vercel serverless instances.
// room = { feed: true } | { match: id } | { tournament: id }
export function useLiveRoom(room, onUpdate, onPoints) {
  const key = JSON.stringify(room);
  const h = useRef({});
  h.current = { onUpdate, onPoints }; // always call the latest handlers without re-subscribing
  useEffect(() => {
    const r = JSON.parse(key);
    let active = true;
    let pointsFingerprint = "";
    const seen = new Map();

    const poll = async () => {
      if (!active || document.visibilityState === "hidden") return;
      try {
        let matches = [];
        if (r.match) {
          const data = await api(`/matches/${encodeURIComponent(r.match)}`);
          matches = data.match ? [data.match] : [];
        } else if (r.tournament) {
          const data = await api(`/matches?tournament=${encodeURIComponent(r.tournament)}&limit=100`);
          matches = data.matches || [];
        } else if (r.feed) {
          const data = await api("/matches?limit=100");
          matches = data.matches || [];
        }

        if (!active) return;
        for (const match of matches) {
          const fingerprint = JSON.stringify({
            updatedAt: match.updatedAt,
            status: match.status,
            scoreA: match.scoreA,
            scoreB: match.scoreB,
            winner: match.winner,
            note: match.note,
            eventCount: match.events?.length,
          });
          if (seen.get(match._id) !== fingerprint) {
            seen.set(match._id, fingerprint);
            h.current.onUpdate && h.current.onUpdate(match);
          }
        }

        if (r.tournament && h.current.onPoints) {
          const nextFingerprint = JSON.stringify(matches
            .filter((match) => match.status === "completed")
            .map((match) => [match._id, match.updatedAt, match.winner, match.scoreA, match.scoreB]));
          if (pointsFingerprint && nextFingerprint !== pointsFingerprint) h.current.onPoints();
          pointsFingerprint = nextFingerprint;
        }
      } catch {
        // Keep the last successful data visible during temporary network errors.
      }
    };
    poll();
    const timer = setInterval(poll, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [key]);
}

// Keeps a list of matches in sync with live updates (merge by _id)
export function useLiveList(initial, filter = () => true) {
  const [list, setList] = useState(initial || []);
  useEffect(() => setList(initial || []), [initial]);
  const onUpdate = (m) =>
    setList((cur) => {
      const has = cur.some((x) => x._id === m._id);
      if (has) return cur.map((x) => (x._id === m._id ? m : x));
      return filter(m) ? [m, ...cur] : cur;
    });
  return [list, onUpdate];
}
