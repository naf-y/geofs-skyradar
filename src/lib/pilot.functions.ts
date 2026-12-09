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

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const getAircraftPhotoLibrary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("aircraft_photo_library").select("id,aircraft,airline,storage_path,credit,license,source_url").order("airline").order("aircraft");
    if (error) throw new Error("Could not load the photo library");
    return await Promise.all(data.map(async (photo) => {
      const { data: signed } = await supabaseAdmin.storage.from("aircraft-photos").createSignedUrl(photo.storage_path, 600);
      const { storage_path: _privatePath, ...publicPhoto } = photo;
      return { ...publicPhoto, url: signed?.signedUrl ?? null };
    }));
  });

export const chooseLibraryPhoto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { photoId: string }) => {
    if (!UUID.test(String(data.photoId ?? ""))) throw new Error("Choose a valid library photo");
    return { photoId: data.photoId };
  })
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: library, error } = await supabaseAdmin.from("aircraft_photo_library").select("*").eq("id", data.photoId).maybeSingle();
    if (error || !library) throw new Error("That library photo is unavailable");
    const { data: previous } = await supabaseAdmin.from("aircraft_photos").select("storage_path").eq("user_id", context.userId).maybeSingle();
    const row = { user_id: context.userId, aircraft: `${library.airline} ${library.aircraft}`, storage_path: `library:${library.id}:${context.userId}`, content_type: library.content_type, status: "approved", updated_at: new Date().toISOString() };
    const { error: saveError } = await supabaseAdmin.from("aircraft_photos").upsert(row);
    if (saveError) throw new Error("Could not choose this photo");
    if (previous?.storage_path.startsWith(`${context.userId}/`)) await supabaseAdmin.storage.from("aircraft-photos").remove([previous.storage_path]);
    return row;
  });

/** The public GeoFS directory is available only to the server-verified owner. */
export const getPilotDirectory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (!emailIsOwner(context.claims.email)) throw new Error("Only the owner can view the pilot directory");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("radar_pilots").select("*").order("updated_at", { ascending: false }).limit(1000);
    if (error) throw new Error("Could not load the pilot directory");
    return data;
  });
