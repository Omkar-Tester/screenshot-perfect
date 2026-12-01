CREATE INDEX expenses_recorded_by_idx ON public.expenses (recorded_by);
CREATE INDEX invoices_created_by_idx ON public.invoices (created_by);
CREATE INDEX invoices_room_property_idx ON public.invoices (room_id, property_id);
CREATE INDEX invoices_tenant_property_idx ON public.invoices (tenant_id, property_id);
CREATE INDEX maintenance_requests_room_property_idx ON public.maintenance_requests (room_id, property_id);