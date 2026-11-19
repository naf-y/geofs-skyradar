import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const schema = z.object({ viewerId: z.string().uuid(), pilotId: z.string().uuid().nullable() });

export const Route = createFileRoute("/api/public/watch")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = schema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return new Response("Invalid", { status: 400 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { viewerId, pilotId } = parsed.data;
        if (pilotId) await supabaseAdmin.from("flight_watchers").upsert({ viewer_id: viewerId, pilot_id: pilotId, seen_at: new Date().toISOString() });
        else await supabaseAdmin.from("flight_watchers").delete().eq("viewer_id", viewerId);
        return new Response(null, { status: 204 });
      },
    },
  },
});
