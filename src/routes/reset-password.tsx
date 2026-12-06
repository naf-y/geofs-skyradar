import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Set your password — SkyRadar" },
    { name: "description", content: "Securely set a password for your SkyRadar pilot account." },
    { property: "og:title", content: "Set your password — SkyRadar" },
    { property: "og:description", content: "Secure password recovery for SkyRadar pilots." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }), component: ResetPassword,
});

function ResetPassword() {
  const [recovery, setRecovery] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const fromLink = new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery";
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === "PASSWORD_RECOVERY" || fromLink)) setRecovery(true);
    });
    if (fromLink) supabase.auth.getUser().then(({ data }) => { if (data.user) setRecovery(true); });
    return () => data.subscription.unsubscribe();
  }, []);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recovery) return;
    if (password !== confirm) { setMessage("Passwords do not match."); return; }
    setBusy(true); setMessage("");
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) setMessage("Could not set this password. Try a stronger password or request a fresh link.");
      else { setDone(true); setMessage("Password saved. You can now sign in with email and password."); }
    } catch { setMessage("Could not save your password. Please try again."); }
    finally { setBusy(false); }
  };
  return <main className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground"><div className="w-full max-w-sm space-y-4">
    <h1 className="text-2xl font-bold">Set your password</h1>
    {!recovery && <p className="text-sm text-muted-foreground">Open the secure password link from your email. If it has expired, request a new one.</p>}
    {recovery && !done && <form onSubmit={submit} className="space-y-3">
      <label className="block text-sm">New password<input aria-label="New password" autoComplete="new-password" type="password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-md border border-input bg-muted px-3 py-2" /></label>
      <label className="block text-sm">Confirm password<input aria-label="Confirm password" autoComplete="new-password" type="password" minLength={6} required value={confirm} onChange={(e) => setConfirm(e.target.value)} className="mt-1 w-full rounded-md border border-input bg-muted px-3 py-2" /></label>
      <Button disabled={busy} className="w-full">{busy ? "Saving…" : "Save password"}</Button>
    </form>}
    {message && <p role="status" className="text-sm text-primary">{message}</p>}
    <Link to="/auth" search={{ next: "/addon" }} className="block text-sm text-primary">Back to sign in</Link>
    {done && <Link to="/addon" className="block text-sm text-primary">Your account</Link>}
  </div></main>;
}