import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({ meta: [{ title: "Keyhouse | Rental Management" }] }),
  beforeLoad: async () => {
    const { data } = await (await import("@/integrations/supabase/client")).supabase.auth.getUser();
    throw redirect({ to: data.user ? "/dashboard" : "/auth" });
  },
});
