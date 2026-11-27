DROP POLICY IF EXISTS "Anyone can read the latest crowd reading" ON public.crowd_readings;
REVOKE SELECT ON public.crowd_readings FROM anon, authenticated;