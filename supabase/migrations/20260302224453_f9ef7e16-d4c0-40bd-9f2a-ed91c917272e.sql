
-- Create packages table
CREATE TABLE public.packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  num_consultations integer NOT NULL DEFAULT 1,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.packages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access" ON public.packages FOR ALL USING (true) WITH CHECK (true);

-- Seed default packages
INSERT INTO public.packages (name, num_consultations, description) VALUES
  ('1 Consulta', 1, 'Consulta avulsa'),
  ('2 Consultas', 2, 'Pacote com 2 consultas'),
  ('3 Consultas', 3, 'Pacote com 3 consultas'),
  ('Consultoria On-line', 1, 'Consultoria realizada online');

-- Add package_id to patients (nullable for existing patients)
ALTER TABLE public.patients ADD COLUMN package_id uuid REFERENCES public.packages(id);
