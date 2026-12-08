CREATE POLICY "managers can insert invoices"
ON public.invoices
FOR INSERT
TO authenticated
WITH CHECK (public.can_manage_property(property_id));