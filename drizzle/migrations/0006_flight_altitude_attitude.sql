ALTER TABLE public.flight_positions ADD COLUMN altitude double precision;
ALTER TABLE public.flights ADD COLUMN pitch double precision NOT NULL DEFAULT 0, ADD COLUMN roll double precision NOT NULL DEFAULT 0;
COMMENT ON COLUMN public.flight_positions.altitude IS 'Reported altitude in feet; null for trails recorded before altitude tracking.';