import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/lib/use-auth";
import { Button } from "@/components/ui/button";
import { signInError } from "@/lib/auth-errors";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>) => ({ next: typeof s["next"] === "string" && s["next"].startsWith("/") && !s["next"].startsWith("//") ? s["next"] : "/addon" }),
  head: () => ({
    meta: [
      { title: "Sign in — SkyRadar" },
      { name: "description", content: "Sign in to SkyRadar to put your GeoFS flights on the live radar." },
      { property: "og:title", content: "Sign in — SkyRadar" },
      { property: "og:description", content: "Sign in to appear live on the SkyRadar map." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { next } = Route.useSearch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [mode, setMode] = useState<"in" | "up" | "reset">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (user) navigate({ to: next as "/addon" }); }, [user, next, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      const cleanEmail = email.trim();
      if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo: `${window.location.origin}/reset-password` });
        setMsg(error ? signInError(error.code) : "If this email has an account, a secure password link is on its way. Check your inbox and spam folder.");
        return;
      }
      const res = mode === "in"
        ? await supabase.auth.signInWithPassword({ email: cleanEmail, password })
        : await supabase.auth.signUp({ email: cleanEmail, password, options: { emailRedirectTo: window.location.origin } });
      if (res.error) return setMsg(signInError(res.error.code));
      if (mode === "up" && !res.data.session) setMsg("Check your email to confirm your account.");
    } catch { setMsg(signInError()); }
    finally { setBusy(false); }
  };

  const google = async () => {
    sessionStorage.setItem("skyradar_next", next);
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/auth" });
    if (r.error) setMsg("Google sign-in failed. Please try again.");
  };

  const input = "w-full rounded-md border border-input bg-muted px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring";
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6">
        <Link to="/" className="font-mono text-sm font-bold tracking-widest text-primary">SKYRADAR</Link>
        <h1 className="mt-3 text-2xl font-bold">{mode === "in" ? "Sign in" : mode === "reset" ? "Set / reset password" : "Create account"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">You need an account to appear on the live radar.</p>
        <Button onClick={google} type="button" variant="outline" className="mt-5 w-full">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.480-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.070 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.350.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
          Continue with Google
        </Button>
        <div className="my-4 text-center text-xs text-muted-foreground">or</div>
        <form onSubmit={submit} className="space-y-3">
          <input type="email" aria-label="Email" autoComplete="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          {mode !== "reset" && <input type="password" aria-label="Password" autoComplete={mode === "in" ? "current-password" : "new-password"} required minLength={mode === "up" ? 6 : undefined} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />}
          <Button disabled={busy} className="w-full">{busy ? "Please wait…" : mode === "in" ? "Sign in" : mode === "reset" ? "Send password link" : "Sign up"}</Button>
        </form>
        {msg && <p role="status" className="mt-3 text-sm text-gold">{msg}</p>}
        {mode === "in" && <Button variant="link" className="mt-2 px-0" onClick={() => { setMode("reset"); setMsg(null); }}>Set / reset password</Button>}
        <Button variant="link" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }} className="mt-4 px-0">
          {mode === "in" ? "No account? Sign up" : "Have an account? Sign in"}
        </Button>
      </div>
    </div>
  );
}
