CREATE TABLE public.radar_access (pilot_id uuid PRIMARY KEY DEFAULT gen_random_uuid(), token_hash text NOT NULL UNIQUE, geofs_id text NOT NULL CHECK (geofs_id ~ '^[1-9][0-9]{0,11}$'), callsign text NOT NULL CHECK (length(callsign) BETWEEN 1 AND 24), created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.radar_access TO service_role;
ALTER TABLE public.radar_access ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.radar_access IS 'Private capability tokens for self-reported GeoFS pilots; no owner privileges';