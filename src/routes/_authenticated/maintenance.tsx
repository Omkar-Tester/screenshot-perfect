import { createFileRoute } from "@tanstack/react-router";
import { MaintenancePage } from "@/components/maintenance-page";

export const Route = createFileRoute("/_authenticated/maintenance")({
  head: () => ({ meta: [{ title: "Maintenance | Keyhouse" }] }),
  component: MaintenancePage,
});
