CREATE OR REPLACE FUNCTION public.validate_invoice_payment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  invoice_tenant uuid;
  rent_total numeric(12,2);
  electricity_total numeric(14,2);
  rent_paid numeric(14,2);
  electricity_paid numeric(14,2);
BEGIN
  SELECT i.tenant_id, i.rent_amount, i.electricity_amount
  INTO invoice_tenant, rent_total, electricity_total
  FROM public.invoices i
  WHERE i.id = NEW.invoice_id AND i.property_id = NEW.property_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'The invoice could not be found';
  END IF;
  IF NEW.tenant_id <> invoice_tenant THEN
    RAISE EXCEPTION 'The payment tenant must match the invoice tenant';
  END IF;
  SELECT COALESCE(SUM(p.rent_component), 0), COALESCE(SUM(p.electricity_component), 0)
  INTO rent_paid, electricity_paid
  FROM public.payments p
  WHERE p.invoice_id = NEW.invoice_id;
  IF NEW.rent_component > GREATEST(rent_total - rent_paid, 0)
     OR NEW.electricity_component > GREATEST(electricity_total - electricity_paid, 0) THEN
    RAISE EXCEPTION 'Payment exceeds the remaining invoice balance';
  END IF;
  IF NEW.recorded_by IS NULL THEN
    NEW.recorded_by := (SELECT auth.uid());
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER payments_validate_invoice_balance_before_insert
BEFORE INSERT ON public.payments
FOR EACH ROW EXECUTE FUNCTION public.validate_invoice_payment();