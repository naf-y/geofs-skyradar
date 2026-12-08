CREATE TABLE public.aircraft_photos (
  user_id uuid PRIMARY KEY,
  aircraft text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  content_type text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.aircraft_photos TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.aircraft_photos TO authenticated;
GRANT ALL ON public.aircraft_photos TO service_role;
ALTER TABLE public.aircraft_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Aircraft photo details are public" ON public.aircraft_photos FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Pilots add own aircraft photo" ON public.aircraft_photos FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Pilots update own aircraft photo" ON public.aircraft_photos FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Pilots delete own aircraft photo" ON public.aircraft_photos FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Pilots upload aircraft photos to own folder" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'aircraft-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Pilots update aircraft photos in own folder" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'aircraft-photos' AND (storage.foldername(name))[1] = auth.uid()::text) WITH CHECK (bucket_id = 'aircraft-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Pilots delete aircraft photos in own folder" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'aircraft-photos' AND (storage.foldername(name))[1] = auth.uid()::text);