import { useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  BarChart3,
  Building2,
  FileText,
  Gauge,
  House,
  LogOut,
  Menu,
  ReceiptText,
  Users,
  X,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { RentalUserProvider, type RentalUser } from "@/lib/app-context";
import { supabase } from "@/integrations/supabase/client";

const mainNav = [
  { to: "/dashboard", label: "Overview", icon: House },
  { to: "/properties", label: "Properties", icon: Building2 },
  { to: "/tenants", label: "Tenants", icon: Users },
  { to: "/billing", label: "Billing & meters", icon: Gauge },
  { to: "/agreements", label: "Agreements", icon: FileText },
  { to: "/maintenance", label: "Maintenance", icon: Activity },
  { to: "/reports", label: "Reports", icon: BarChart3 },
  { to: "/team", label: "People & access", icon: Users, adminOnly: true },
] as const;

const tenantNav = [
  { to: "/dashboard", label: "My overview", icon: House },
  { to: "/billing", label: "My bills", icon: ReceiptText },
  { to: "/agreements", label: "My agreement", icon: FileText },
  { to: "/maintenance", label: "Maintenance", icon: Activity },
] as const;

const titles: Record<string, string> = {
  "/dashboard": "Overview",
  "/properties": "Properties & rooms",
  "/tenants": "Tenants",
  "/billing": "Billing & meters",
  "/agreements": "Rental agreements",
  "/maintenance": "Maintenance",
  "/reports": "Reports",
  "/team": "People & access",
};

function roleTitle(role: RentalUser["role"]) {
  if (role === "admin") return "Administrator";
  if (role === "property_manager") return "Property manager";
  return "Tenant";
}

export function AppShell({ user, children }: { user: RentalUser; children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const nav = user.role === "tenant" ? tenantNav : mainNav.filter((item) => !("adminOnly" in item) || user.role === "admin");
  const heading = titles[pathname] ?? "Rental workspace";

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/", replace: true });
  }

  const navigation = (
    <nav aria-label="Main navigation" className="grid gap-1">
      {nav.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.to;
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={() => setMobileMenuOpen(false)}
            className="keyhouse-nav-link flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium"
            data-active={active}
            aria-current={active ? "page" : undefined}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <RentalUserProvider user={user}>
      <div className="keyhouse-shell md:flex">
        <aside className="keyhouse-sidebar no-print fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border md:flex">
          <div className="flex h-20 items-center gap-3 px-6">
            <span className="keyhouse-brand-mark"><House className="size-5" aria-hidden="true" /></span>
            <div>
              <p className="font-display text-lg font-bold leading-tight">Keyhouse</p>
              <p className="mt-0.5 text-[11px] text-sidebar-foreground/65">Rental management</p>
            </div>
          </div>
          <div className="px-4 pt-5">
            <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-foreground/55">Workspace</p>
            {navigation}
          </div>
          <div className="mt-auto border-t border-sidebar-border p-4">
            <div className="mb-3 flex items-center gap-3 px-2">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sidebar-accent text-sm font-semibold text-sidebar-accent-foreground">
                {(user.fullName || user.email).slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{user.fullName || user.email}</p>
                <p className="truncate text-xs text-sidebar-foreground/60">{roleTitle(user.role)}</p>
              </div>
            </div>
            <Button type="button" variant="ghost" className="w-full justify-start text-sidebar-foreground hover:text-sidebar-accent-foreground" onClick={signOut}>
              <LogOut aria-hidden="true" /> Sign out
            </Button>
          </div>
        </aside>

        <div className="keyhouse-main min-h-screen w-full md:ml-64">
          <header className="no-print sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
            <div className="flex min-h-16 items-center justify-between gap-4 px-4 sm:px-7 lg:px-10">
              <div className="flex items-center gap-3">
                <Button type="button" variant="ghost" size="icon" className="md:hidden" aria-label="Open navigation" onClick={() => setMobileMenuOpen((open) => !open)}>
                  {mobileMenuOpen ? <X /> : <Menu />}
                </Button>
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">Keyhouse / Workspace</p>
                  <h1 className="font-display text-base font-bold text-foreground">{heading}</h1>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="hidden rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground sm:inline-flex">{roleTitle(user.role)}</span>
                <span className="grid size-9 place-items-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground" title={user.email}>
                  {(user.fullName || user.email).slice(0, 1).toUpperCase()}
                </span>
              </div>
            </div>
            {mobileMenuOpen ? <div className="border-t border-border p-3 md:hidden">{navigation}</div> : null}
          </header>
          <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-7 sm:py-8 lg:px-10 lg:py-10">{children}</main>
        </div>
      </div>
    </RentalUserProvider>
  );
}