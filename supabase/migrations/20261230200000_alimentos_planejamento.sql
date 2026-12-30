-- F3 + F4: alimentos próprios, medidas caseiras e planejamento alimentar.
-- A tabela TACO fica no app (src/data/taco.json); aqui só o que cada nutricionista cria.

-- Alimentos cadastrados pelo nutricionista (valores por 100 g ou 100 ml)
CREATE TABLE IF NOT EXISTS public.custom_foods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'Meus alimentos',
  unit text NOT NULL DEFAULT 'g' CHECK (unit IN ('g', 'ml')),
  nutrients jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Medidas caseiras do nutricionista, para qualquer alimento (TACO ou próprio)
-- food_key: "taco:<id>" ou "custom:<uuid>"
CREATE TABLE IF NOT EXISTS public.food_measures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  food_key text NOT NULL,
  name text NOT NULL,
  grams numeric(8,2) NOT NULL CHECK (grams > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Planos alimentares do paciente; refeições e itens em JSON, com os nutrientes de cada item copiados no momento da prescrição
CREATE TABLE IF NOT EXISTS public.meal_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'Plano alimentar',
  method text NOT NULL DEFAULT 'alimentos' CHECK (method IN ('alimentos', 'qualitativo')),
  planned_at date NOT NULL DEFAULT current_date,
  energy_calculation_id uuid REFERENCES public.energy_calculations(id) ON DELETE SET NULL,
  targets jsonb NOT NULL DEFAULT '{}'::jsonb,
  meals jsonb NOT NULL DEFAULT '[]'::jsonb,
  guidance text,
  released_to_patient boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS custom_foods_user_idx ON public.custom_foods (user_id);
CREATE INDEX IF NOT EXISTS food_measures_user_food_idx ON public.food_measures (user_id, food_key);
CREATE INDEX IF NOT EXISTS meal_plans_patient_idx ON public.meal_plans (patient_id, planned_at DESC);

ALTER TABLE public.custom_foods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_measures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own custom_foods" ON public.custom_foods;
CREATE POLICY "Users manage own custom_foods" ON public.custom_foods
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own food_measures" ON public.food_measures;
CREATE POLICY "Users manage own food_measures" ON public.food_measures
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own meal_plans" ON public.meal_plans;
CREATE POLICY "Users manage own meal_plans" ON public.meal_plans
  FOR ALL TO authenticated USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.patients p WHERE p.id = patient_id AND p.user_id = auth.uid()));

DROP POLICY IF EXISTS "Admins can select all meal_plans" ON public.meal_plans;
CREATE POLICY "Admins can select all meal_plans" ON public.meal_plans
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS update_custom_foods_updated_at ON public.custom_foods;
CREATE TRIGGER update_custom_foods_updated_at BEFORE UPDATE ON public.custom_foods
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_meal_plans_updated_at ON public.meal_plans;
CREATE TRIGGER update_meal_plans_updated_at BEFORE UPDATE ON public.meal_plans
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
