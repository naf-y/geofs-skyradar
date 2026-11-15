import { createServerFn } from "@tanstack/react-start";

function checkOwner(key: string) {
  const ownerKey = process.env.OWNER_KEY;
  if (!ownerKey || key !== ownerKey) throw new Error("Wrong owner key");
}

export const verifyOwner = createServerFn({ method: "POST" })
  .inputValidator((d: { key: string }) => ({ key: String(d.key ?? "") }))
  .handler(async ({ data }) => {
    checkOwner(data.key);
    return { ok: true };
  });

export const saveTag = createServerFn({ method: "POST" })
  .inputValidator((d: { key: string; callsign: string; color: string; label?: string }) => {
    const callsign = String(d.callsign ?? "").trim().toUpperCase().slice(0, 24);
    const color = String(d.color ?? "");
    if (!callsign) throw new Error("Callsign required");
    if (!/^#[0-9a-fA-F]{6}$/.test(color)) throw new Error("Pick a valid color");
    return { key: String(d.key ?? ""), callsign, color, label: String(d.label ?? "").trim().slice(0, 30) || null };
  })
  .handler(async ({ data }) => {
    checkOwner(data.key);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("callsign_tags")
      .upsert({ callsign: data.callsign, color: data.color, label: data.label });
    if (error) throw new Error("Could not save tag");
    return { ok: true };
  });

export const deleteTag = createServerFn({ method: "POST" })
  .inputValidator((d: { key: string; callsign: string }) => ({ key: String(d.key ?? ""), callsign: String(d.callsign ?? "") }))
  .handler(async ({ data }) => {
    checkOwner(data.key);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("callsign_tags").delete().eq("callsign", data.callsign);
    return { ok: true };
  });
