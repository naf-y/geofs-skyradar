CREATE TABLE public.flights (
  pilot_id text PRIMARY KEY,
  callsign text NOT NULL,
  aircraft text,
  lat double precision NOT NULL,
  lon double precision NOT NULL,
  altitude double precision NOT NULL DEFAULT 0,
  heading double precision NOT NULL DEFAULT 0,
  speed double precision NOT NULL DEFAULT 0,
  squawk text NOT NULL DEFAULT '2000',
  departure text,
  arrival text,
  is_owner boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.flights TO anon, authenticated;
GRANT ALL ON public.flights TO service_role;
ALTER TABLE public.flights ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view flights" ON public.flights FOR SELECT TO anon, authenticated USING (true);
CREATE INDEX flights_updated_idx ON public.flights(updated_at);

CREATE TABLE public.callsign_tags (
  callsign text PRIMARY KEY,
  color text NOT NULL DEFAULT '#a855f7',
  label text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.callsign_tags TO anon, authenticated;
GRANT ALL ON public.callsign_tags TO service_role;
ALTER TABLE public.callsign_tags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view tags" ON public.callsign_tags FOR SELECT TO anon, authenticated USING (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.flights;
ALTER PUBLICATION supabase_realtime ADD TABLE public.callsign_tags;