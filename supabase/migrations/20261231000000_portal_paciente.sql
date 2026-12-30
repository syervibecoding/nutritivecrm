-- F8: portal do paciente (link secreto, sem conta), diário alimentar com fotos e mensagens.
-- O paciente nunca acessa as tabelas direto: a função "patient-portal" valida o link e usa a chave de serviço.

CREATE TABLE IF NOT EXISTS public.patient_portals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL UNIQUE REFERENCES public.patients(id) ON DELETE CASCADE,
  access_token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  is_active boolean NOT NULL DEFAULT true,
  diary_enabled boolean NOT NULL DEFAULT true,
  last_access_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.food_diary_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  eaten_at timestamptz NOT NULL DEFAULT now(),
  meal text NOT NULL,
  comment text CHECK (char_length(comment) <= 500),
  photo_path text,
  reaction text,
  reacted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.diary_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entry_id uuid NOT NULL REFERENCES public.food_diary_entries(id) ON DELETE CASCADE,
  author text NOT NULL CHECK (author IN ('nutri', 'patient')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 200),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS food_diary_entries_user_idx ON public.food_diary_entries (user_id, eaten_at DESC);
CREATE INDEX IF NOT EXISTS food_diary_entries_patient_idx ON public.food_diary_entries (patient_id, eaten_at DESC);
CREATE INDEX IF NOT EXISTS diary_messages_entry_idx ON public.diary_messages (entry_id, created_at);

ALTER TABLE public.patient_portals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own patient_portals" ON public.patient_portals;
CREATE POLICY "Users manage own patient_portals" ON public.patient_portals FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.patients p WHERE p.id = patient_id AND p.user_id = auth.uid()));
DROP TRIGGER IF EXISTS update_patient_portals_updated_at ON public.patient_portals;
CREATE TRIGGER update_patient_portals_updated_at BEFORE UPDATE ON public.patient_portals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.food_diary_entries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own food_diary_entries" ON public.food_diary_entries;
CREATE POLICY "Users manage own food_diary_entries" ON public.food_diary_entries FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.patients p WHERE p.id = patient_id AND p.user_id = auth.uid()));

ALTER TABLE public.diary_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own diary_messages" ON public.diary_messages;
CREATE POLICY "Users manage own diary_messages" ON public.diary_messages FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.food_diary_entries e WHERE e.id = entry_id AND e.user_id = auth.uid()));

-- Fotos do diário: bucket privado, pasta = id do paciente. O envio é feito pela função; o nutricionista lê e apaga as dos seus pacientes.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('food-diary', 'food-diary', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Nutri reads own patients diary photos" ON storage.objects;
CREATE POLICY "Nutri reads own patients diary photos" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'food-diary' AND EXISTS (
    SELECT 1 FROM public.patients p WHERE p.id::text = (storage.foldername(name))[1] AND p.user_id = auth.uid()));
DROP POLICY IF EXISTS "Nutri deletes own patients diary photos" ON storage.objects;
CREATE POLICY "Nutri deletes own patients diary photos" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'food-diary' AND EXISTS (
    SELECT 1 FROM public.patients p WHERE p.id::text = (storage.foldername(name))[1] AND p.user_id = auth.uid()));
