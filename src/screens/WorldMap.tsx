/**
 * World Map screen — ADAPTED, not verbatim.
 * Original: docs/incoming/screens/World_Map.tsx.orig
 *
 * The original was a TanStack Router file route for "/" — the same
 * "/" Menu.tsx claimed. In this repo the map lives at "/map"
 * (see src/App.tsx), so the route wrapper and head meta were removed
 * and the component is exported as WorldMapScreen.
 *
 * FIXED 8 Dec 2026 (vertical-slice audit): the header used to say
 * "District register · 13 locations", which matched neither the
 * bible (five West locations) nor anything else. The count now
 * comes from the same LOCATIONS list TerritoryMap renders — five
 * West plus three provisional South-Land nodes.
 *
 * REDESIGNED 8 Dec 2026 (map pass): the map is Gaz's turf board —
 * a corkboard ledger of the patch, not a district register. A
 * `?node=<id>` deep link (used by the Garage's order locations)
 * opens that node's bottom sheet on arrival.
 *
 * DRAWN MAP 8 Dec 2026: Hamish supplied the hand-drawn map art
 * (public/art/map.webp) and it is now the surface — see
 * src/components/map/DrawnMap.tsx. Pins sit on the art at the %
 * coordinates in config, red string runs from Home Base to claimed
 * nodes, and the card list below stays as the accessible fallback.
 */
import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { TerritoryMap } from "@/components/map/TerritoryMap";
import { LOCATIONS } from "@/game/config";
import { portraitUrls } from "@/lib/map/portraits";

export default function WorldMapScreen() {
  const [searchParams] = useSearchParams();
  const nodeId = searchParams.get("node");

  // Preload the regular portraits we actually have (Wesley so far).
  useEffect(() => {
    Object.values(portraitUrls).forEach((url) => {
      const img = new Image();
      img.src = url;
    });
  }, []);

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:py-8">
      <header className="mb-3 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-4xl font-bold tracking-wide text-paper sm:text-5xl">The Patch</h1>
          <p className="text-sm text-muted-foreground">Gaz&apos;s turf board · territories &amp; bakeries</p>
          <Link to="/garage" className="mt-1 inline-block min-h-[44px] py-2 text-sm text-[#e8a33d] underline decoration-dotted underline-offset-4">
            ← Back to the Garage
          </Link>{' '}
          <Link to="/" className="mt-1 inline-block min-h-[44px] py-2 text-sm text-[#e8a33d] underline decoration-dotted underline-offset-4">
            ← Back to the Menu
          </Link>
        </div>
        <div className="plate hidden shrink-0 rounded-sm px-4 py-2 text-sm text-paper sm:block">District register · {LOCATIONS.length} locations</div>
      </header>
      <TerritoryMap initialNodeId={nodeId} />
    </main>
  );
}
