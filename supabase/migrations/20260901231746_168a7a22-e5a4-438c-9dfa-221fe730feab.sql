ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS free_access_until timestamptz;

CREATE POLICY "Admins can update all profiles"
ON public.profiles
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE OR REPLACE FUNCTION public.has_platform_access(user_uuid uuid, check_env text DEFAULT 'live'::text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  select public.has_active_subscription(user_uuid, check_env)
    or exists (
      select 1 from public.profiles
      where id = user_uuid and free_access_until is not null and free_access_until > now()
    );
$$;