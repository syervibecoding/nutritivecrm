-- F9: registro de uso da IA (limite mensal por nutricionista e auditoria). O texto do paciente não é guardado aqui.
CREATE TABLE IF NOT EXISTS public.ai_usage_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  task text NOT NULL,
  patient_id uuid REFERENCES public.patients(id) ON DELETE SET NULL,
  model text,
  tokens_in integer,
  tokens_out integer,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_usage_log_user_idx ON public.ai_usage_log (user_id, created_at DESC);

ALTER TABLE public.ai_usage_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users read own ai_usage_log" ON public.ai_usage_log;
CREATE POLICY "Users read own ai_usage_log" ON public.ai_usage_log FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users insert own ai_usage_log" ON public.ai_usage_log;
CREATE POLICY "Users insert own ai_usage_log" ON public.ai_usage_log FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Admins can select all ai_usage_log" ON public.ai_usage_log;
CREATE POLICY "Admins can select all ai_usage_log" ON public.ai_usage_log FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
