-- LGPD: o administrador da plataforma deixa de ler o conteúdo clínico dos pacientes de outros nutricionistas.
-- Continua vendo pacientes, pacotes e etapas do acompanhamento (necessário para o modo master),
-- mas não prontuário, avaliações, cálculos, planos, exames, questionários, gestações, metas, receitas e modelos.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'consultations', 'anthropometric_assessments', 'energy_calculations', 'meal_plans',
    'clinical_documents', 'patient_goals', 'lab_results',
    'questionnaire_responses', 'pregnancies',
    'recipes', 'meal_templates'
  ] LOOP
    IF to_regclass('public.' || t) IS NOT NULL THEN
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'Admins can select all ' || t, t);
    END IF;
  END LOOP;
END $$;

-- Subtabelas criadas com o mesmo padrão de nome, se existirem
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT policyname, tablename FROM pg_policies
    WHERE schemaname = 'public' AND policyname LIKE 'Admins can select all %'
      AND tablename IN ('goal_checkins', 'pregnancy_weeks', 'food_diary_entries', 'diary_messages', 'custom_foods', 'food_measures', 'document_templates', 'questionnaire_templates', 'patient_portals')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, r.tablename);
  END LOOP;
END $$;
