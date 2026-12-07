import { createFileRoute } from "@tanstack/react-router";
import { BillingPage } from "@/components/billing-page";

export const Route = createFileRoute("/_authenticated/billing")({
  head: () => ({ meta: [{ title: "Billing | Keyhouse" }] }),
  component: BillingPage,
});
