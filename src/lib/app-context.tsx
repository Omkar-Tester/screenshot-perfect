import { createContext, useContext, type ReactNode } from "react";

import type { Enums } from "@/integrations/supabase/types";

export interface RentalUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: Enums<"app_role">;
}

const RentalUserContext = createContext<RentalUser | null>(null);

export function RentalUserProvider({ user, children }: { user: RentalUser; children: ReactNode }) {
  return <RentalUserContext.Provider value={user}>{children}</RentalUserContext.Provider>;
}

export function useRentalUser(): RentalUser {
  const user = useContext(RentalUserContext);
  if (!user) throw new Error("Rental account context is unavailable");
  return user;
}