DROP POLICY "Pilots submit own aircraft photo" ON public.aircraft_photos;
DROP POLICY "Pilots resubmit own aircraft photo" ON public.aircraft_photos;
CREATE POLICY "Pilots publish own aircraft photo" ON public.aircraft_photos FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND status = 'approved' AND storage_path LIKE auth.uid()::text || '/%');
CREATE POLICY "Pilots replace own aircraft photo" ON public.aircraft_photos FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id AND status = 'approved' AND storage_path LIKE auth.uid()::text || '/%');