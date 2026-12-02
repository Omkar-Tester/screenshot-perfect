import { queryOptions, type QueryClient } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

async function readRows<T>(request: PromiseLike<{ data: T | null; error: { message: string } | null }>) {
  const { data, error } = await request;
  if (error) throw new Error(error.message);
  return data ?? [];
}

export const rentalKeys = {
  root: ["rental"] as const,
  properties: ["rental", "properties"] as const,
  propertyManagers: ["rental", "property-managers"] as const,
  rooms: ["rental", "rooms"] as const,
  tenants: ["rental", "tenants"] as const,
  agreements: ["rental", "agreements"] as const,
  readings: ["rental", "readings"] as const,
  invoices: ["rental", "invoices"] as const,
  payments: ["rental", "payments"] as const,
  maintenance: ["rental", "maintenance"] as const,
  expenses: ["rental", "expenses"] as const,
  profiles: ["rental", "profiles"] as const,
  roles: ["rental", "roles"] as const,
};

const queryDefaults = { staleTime: 30_000 };

export const propertiesQuery = queryOptions({
  ...queryDefaults,
  queryKey: rentalKeys.properties,
  queryFn: () => readRows(supabase.from("properties").select("*").order("created_at", { ascending: false }).limit(200)),
});

export const propertyManagersQuery = queryOptions({
  ...queryDefaults,
  queryKey: rentalKeys.propertyManagers,
  queryFn: () => readRows(supabase.from("property_managers").select("*").order("created_at", { ascending: false }).limit(500)),
});

export const roomsQuery = queryOptions({
  ...queryDefaults,
  queryKey: rentalKeys.rooms,
  queryFn: () => readRows(supabase.from("rooms").select("*").order("room_number").limit(500)),
});

export const tenantsQuery = queryOptions({
  ...queryDefaults,
  queryKey: rentalKeys.tenants,
  queryFn: () => readRows(supabase.from("tenants").select("*").order("created_at", { ascending: false }).limit(500)),
});

export const agreementsQuery = queryOptions({
  ...queryDefaults,
  queryKey: rentalKeys.agreements,
  queryFn: () => readRows(supabase.from("rental_agreements").select("*").order("end_date").limit(500)),
});

export const readingsQuery = queryOptions({
  ...queryDefaults,
  queryKey: rentalKeys.readings,
  queryFn: () => readRows(supabase.from("meter_readings").select("*").order("billing_month", { ascending: false }).limit(500)),
});

export const invoicesQuery = queryOptions({
  ...queryDefaults,
  queryKey: rentalKeys.invoices,
  queryFn: () => readRows(supabase.from("invoices").select("*").order("billing_month", { ascending: false }).limit(500)),
});

export const paymentsQuery = queryOptions({
  ...queryDefaults,
  queryKey: rentalKeys.payments,
  queryFn: () => readRows(supabase.from("payments").select("*").order("paid_at", { ascending: false }).limit(500)),
});

export const maintenanceQuery = queryOptions({
  ...queryDefaults,
  queryKey: rentalKeys.maintenance,
  queryFn: () => readRows(supabase.from("maintenance_requests").select("*").order("requested_on", { ascending: false }).limit(500)),
});

export const expensesQuery = queryOptions({
  ...queryDefaults,
  queryKey: rentalKeys.expenses,
  queryFn: () => readRows(supabase.from("expenses").select("*").order("incurred_on", { ascending: false }).limit(500)),
});

export const profilesQuery = queryOptions({
  ...queryDefaults,
  queryKey: rentalKeys.profiles,
  queryFn: () => readRows(supabase.from("profiles").select("id,email,full_name,phone").order("created_at", { ascending: false }).limit(500)),
});

export const userRolesQuery = queryOptions({
  ...queryDefaults,
  queryKey: rentalKeys.roles,
  queryFn: () => readRows(supabase.from("user_roles").select("*").order("created_at").limit(500)),
});

export async function invalidateRentalData(queryClient: QueryClient): Promise<void> {
  await queryClient.invalidateQueries({ queryKey: rentalKeys.root });
}