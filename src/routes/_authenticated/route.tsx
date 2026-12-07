import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { AppShell } from "@/components/app-shell";
import { supabase } from "@/integrations/supabase/client";
import type { RentalUser } from "@/lib/app-context";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async (): Promise<{ user: RentalUser }> => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const [{ data: profile }, { data: roles }] = await Promise.all([
      supabase.from("profiles").select("full_name,phone,email").eq("id", data.user.id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", data.user.id),
    ]);
    const list = (roles ?? []).map((r) => r.role);
    const role = list.includes("admin") ? "admin" : list.includes("property_manager") ? "property_manager" : "tenant";
    return {
      user: {
        id: data.user.id,
        email: profile?.email ?? data.user.email ?? "",
        fullName: profile?.full_name ?? "",
        phone: profile?.phone ?? null,
        role,
      },
    };
  },
  component: Layout,
});

function Layout() {
  const { user } = Route.useRouteContext();
  return (
    <AppShell user={user}>
      <Outlet />
    </AppShell>
  );
}
