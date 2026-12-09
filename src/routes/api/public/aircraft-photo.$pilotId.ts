import { createFileRoute } from "@tanstack/react-router";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

/** Serves only photos that pilots explicitly published in aircraft_photos. */
export const Route = createFileRoute("/api/public/aircraft-photo/$pilotId")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const pilotId = params.pilotId;
        if (!UUID.test(pilotId)) return new Response("Not found", { status: 404 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: photo } = await supabaseAdmin
          .from("aircraft_photos")
          .select("storage_path,content_type,aircraft,updated_at")
          .eq("user_id", pilotId)
          .eq("status", "approved")
          .maybeSingle();
        if (!photo || !IMAGE_TYPES.has(photo.content_type)) return new Response("Not found", { status: 404 });
        let storagePath = photo.storage_path;
        let credit: string | null = null;
        let license: string | null = null;
        let sourceUrl: string | null = null;
        if (storagePath.startsWith("library:")) {
          const libraryId = storagePath.split(":")[1] ?? "";
          if (!UUID.test(libraryId)) return new Response("Not found", { status: 404 });
          const { data: library } = await supabaseAdmin.from("aircraft_photo_library").select("storage_path,credit,license,source_url").eq("id", libraryId).maybeSingle();
          if (!library) return new Response("Not found", { status: 404 });
          storagePath = library.storage_path;
          credit = library.credit;
          license = library.license;
          sourceUrl = library.source_url;
        } else if (!storagePath.startsWith(`${pilotId}/`)) return new Response("Not found", { status: 404 });
        if (new URL(request.url).searchParams.get("metadata") === "1") {
          return Response.json({ aircraft: photo.aircraft, updatedAt: photo.updated_at, credit, license, sourceUrl }, { headers: { "Cache-Control": "public, max-age=60" } });
        }
        const { data, error } = await supabaseAdmin.storage
          .from("aircraft-photos")
          .download(storagePath);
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
