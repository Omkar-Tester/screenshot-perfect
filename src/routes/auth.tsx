import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { House } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Sign in | Keyhouse" }] }),
  component: AuthPage,
});

const signUpSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  phone: z.string().trim().regex(/^[+0-9 ()-]{7,20}$/, "Enter a valid phone number"),
  email: z.string().trim().email("Enter a valid email").max(255),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setBusy(true);
    try {
      if (mode === "signup") {
        const parsed = signUpSchema.safeParse(form);
        if (!parsed.success) return void toast.error(parsed.error.issues[0]?.message);
        const { error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: parsed.data.fullName, phone: parsed.data.phone },
          },
        });
        if (error) return void toast.error(error.message);
        setSent(true);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: form["email"] ?? "", password: form["password"] ?? "" });
        if (error) return void toast.error("Email or password is incorrect");
        await navigate({ to: "/dashboard", replace: true });
      }
    } finally {
      setBusy(false);
    }
  }

  async function social(provider: "google" | "lovable") {
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.error) return void toast.error("Sign-in could not be completed");
    if (result.redirected) return;
    await navigate({ to: "/dashboard", replace: true });
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <span className="keyhouse-brand-mark"><House className="size-5" aria-hidden="true" /></span>
          <div>
            <p className="font-display text-xl font-bold">Keyhouse</p>
            <p className="text-sm text-muted-foreground">Rental management</p>
          </div>
        </div>
        {sent ? (
          <div className="space-y-3">
            <h1 className="font-display text-2xl font-bold">Check your email</h1>
            <p className="text-sm text-muted-foreground">We sent a confirmation link. Open it to finish creating your account, then sign in.</p>
            <Button variant="outline" className="w-full" onClick={() => { setSent(false); setMode("signin"); }}>Back to sign in</Button>
          </div>
        ) : (
          <>
            <h1 className="font-display text-2xl font-bold">{mode === "signin" ? "Sign in" : "Create your account"}</h1>
            <form className="mt-5 space-y-4" onSubmit={submit}>
              {mode === "signup" ? (
                <>
                  <div className="space-y-1.5"><Label htmlFor="fullName">Full name</Label><Input id="fullName" name="fullName" autoComplete="name" required /></div>
                  <div className="space-y-1.5"><Label htmlFor="phone">Phone number</Label><Input id="phone" name="phone" type="tel" autoComplete="tel" required /></div>
                </>
              ) : null}
              <div className="space-y-1.5"><Label htmlFor="email">Email</Label><div className="auth-input-container"><Input id="email" name="email" type="email" autoComplete="email" required /></div></div>
              <div className="space-y-1.5"><Label htmlFor="password">Password</Label><div className="auth-input-container"><Input id="password" name="password" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} required /></div></div>
              <Button type="submit" className="w-full" disabled={busy}>{mode === "signin" ? "Sign in" : "Create account"}</Button>
            </form>
            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
            <div className="grid gap-2">
              <Button type="button" variant="outline" onClick={() => social("google")}>Continue with Google</Button>
              <Button type="button" variant="outline" onClick={() => social("lovable")}>Continue with Lovable</Button>
            </div>
            <p className="mt-5 text-center text-sm text-muted-foreground">
              {mode === "signin" ? "New here?" : "Already have an account?"}{" "}
              <button type="button" className="font-semibold text-primary underline-offset-4 hover:underline" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>
                {mode === "signin" ? "Create an account" : "Sign in"}
              </button>
            </p>
          </>
        )}
      </div>
    </main>
  );
}
