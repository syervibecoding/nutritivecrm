
-- Drop restrictive policies and recreate as permissive
DROP POLICY IF EXISTS "Allow all for authenticated users" ON public.patients;
DROP POLICY IF EXISTS "Allow all for authenticated users" ON public.follow_up_steps;
DROP POLICY IF EXISTS "Allow all for authenticated users" ON public.message_templates;

CREATE POLICY "Allow all access" ON public.patients FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access" ON public.follow_up_steps FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access" ON public.message_templates FOR ALL USING (true) WITH CHECK (true);
