
-- Add user_id to patients
ALTER TABLE public.patients ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add user_id to packages
ALTER TABLE public.packages ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add user_id to message_templates
ALTER TABLE public.message_templates ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- Drop old permissive policies
DROP POLICY IF EXISTS "Allow all access" ON public.patients;
DROP POLICY IF EXISTS "Allow all access" ON public.packages;
DROP POLICY IF EXISTS "Allow all access" ON public.message_templates;
DROP POLICY IF EXISTS "Allow all access" ON public.follow_up_steps;

-- Patients: user can CRUD own
CREATE POLICY "Users can select own patients" ON public.patients FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own patients" ON public.patients FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own patients" ON public.patients FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own patients" ON public.patients FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Packages: user can CRUD own
CREATE POLICY "Users can select own packages" ON public.packages FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own packages" ON public.packages FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own packages" ON public.packages FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own packages" ON public.packages FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Message templates: user can CRUD own
CREATE POLICY "Users can select own templates" ON public.message_templates FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own templates" ON public.message_templates FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own templates" ON public.message_templates FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own templates" ON public.message_templates FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Follow-up steps: access via patient ownership
CREATE POLICY "Users can select own follow_up_steps" ON public.follow_up_steps FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.patients WHERE patients.id = follow_up_steps.patient_id AND patients.user_id = auth.uid()));
CREATE POLICY "Users can insert own follow_up_steps" ON public.follow_up_steps FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.patients WHERE patients.id = follow_up_steps.patient_id AND patients.user_id = auth.uid()));
CREATE POLICY "Users can update own follow_up_steps" ON public.follow_up_steps FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.patients WHERE patients.id = follow_up_steps.patient_id AND patients.user_id = auth.uid()));
CREATE POLICY "Users can delete own follow_up_steps" ON public.follow_up_steps FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.patients WHERE patients.id = follow_up_steps.patient_id AND patients.user_id = auth.uid()));
