import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { emailIsOwner } from "./owner";

function checkOwner(email: unknown) {
  if (!emailIsOwner(email)) throw new Error("Only the owner can do this");
}

export const saveTag = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { callsign: string; color: string; label?: string }) => {
    const callsign = String(d.callsign ?? "").trim().toUpperCase().slice(0, 24);
    const color = String(d.color ?? "");
    if (!callsign) throw new Error("Callsign required");
    if (!/^#[0-9a-fA-F]{6}$/.test(color)) throw new Error("Pick a valid color");
    return { callsign, color, label: String(d.label ?? "").trim().slice(0, 30) || null };
  })
  .handler(async ({ data, context }) => {
    checkOwner(context.claims.email);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("callsign_tags").upsert(data);
    if (error) throw new Error("Could not save tag");
    return { ok: true };
  });

export const deleteTag = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { callsign: string }) => ({ callsign: String(d.callsign ?? "") }))
  .handler(async ({ data, context }) => {
    checkOwner(context.claims.email);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("callsign_tags").delete().eq("callsign", data.callsign);
    return { ok: true };
  });
