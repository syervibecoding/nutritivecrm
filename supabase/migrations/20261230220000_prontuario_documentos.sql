-- F5: prontuário e documentos (anamnese, prontuário, orientações, manipulados,
-- pedidos de exame, atestados, recibos), modelos, metas e resultados de exames.

-- CPF do paciente (recibos e atestados)
ALTER TABLE public.patients ADD COLUMN IF NOT EXISTS document_number text;

-- Dados profissionais do nutricionista (cabeçalho e assinatura dos documentos)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS professional_council text,
  ADD COLUMN IF NOT EXISTS professional_document text,
  ADD COLUMN IF NOT EXISTS clinic_address text,
  ADD COLUMN IF NOT EXISTS clinic_phone text;

-- Documentos clínicos em texto (HTML sanitizado no app)
CREATE TABLE IF NOT EXISTS public.clinical_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('anamnese', 'prontuario', 'orientacao', 'manipulado', 'pedido_exame', 'atestado', 'recibo')),
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  document_date date NOT NULL DEFAULT current_date,
  released_to_patient boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Modelos do nutricionista (as tags ficam cruas e são trocadas ao aplicar)
CREATE TABLE IF NOT EXISTS public.document_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL,
  name text NOT NULL,
  content text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Metas comportamentais com frequência semanal
CREATE TABLE IF NOT EXISTS public.patient_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  start_date date NOT NULL DEFAULT current_date,
  end_date date NOT NULL,
  frequency smallint NOT NULL DEFAULT 7 CHECK (frequency BETWEEN 1 AND 7),
  weekdays smallint[] NOT NULL DEFAULT '{}',
  released_to_patient boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);

-- Check-ins das metas (marcados pelo nutricionista agora; pelo paciente no portal, depois)
CREATE TABLE IF NOT EXISTS public.goal_checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  goal_id uuid NOT NULL REFERENCES public.patient_goals(id) ON DELETE CASCADE,
  checkin_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (goal_id, checkin_date)
);

-- Resultados de exames laboratoriais: [{analyte, value, unit, refMin, refMax}]
CREATE TABLE IF NOT EXISTS public.lab_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  collected_at date NOT NULL DEFAULT current_date,
  laboratory text,
  results jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS clinical_documents_patient_idx ON public.clinical_documents (patient_id, kind, document_date DESC);
CREATE INDEX IF NOT EXISTS document_templates_user_idx ON public.document_templates (user_id, kind);
CREATE INDEX IF NOT EXISTS patient_goals_patient_idx ON public.patient_goals (patient_id, start_date DESC);
CREATE INDEX IF NOT EXISTS goal_checkins_goal_idx ON public.goal_checkins (goal_id, checkin_date);
CREATE INDEX IF NOT EXISTS lab_results_patient_idx ON public.lab_results (patient_id, collected_at DESC);

-- RLS: tabelas ligadas a paciente exigem que o paciente seja do usuário
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['clinical_documents', 'patient_goals', 'lab_results'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS "Users manage own %s" ON public.%I', t, t);
    EXECUTE format($p$CREATE POLICY "Users manage own %s" ON public.%I FOR ALL TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.patients p WHERE p.id = patient_id AND p.user_id = auth.uid()))$p$, t, t);
    EXECUTE format('DROP POLICY IF EXISTS "Admins can select all %s" ON public.%I', t, t);
    EXECUTE format($p$CREATE POLICY "Admins can select all %s" ON public.%I FOR SELECT TO authenticated
      USING (public.has_role(auth.uid(), 'admin'))$p$, t, t);
    EXECUTE format('DROP TRIGGER IF EXISTS update_%s_updated_at ON public.%I', t, t);
    EXECUTE format('CREATE TRIGGER update_%s_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column()', t, t);
  END LOOP;
END $$;

ALTER TABLE public.document_templates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own document_templates" ON public.document_templates;
CREATE POLICY "Users manage own document_templates" ON public.document_templates
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP TRIGGER IF EXISTS update_document_templates_updated_at ON public.document_templates;
CREATE TRIGGER update_document_templates_updated_at BEFORE UPDATE ON public.document_templates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.goal_checkins ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own goal_checkins" ON public.goal_checkins;
CREATE POLICY "Users manage own goal_checkins" ON public.goal_checkins
  FOR ALL TO authenticated USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.patient_goals g WHERE g.id = goal_id AND g.user_id = auth.uid()));
