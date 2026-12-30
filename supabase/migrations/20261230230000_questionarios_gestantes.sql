-- F6 questionários e F7 acompanhamento de gestantes.

-- Questionários criados pelo nutricionista (perguntas e faixas de pontuação)
CREATE TABLE IF NOT EXISTS public.questionnaire_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  bands jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Aplicações de questionário no paciente; questionnaire_key: "findrisc", "fib4"... ou "custom:<uuid>"
-- definition guarda uma cópia do questionário próprio, para o resultado não mudar se o modelo for editado
CREATE TABLE IF NOT EXISTS public.questionnaire_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  questionnaire_key text NOT NULL,
  name text NOT NULL,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  definition jsonb,
  score numeric,
  result_label text,
  result_level text,
  notes text,
  applied_at date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Acompanhamento gestacional
CREATE TABLE IF NOT EXISTS public.pregnancies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  pre_weight_kg numeric(5,2) NOT NULL CHECK (pre_weight_kg > 0),
  height_cm numeric(5,1) NOT NULL CHECK (height_cm > 0),
  lmp date NOT NULL,
  pregnancy_type text NOT NULL DEFAULT 'unica' CHECK (pregnancy_type IN ('unica', 'gemelar')),
  energy_addition_kcal numeric,
  notes text,
  finished_at date,
  released_to_patient boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pregnancy_weeks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  pregnancy_id uuid NOT NULL REFERENCES public.pregnancies(id) ON DELETE CASCADE,
  week smallint NOT NULL CHECK (week BETWEEN 1 AND 42),
  measured_at date NOT NULL DEFAULT current_date,
  weight_kg numeric(5,2),
  triceps_mm numeric(5,1),
  arm_cm numeric(5,1),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (pregnancy_id, week)
);

CREATE INDEX IF NOT EXISTS questionnaire_templates_user_idx ON public.questionnaire_templates (user_id);
CREATE INDEX IF NOT EXISTS questionnaire_responses_patient_idx ON public.questionnaire_responses (patient_id, questionnaire_key, applied_at DESC);
CREATE INDEX IF NOT EXISTS pregnancies_patient_idx ON public.pregnancies (patient_id, lmp DESC);
CREATE INDEX IF NOT EXISTS pregnancy_weeks_pregnancy_idx ON public.pregnancy_weeks (pregnancy_id, week);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['questionnaire_responses', 'pregnancies'] LOOP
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

ALTER TABLE public.questionnaire_templates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own questionnaire_templates" ON public.questionnaire_templates;
CREATE POLICY "Users manage own questionnaire_templates" ON public.questionnaire_templates
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP TRIGGER IF EXISTS update_questionnaire_templates_updated_at ON public.questionnaire_templates;
CREATE TRIGGER update_questionnaire_templates_updated_at BEFORE UPDATE ON public.questionnaire_templates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.pregnancy_weeks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own pregnancy_weeks" ON public.pregnancy_weeks;
CREATE POLICY "Users manage own pregnancy_weeks" ON public.pregnancy_weeks
  FOR ALL TO authenticated USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.pregnancies g WHERE g.id = pregnancy_id AND g.user_id = auth.uid()));
