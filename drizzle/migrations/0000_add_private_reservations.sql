CREATE TABLE public.reservation_forms (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
 public_token uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
 display_name text NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 2 AND 100),
 invitation text NOT NULL DEFAULT 'Deixe seu contato para conversarmos sobre sua primeira consulta.' CHECK (char_length(invitation) BETWEEN 1 AND 500),
 is_active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(id,user_id)
);
REVOKE ALL ON public.reservation_forms FROM anon;
GRANT SELECT, INSERT, UPDATE ON public.reservation_forms TO authenticated;
GRANT ALL ON public.reservation_forms TO service_role;
ALTER TABLE public.reservation_forms ENABLE ROW LEVEL SECURITY;
CREATE POLICY reservation_forms_select ON public.reservation_forms FOR SELECT TO authenticated USING (user_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY reservation_forms_insert ON public.reservation_forms FOR INSERT TO authenticated WITH CHECK (user_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY reservation_forms_update ON public.reservation_forms FOR UPDATE TO authenticated USING (user_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin'))) WITH CHECK (user_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE TRIGGER reservation_forms_updated BEFORE UPDATE ON public.reservation_forms FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TABLE public.reservation_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 reservation_form_id uuid NOT NULL, submission_id uuid NOT NULL,
 name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 100),
 phone text NOT NULL CHECK (phone ~ '^[1-9][0-9]{9,14}$'),
 objective text CHECK (char_length(objective)<=500),
 attendance_preference text NOT NULL DEFAULT 'sem_preferencia' CHECK (attendance_preference IN ('online','presencial','sem_preferencia')),
 city text CHECK (char_length(city)<=100),
 contact_availability text NOT NULL DEFAULT 'sem_preferencia' CHECK (contact_availability IN ('manha','tarde','noite','sem_preferencia')),
 consent boolean NOT NULL CHECK (consent=true), consent_version text NOT NULL DEFAULT 'v1' CHECK(consent_version='v1'), consent_at timestamptz NOT NULL DEFAULT now(),
 status text NOT NULL DEFAULT 'novo' CHECK (status IN ('novo','em_contato','consulta_combinada','sem_interesse')),
 notes text NOT NULL DEFAULT '' CHECK (char_length(notes)<=1000), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY (reservation_form_id,user_id) REFERENCES public.reservation_forms(id,user_id) ON DELETE CASCADE,
 UNIQUE(reservation_form_id,submission_id), CHECK(attendance_preference<>'presencial' OR char_length(btrim(city)) BETWEEN 2 AND 100)
);
REVOKE ALL ON public.reservation_requests FROM anon, authenticated;
GRANT SELECT, DELETE ON public.reservation_requests TO authenticated;
GRANT UPDATE(status,notes) ON public.reservation_requests TO authenticated;
GRANT ALL ON public.reservation_requests TO service_role;
ALTER TABLE public.reservation_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY reservation_requests_select ON public.reservation_requests FOR SELECT TO authenticated USING(user_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY reservation_requests_update ON public.reservation_requests FOR UPDATE TO authenticated USING(user_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin'))) WITH CHECK(user_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY reservation_requests_delete ON public.reservation_requests FOR DELETE TO authenticated USING(user_id=(select auth.uid()) OR (select public.has_role((select auth.uid()),'admin')));
CREATE INDEX reservation_requests_owner_created_idx ON public.reservation_requests(user_id,created_at DESC,id DESC);
CREATE INDEX reservation_requests_form_idx ON public.reservation_requests(reservation_form_id);
CREATE TRIGGER reservation_requests_updated BEFORE UPDATE ON public.reservation_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE FUNCTION public.submit_reservation(p_token uuid,p_submission_id uuid,p_payload jsonb) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
DECLARE f public.reservation_forms;
BEGIN
 SELECT * INTO f FROM public.reservation_forms WHERE public_token=p_token AND is_active FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Formulário indisponível'; END IF;
 INSERT INTO public.reservation_requests(user_id,reservation_form_id,submission_id,name,phone,objective,attendance_preference,city,contact_availability,consent)
 VALUES(f.user_id,f.id,p_submission_id,p_payload->>'name',p_payload->>'phone',nullif(p_payload->>'objective',''),p_payload->>'attendance_preference',nullif(p_payload->>'city',''),p_payload->>'contact_availability',(p_payload->>'consent')::boolean)
 ON CONFLICT(reservation_form_id,submission_id) DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.submit_reservation(uuid,uuid,jsonb) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.submit_reservation(uuid,uuid,jsonb) TO service_role;