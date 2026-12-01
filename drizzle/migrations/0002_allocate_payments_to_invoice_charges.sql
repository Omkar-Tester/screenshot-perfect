ALTER TABLE public.payments
  ADD COLUMN rent_component numeric(14,2) NOT NULL DEFAULT 0 CHECK (rent_component >= 0),
  ADD COLUMN electricity_component numeric(14,2) NOT NULL DEFAULT 0 CHECK (electricity_component >= 0);
UPDATE public.payments SET rent_component = amount WHERE rent_component = 0 AND electricity_component = 0;
ALTER TABLE public.payments
  ADD CONSTRAINT payments_components_match_amount
  CHECK (amount = rent_component + electricity_component);