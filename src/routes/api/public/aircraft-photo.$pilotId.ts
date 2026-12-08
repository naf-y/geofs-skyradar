import { createFileRoute } from "@tanstack/react-router";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

/** Serves only photos that pilots explicitly published in aircraft_photos. */
export const Route = createFileRoute("/api/public/aircraft-photo/$pilotId")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const pilotId = params.pilotId;
        if (!UUID.test(pilotId)) return new Response("Not found", { status: 404 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: photo } = await supabaseAdmin
          .from("aircraft_photos")
          .select("storage_path,content_type")
          .eq("user_id", pilotId)
          .maybeSingle();
        if (
          !photo ||
          !IMAGE_TYPES.has(photo.content_type) ||
          !photo.storage_path.startsWith(`${pilotId}/`)
        )
          return new Response("Not found", { status: 404 });
        const { data, error } = await supabaseAdmin.storage
          .from("aircraft-photos")
          .download(photo.storage_path);
        if (error || !data) return new Response("Not found", { status: 404 });
        return new Response(data, {
          headers: {
            "Content-Type": photo.content_type,
            "Cache-Control": "public, max-age=300",
            "X-Content-Type-Options": "nosniff",
            "Content-Disposition": "inline",
          },
        });
      },
    },
  },
});
