import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    let version = 0;
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      version++;
      if (active) { setUser(s?.user ?? null); setReady(true); }
    });
    const initialVersion = version;
    supabase.auth.getUser().then(({ data }) => {
      if (active && version === initialVersion) { setUser(data.user ?? null); setReady(true); }
    }).catch(() => { if (active) setReady(true); });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);
  return { user, ready };
}
