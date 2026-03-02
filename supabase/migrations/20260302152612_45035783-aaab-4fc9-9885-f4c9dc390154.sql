
-- Enum for patient status
CREATE TYPE public.patient_status AS ENUM ('ativo', 'finalizado', 'reagendado');

-- Enum for package type
CREATE TYPE public.package_type AS ENUM ('avulsa', 'pacote');

-- Enum for follow-up step status
CREATE TYPE public.step_status AS ENUM ('pendente', 'enviado', 'atrasado');

-- Patients table
CREATE TABLE public.patients (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  birth_date DATE,
  first_consultation_date DATE NOT NULL,
  package_type public.package_type NOT NULL DEFAULT 'avulsa',
  status public.patient_status NOT NULL DEFAULT 'ativo',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all for authenticated users" ON public.patients
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Follow-up steps table
CREATE TABLE public.follow_up_steps (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  step_name TEXT NOT NULL,
  step_order INT NOT NULL,
  due_date DATE NOT NULL,
  status public.step_status NOT NULL DEFAULT 'pendente',
  sent_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.follow_up_steps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all for authenticated users" ON public.follow_up_steps
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Message templates table
CREATE TABLE public.message_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  step_name TEXT NOT NULL UNIQUE,
  template_text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.message_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all for authenticated users" ON public.message_templates
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_patients_updated_at
  BEFORE UPDATE ON public.patients
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_message_templates_updated_at
  BEFORE UPDATE ON public.message_templates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed default message templates
INSERT INTO public.message_templates (step_name, template_text) VALUES
  ('pos_consulta', 'Olá {nome}! Foi um prazer te atender hoje. Qualquer dúvida sobre o plano alimentar, estou à disposição! 🥗'),
  ('7_dias', 'Oi {nome}! Já faz 1 semana desde a nossa consulta. Como está sendo a adaptação ao plano alimentar? 💪'),
  ('15_dias', 'Olá {nome}! Passaram 15 dias desde a consulta. Como você está se sentindo? Alguma dificuldade? 😊'),
  ('30_dias', '{nome}, já faz 1 mês! Como estão os resultados? Preparei um ebook especial para você continuar evoluindo! 📚'),
  ('45_dias', 'Oi {nome}! Estamos na reta final do acompanhamento. Como está indo? Precisa de algum ajuste? 🎯'),
  ('60_dias', '{nome}, completamos 60 dias de acompanhamento! Vamos avaliar seus resultados e planejar os próximos passos? 🚀'),
  ('encerramento', '{nome}, seu ciclo de acompanhamento foi finalizado. Foi ótimo te acompanhar! Se quiser continuar, estou à disposição para agendar uma nova consulta. ❤️'),
  ('reagendamento', 'Oi {nome}! Que tal agendarmos sua próxima consulta? Sua próxima data disponível é {data_consulta}. Me confirma! 📅');

-- Index for faster queries
CREATE INDEX idx_follow_up_steps_due_date ON public.follow_up_steps(due_date);
CREATE INDEX idx_follow_up_steps_status ON public.follow_up_steps(status);
CREATE INDEX idx_patients_status ON public.patients(status);
CREATE INDEX idx_patients_birth_date ON public.patients(birth_date);
