CREATE TABLE public.event_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.event_settings TO service_role;
ALTER TABLE public.event_settings ENABLE ROW LEVEL SECURITY;

INSERT INTO public.event_settings (id, data) VALUES (true, '{"hostPhone":"0932809758","supportName":"Tuyết Nhi","supportPhone":"0931798125","support2Name":"DVAn","support2Phone":"0355794912"}'::jsonb);