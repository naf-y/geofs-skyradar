import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const RadarApp = lazy(() => import("@/components/RadarApp"));

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SkyRadar — Live GeoFS Flight Radar" },
      { name: "description", content: "Watch GeoFS pilots fly live around the world, check airport departures and arrivals, and spot emergency squawks." },
      { property: "og:title", content: "SkyRadar — Live GeoFS Flight Radar" },
      { property: "og:description", content: "Live map of GeoFS flights with every airport, departures, arrivals and emergencies." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Loading() {
  return <div className="flex h-screen items-center justify-center font-mono text-sm text-primary">Starting radar…</div>;
}

function Index() {
  return (
    <ClientOnly fallback={<Loading />}>
      <Suspense fallback={<Loading />}>
        <RadarApp />
      </Suspense>
    </ClientOnly>
  );
}
