ALTER TABLE public.flights ADD COLUMN IF NOT EXISTS route jsonb;

CREATE TABLE public.flight_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  callsign text NOT NULL,
  aircraft text,
  departure text,
  arrival text,
  distance_nm double precision NOT NULL DEFAULT 0,
  max_altitude double precision NOT NULL DEFAULT 0,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, DELETE ON public.flight_history TO authenticated;
GRANT ALL ON public.flight_history TO service_role;
ALTER TABLE public.flight_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own history read" ON public.flight_history FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Own history delete" ON public.flight_history FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.pilot_profiles (
  user_id uuid PRIMARY KEY,
  display_name text,
  callsign text,
  geofs_id text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.pilot_profiles TO authenticated;
GRANT ALL ON public.pilot_profiles TO service_role;
ALTER TABLE public.pilot_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own profile read" ON public.pilot_profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Own profile insert" ON public.pilot_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own profile update" ON public.pilot_profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);