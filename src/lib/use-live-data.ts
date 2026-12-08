import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { STALE_MS, isLive } from "./flight-rules";

export type Flight = Database["public"]["Tables"]["flights"]["Row"];
export type Tag = Database["public"]["Tables"]["callsign_tags"]["Row"];
export type Position = Database["public"]["Tables"]["flight_positions"]["Row"];

export function useFlightTrail(pilotId: string | null) {
  const [positions, setPositions] = useState<Position[]>([]);
  useEffect(() => {
    setPositions([]);
    if (!pilotId) return;
    let active = true;
    const load = async () => {
      const { data } = await supabase
        .from("flight_positions")
        .select("*")
        .eq("pilot_id", pilotId)
        .order("recorded_at", { ascending: false })
        .limit(6000);
      if (active && data) setPositions(data.reverse());
    };
    load();
    const interval = setInterval(load, 4000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [pilotId]);
  return positions;
}

export function usePilotDirectory() {
  const [pilots, setPilots] = useState<Database["public"]["Tables"]["radar_pilots"]["Row"][]>([]);
  useEffect(() => {
    supabase
      .from("radar_pilots")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(1000)
      .then(({ data }) => {
        if (data) setPilots(data);
      });
  }, []);
  return pilots;
}

export function useLiveFlights() {
  const [rows, setRows] = useState<Record<string, Flight>>({});
  const [, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const since = new Date(Date.now() - STALE_MS).toISOString();
      const { data } = await supabase
        .from("flights")
        .select("*")
        .gte("updated_at", since)
        .limit(1000);
      if (active && data) setRows(Object.fromEntries(data.map((f) => [f.pilot_id, f])));
    };
    load();
    const channel = supabase
      .channel(`flights-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "flights" }, (p) => {
        setRows((prev) => {
          const next = { ...prev };
          if (p.eventType === "DELETE") delete next[(p.old as Flight).pilot_id];
          else next[(p.new as Flight).pilot_id] = p.new as Flight;
          return next;
        });
      })
      .subscribe();
    const tick = setInterval(() => setTick((t) => t + 1), 5000);
    const reload = setInterval(load, 30000);
    return () => {
      active = false;
      clearInterval(tick);
      clearInterval(reload);
      supabase.removeChannel(channel);
    };
  }, []);

  return Object.values(rows).filter((f) => isLive(f.updated_at));
}

export function useTags() {
  const [tags, setTags] = useState<Record<string, Tag>>({});
  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.from("callsign_tags").select("*");
      if (data) setTags(Object.fromEntries(data.map((t) => [t.callsign, t])));
    };
    load();
    const channel = supabase
      .channel(`tags-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "callsign_tags" }, load)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);
  return {
    tags,
    reload: async () => {
      const { data } = await supabase.from("callsign_tags").select("*");
      if (data) setTags(Object.fromEntries(data.map((t) => [t.callsign, t])));
    },
  };
}

export type Airport = [
  icao: string,
  name: string,
  lat: number,
  lon: number,
  size: 0 | 1 | 2,
  iata: string,
  city: string,
  country: string,
];
let airportCache: Promise<Airport[]> | null = null;
export function loadAirports() {
  airportCache ??= fetch("/airports.json").then((r) => r.json());
  return airportCache;
}

export type Acars = Database["public"]["Tables"]["acars_messages"]["Row"];
export function useAcars() {
  const [msgs, setMsgs] = useState<Acars[]>([]);
  useEffect(() => {
    supabase
      .from("acars_messages")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data }) => data && setMsgs(data));
    const channel = supabase
      .channel(`acars-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "acars_messages" }, (p) =>
        setMsgs((prev) => [p.new as Acars, ...prev].slice(0, 50)),
      )
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "acars_messages" }, (p) =>
        setMsgs((prev) => prev.filter((m) => m.id !== (p.old as Acars).id)),
      )
      .subscribe();
    const reload = setInterval(
      () =>
        supabase
          .from("acars_messages")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(50)
          .then(({ data }) => data && setMsgs(data)),
      20000,
    );
    return () => {
      clearInterval(reload);
      supabase.removeChannel(channel);
    };
  }, []);
  return msgs;
}

/** Shares which flight this viewer is watching and returns watcher counts per pilot. */
export function useWatchers(watching: string | null) {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [channel, setChannel] = useState<ReturnType<typeof supabase.channel> | null>(null);
  useEffect(() => {
    const ch = supabase.channel("radar-watchers", {
      config: { presence: { key: crypto.randomUUID() } },
    });
    ch.on("presence", { event: "sync" }, () => {
      const c: Record<string, number> = {};
      for (const list of Object.values(ch.presenceState<{ watching: string | null }>()))
        for (const p of list.slice(0, 1)) if (p.watching) c[p.watching] = (c[p.watching] ?? 0) + 1;
      setCounts(c);
    }).subscribe((s) => {
      if (s === "SUBSCRIBED") setChannel(ch);
    });
    return () => {
      supabase.removeChannel(ch);
    };
  }, []);
  useEffect(() => {
    channel?.track({ watching });
  }, [channel, watching]);
  useEffect(() => {
    const viewerId = (window.__skyViewer ??= crypto.randomUUID());
    const beat = () =>
      fetch("/api/public/watch", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ viewerId, pilotId: watching }),
        keepalive: true,
      }).catch(() => {});
    beat();
    const t = watching ? setInterval(beat, 15000) : undefined;
    return () => clearInterval(t);
  }, [watching]);
  return counts;
}

export type AircraftPhoto = Database["public"]["Tables"]["aircraft_photos"]["Row"];
export function useAircraftPhoto(pilotId: string | null) {
  const [photo, setPhoto] = useState<AircraftPhoto | null>(null);
  useEffect(() => {
    setPhoto(null);
    if (!pilotId) return;
    let active = true;
    supabase
      .from("aircraft_photos")
      .select("*")
      .eq("user_id", pilotId)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setPhoto(data);
      });
    return () => {
      active = false;
    };
  }, [pilotId]);
  return {
    photo,
    url:
      photo && pilotId
        ? `/api/public/aircraft-photo/${pilotId}?v=${encodeURIComponent(photo.updated_at)}`
        : null,
  };
}

declare global {
  interface Window {
    __skyViewer?: string;
  }
}
