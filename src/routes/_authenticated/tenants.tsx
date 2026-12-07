import { createFileRoute } from "@tanstack/react-router";
import { TenantsPage } from "@/components/tenants-page";

export const Route = createFileRoute("/_authenticated/tenants")({
  head: () => ({ meta: [{ title: "Tenants | Keyhouse" }] }),
  component: TenantsPage,
});
