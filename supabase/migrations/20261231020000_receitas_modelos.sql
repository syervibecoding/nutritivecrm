-- F10: receitas culinárias (calculadas ou comuns), compartilhamento por código e modelos de plano e de refeição.

CREATE TABLE IF NOT EXISTS public.recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  kind text NOT NULL DEFAULT 'calculada' CHECK (kind IN ('calculada', 'comum')),
  unit text NOT NULL DEFAULT 'g' CHECK (unit IN ('g', 'ml')),
  servings integer NOT NULL DEFAULT 1 CHECK (servings > 0),
  final_weight numeric(8,1),
  ingredients jsonb NOT NULL DEFAULT '[]'::jsonb,
  measures jsonb NOT NULL DEFAULT '[]'::jsonb,
  instructions text NOT NULL DEFAULT '',
  category text,
  share_code text NOT NULL UNIQUE DEFAULT upper(substr(md5(gen_random_uuid()::text), 1, 8)),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Modelos de plano alimentar inteiro ou de uma refeição, para reaproveitar entre pacientes
CREATE TABLE IF NOT EXISTS public.meal_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('plan', 'meal')),
  name text NOT NULL,
  method text,
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS recipes_user_idx ON public.recipes (user_id, name);
CREATE INDEX IF NOT EXISTS meal_templates_user_idx ON public.meal_templates (user_id, kind, name);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['recipes', 'meal_templates'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS "Users manage own %s" ON public.%I', t, t);
    EXECUTE format('CREATE POLICY "Users manage own %s" ON public.%I FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)', t, t);
    EXECUTE format('DROP TRIGGER IF EXISTS update_%s_updated_at ON public.%I', t, t);
    EXECUTE format('CREATE TRIGGER update_%s_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column()', t, t);
  END LOOP;
END $$;

-- Importar a receita de outro nutricionista pelo código: cria uma cópia na conta de quem importa.
-- SECURITY DEFINER só para ler a receita de origem pelo código exato; nada mais é exposto.
CREATE OR REPLACE FUNCTION public.import_recipe_by_code(p_code text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  src public.recipes%ROWTYPE;
  new_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Faça login'; END IF;
  SELECT * INTO src FROM public.recipes WHERE share_code = upper(trim(p_code));
  IF NOT FOUND THEN RAISE EXCEPTION 'Código não encontrado'; END IF;
  INSERT INTO public.recipes (user_id, name, kind, unit, servings, final_weight, ingredients, measures, instructions, category)
  VALUES (auth.uid(), src.name, src.kind, src.unit, src.servings, src.final_weight, src.ingredients, src.measures, src.instructions, src.category)
  RETURNING id INTO new_id;
  RETURN new_id;
END $$;
REVOKE ALL ON FUNCTION public.import_recipe_by_code(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.import_recipe_by_code(text) TO authenticated;
