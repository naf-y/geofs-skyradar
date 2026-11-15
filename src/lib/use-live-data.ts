import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { STALE_MS, isLive } from "./flight-rules";

export type Flight = Database["public"]["Tables"]["flights"]["Row"];
export type Tag = Database["public"]["Tables"]["callsign_tags"]["Row"];

export function useLiveFlights() {
  const [rows, setRows] = useState<Record<string, Flight>>({});
  const [, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const since = new Date(Date.now() - STALE_MS).toISOString();
      const { data } = await supabase.from("flights").select("*").gte("updated_at", since).limit(1000);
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
  return { tags, reload: async () => {
    const { data } = await supabase.from("callsign_tags").select("*");
    if (data) setTags(Object.fromEntries(data.map((t) => [t.callsign, t])));
  } };
}

export type Airport = [icao: string, name: string, lat: number, lon: number, size: 0 | 1 | 2, iata: string, city: string, country: string];
let airportCache: Promise<Airport[]> | null = null;
export function loadAirports() {
  airportCache ??= fetch("/airports.json").then((r) => r.json());
  return airportCache;
}
