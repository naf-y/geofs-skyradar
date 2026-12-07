DROP POLICY IF EXISTS "Anyone can read ACARS" ON public.acars_messages;
CREATE POLICY "Recent public ACARS" ON public.acars_messages FOR SELECT TO anon, authenticated USING (created_at > now() - interval '12 hours');
DROP POLICY IF EXISTS "Public pilot identities only" ON public.radar_pilots;
REVOKE SELECT ON public.radar_pilots FROM anon;
CREATE POLICY "Signed-in users read pilot directory" ON public.radar_pilots FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);