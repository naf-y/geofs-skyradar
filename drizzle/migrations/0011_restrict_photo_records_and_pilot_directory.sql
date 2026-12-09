DROP POLICY "Aircraft photo details are public" ON public.aircraft_photos;
CREATE POLICY "Pilots read own aircraft photo" ON public.aircraft_photos FOR SELECT TO authenticated USING (auth.uid() = user_id);
REVOKE SELECT ON public.aircraft_photos FROM anon;
DROP POLICY "Signed-in users read pilot directory" ON public.radar_pilots;
REVOKE SELECT ON public.radar_pilots FROM anon, authenticated;