CREATE TABLE public.recommendations (
  id text PRIMARY KEY CHECK (id ~ '^[a-zA-Z0-9_-]{1,100}$'),
  event text NOT NULL CHECK (char_length(event) <= 80),
  session text NOT NULL CHECK (session ~ '^[a-zA-Z0-9_-]{1,100}$'),
  visit text NOT NULL CHECK (visit ~ '^[a-zA-Z0-9_-]{1,100}$'),
  rating integer CHECK (rating BETWEEN 1 AND 5),
  recommend boolean NOT NULL,
  tags text[] NOT NULL DEFAULT '{}',
  at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event, visit)
);

GRANT ALL ON public.recommendations TO service_role;

ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY;