-- F1 + F2: ficha clínica (perfil e consultas), antropometria e cálculo energético

-- Perfil clínico no paciente
ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS sex text CHECK (sex IN ('feminino', 'masculino')),
  ADD COLUMN IF NOT EXISTS height_cm numeric(5,1),
  ADD COLUMN IF NOT EXISTS objective text,
  ADD COLUMN IF NOT EXISTS clinical_notes text;

-- Histórico de consultas
CREATE TABLE IF NOT EXISTS public.consultations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  consulted_at date NOT NULL DEFAULT current_date,
  kind text NOT NULL DEFAULT 'retorno' CHECK (kind IN ('primeira', 'retorno', 'online', 'outro')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Avaliações antropométricas (medidas e resultados em JSON, para acompanhar a evolução dos protocolos)
CREATE TABLE IF NOT EXISTS public.anthropometric_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  assessed_at date NOT NULL DEFAULT current_date,
  kind text NOT NULL DEFAULT 'adulto' CHECK (kind IN ('adulto', 'infantil')),
  protocol text NOT NULL DEFAULT 'nenhum',
  density_equation text NOT NULL DEFAULT 'brozek' CHECK (density_equation IN ('siri', 'brozek')),
  measures jsonb NOT NULL DEFAULT '{}'::jsonb,
  results jsonb NOT NULL DEFAULT '{}'::jsonb,
  notes text,
  released_to_patient boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Cálculos de gasto energético
CREATE TABLE IF NOT EXISTS public.energy_calculations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'Sem nome',
  calculated_at date NOT NULL DEFAULT current_date,
  formula text NOT NULL DEFAULT 'mifflin',
  inputs jsonb NOT NULL DEFAULT '{}'::jsonb,
  bmr_kcal numeric(7,1),
  tee_kcal numeric(7,1),
  results jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS consultations_patient_idx ON public.consultations (patient_id, consulted_at DESC);
CREATE INDEX IF NOT EXISTS anthropometric_assessments_patient_idx ON public.anthropometric_assessments (patient_id, assessed_at DESC);
CREATE INDEX IF NOT EXISTS energy_calculations_patient_idx ON public.energy_calculations (patient_id, calculated_at DESC);

-- RLS: cada nutricionista vê só os próprios registros; admin pode ler tudo (mesmo padrão de patients)
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['consultations', 'anthropometric_assessments', 'energy_calculations'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS "Users manage own %s" ON public.%I', t, t);
    EXECUTE format('CREATE POLICY "Users manage own %s" ON public.%I FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.patients p WHERE p.id = patient_id AND p.user_id = auth.uid()))', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "Admins can select all %s" ON public.%I', t, t);
    EXECUTE format('CREATE POLICY "Admins can select all %s" ON public.%I FOR SELECT TO authenticated USING (public.has_role(auth.uid(), ''admin''))', t, t);
    EXECUTE format('DROP TRIGGER IF EXISTS update_%s_updated_at ON public.%I', t, t);
    EXECUTE format('CREATE TRIGGER update_%s_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column()', t, t);
  END LOOP;
END $$;
