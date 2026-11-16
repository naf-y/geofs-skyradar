CREATE TABLE public.pilot_tokens (
  user_id uuid PRIMARY KEY,
  token text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.pilot_tokens TO authenticated;
GRANT ALL ON public.pilot_tokens TO service_role;
ALTER TABLE public.pilot_tokens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own token" ON public.pilot_tokens FOR SELECT TO authenticated USING (auth.uid() = user_id);