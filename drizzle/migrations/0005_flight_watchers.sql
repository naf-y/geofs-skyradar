CREATE TABLE public.flight_watchers (viewer_id uuid PRIMARY KEY, pilot_id uuid NOT NULL, seen_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.flight_watchers TO service_role;
ALTER TABLE public.flight_watchers ENABLE ROW LEVEL SECURITY;
CREATE INDEX flight_watchers_pilot_idx ON public.flight_watchers (pilot_id, seen_at);