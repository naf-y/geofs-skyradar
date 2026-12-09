ALTER TABLE public.aircraft_photos ADD COLUMN status text NOT NULL DEFAULT 'approved';
ALTER TABLE public.aircraft_photos ADD COLUMN reviewed_at timestamptz;
ALTER TABLE public.aircraft_photos ADD CONSTRAINT aircraft_photo_status CHECK (status IN ('pending','approved','rejected'));
DROP POLICY "Pilots add own aircraft photo" ON public.aircraft_photos;
DROP POLICY "Pilots update own aircraft photo" ON public.aircraft_photos;
CREATE POLICY "Pilots submit own aircraft photo" ON public.aircraft_photos FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND status = 'pending' AND storage_path LIKE auth.uid()::text || '/%');
CREATE POLICY "Pilots resubmit own aircraft photo" ON public.aircraft_photos FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id AND status = 'pending' AND storage_path LIKE auth.uid()::text || '/%');

CREATE TABLE public.aircraft_photo_library (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  aircraft text NOT NULL,
  airline text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  content_type text NOT NULL,
  credit text NOT NULL,
  source_url text NOT NULL,
  license text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.aircraft_photo_library TO service_role;
ALTER TABLE public.aircraft_photo_library ENABLE ROW LEVEL SECURITY;