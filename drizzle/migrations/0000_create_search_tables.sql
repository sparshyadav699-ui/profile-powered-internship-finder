CREATE TABLE public.searches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id text NOT NULL,
  mode text NOT NULL,
  profile jsonb NOT NULL,
  targets text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'running',
  result_count integer NOT NULL DEFAULT 0,
  failed_sources jsonb NOT NULL DEFAULT '[]',
  queries jsonb NOT NULL DEFAULT '[]',
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX searches_client_created_idx ON public.searches (client_id, created_at DESC);
ALTER TABLE public.searches ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.internships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  search_id uuid NOT NULL REFERENCES public.searches(id) ON DELETE CASCADE,
  company text NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT 'Not stated',
  work_mode text NOT NULL DEFAULT 'Not stated',
  duration text NOT NULL DEFAULT 'Not stated',
  stipend text NOT NULL DEFAULT 'Not stated',
  eligibility text NOT NULL DEFAULT 'Not stated',
  degree_requirement text NOT NULL DEFAULT 'Not stated',
  graduation_requirement text NOT NULL DEFAULT 'Not stated',
  required_skills text[] NOT NULL DEFAULT '{}',
  deadline text NOT NULL DEFAULT 'Not stated',
  apply_url text NOT NULL,
  source_urls text[] NOT NULL DEFAULT '{}',
  source_domain text NOT NULL,
  source_type text NOT NULL,
  retrieved_at timestamptz NOT NULL DEFAULT now(),
  match_score integer NOT NULL,
  match_explanation text NOT NULL DEFAULT '',
  matched_skills text[] NOT NULL DEFAULT '{}',
  missing_skills text[] NOT NULL DEFAULT '{}',
  application_status text NOT NULL DEFAULT 'UNVERIFIED',
  confidence integer NOT NULL DEFAULT 0,
  is_target boolean NOT NULL DEFAULT false
);
CREATE INDEX internships_search_score_idx ON public.internships (search_id, match_score DESC);
ALTER TABLE public.internships ENABLE ROW LEVEL SECURITY;
-- No policies: rows are read and written only by the app's server code, scoped to each anonymous browser id.