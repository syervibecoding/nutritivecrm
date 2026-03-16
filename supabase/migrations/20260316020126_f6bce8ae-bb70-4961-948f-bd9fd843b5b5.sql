
-- Table for custom follow-up cycle configs per user
CREATE TABLE public.custom_follow_up_configs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  step_name text NOT NULL,
  label text NOT NULL,
  days_after integer NOT NULL DEFAULT 0,
  step_order integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE public.custom_follow_up_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select own configs" ON public.custom_follow_up_configs
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own configs" ON public.custom_follow_up_configs
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own configs" ON public.custom_follow_up_configs
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own configs" ON public.custom_follow_up_configs
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Trigger: seed default cycle steps for new users
CREATE OR REPLACE FUNCTION public.seed_default_follow_up_configs()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.custom_follow_up_configs (user_id, step_name, label, days_after, step_order) VALUES
    (NEW.id, 'pos_consulta', 'Pós-Consulta', 0, 1),
    (NEW.id, '7_dias', '7 Dias', 7, 2),
    (NEW.id, '15_dias', '15 Dias', 15, 3),
    (NEW.id, '30_dias', '30 Dias + Ebook', 30, 4),
    (NEW.id, '45_dias', '45 Dias', 45, 5),
    (NEW.id, '60_dias', '60 Dias', 60, 6);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_profile_created_seed_configs
  AFTER INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.seed_default_follow_up_configs();
