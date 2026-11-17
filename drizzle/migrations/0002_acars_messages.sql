CREATE TABLE public.acars_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pilot_id uuid NOT NULL,
  callsign text NOT NULL,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.acars_messages TO anon, authenticated;
GRANT ALL ON public.acars_messages TO service_role;
ALTER TABLE public.acars_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read ACARS" ON public.acars_messages FOR SELECT TO anon, authenticated USING (true);
CREATE INDEX acars_messages_created_idx ON public.acars_messages (created_at DESC);
ALTER PUBLICATION supabase_realtime ADD TABLE public.acars_messages;