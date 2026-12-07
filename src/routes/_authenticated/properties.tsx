import { createFileRoute } from "@tanstack/react-router";
import { PropertiesPage } from "@/components/properties-page";

export const Route = createFileRoute("/_authenticated/properties")({
  head: () => ({ meta: [{ title: "Properties | Keyhouse" }] }),
  component: PropertiesPage,
});
