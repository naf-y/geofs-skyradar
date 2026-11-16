import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { emailIsOwner } from "./owner";

/** Returns the signed-in pilot's personal radar token (creates one on first use). */
export const getPilotAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const isOwner = emailIsOwner(context.claims.email);
    const { data } = await context.supabase.from("pilot_tokens").select("token").eq("user_id", context.userId).maybeSingle();
    if (data) return { token: data.token, isOwner };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const bytes = crypto.getRandomValues(new Uint8Array(24));
    const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    const { error } = await supabaseAdmin.from("pilot_tokens").insert({ user_id: context.userId, token });
    if (error) throw new Error("Could not create your radar access");
    return { token, isOwner };
  });
