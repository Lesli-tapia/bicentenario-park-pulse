CREATE TABLE public.crowd_readings (
  event_id text PRIMARY KEY,
  count integer NOT NULL CHECK (count >= 0 AND count <= 100000),
  observed_at timestamptz NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.crowd_readings TO anon, authenticated;
GRANT ALL ON public.crowd_readings TO service_role;

ALTER TABLE public.crowd_readings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read the latest crowd reading"
  ON public.crowd_readings FOR SELECT TO anon, authenticated USING (true);

-- Saves a reading unless a newer one is already stored. Returns true when saved.
CREATE FUNCTION public.record_crowd_reading(_event_id text, _count integer, _observed_at timestamptz)
RETURNS boolean
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE saved integer;
BEGIN
  INSERT INTO public.crowd_readings AS r (event_id, count, observed_at, received_at)
  VALUES (_event_id, _count, _observed_at, now())
  ON CONFLICT (event_id) DO UPDATE
    SET count = EXCLUDED.count, observed_at = EXCLUDED.observed_at, received_at = EXCLUDED.received_at
    WHERE EXCLUDED.observed_at >= r.observed_at;
  GET DIAGNOSTICS saved = ROW_COUNT;
  RETURN saved > 0;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.record_crowd_reading(text, integer, timestamptz) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_crowd_reading(text, integer, timestamptz) TO service_role;