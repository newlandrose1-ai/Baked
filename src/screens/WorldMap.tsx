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
import { Hud } from "@/components/Hud";
import { LOCATIONS } from "@/game/config";
import { useStore } from "@/game/store";
import { portraitUrls } from "@/lib/map/portraits";

export default function WorldMapScreen() {
  const [searchParams] = useSearchParams();
  const nodeId = searchParams.get("node");
  const { game } = useStore();

  // Preload the regular portraits we actually have (Wesley so far).
  useEffect(() => {
    Object.values(portraitUrls).forEach((url) => {
      const img = new Image();
      img.src = url;
    });
  }, []);

  return (
    <div className="pixel-bg min-h-dvh overflow-x-clip text-[#f6ead5]">
      {game && <Hud game={game} />}
      <main className="mx-auto min-h-screen w-full max-w-3xl px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:py-8">
      <header className="mb-3 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-4xl font-bold tracking-wide text-paper sm:text-5xl">The Patch</h1>
          <p className="text-sm text-muted-foreground">Gaz&apos;s turf board · territories &amp; bakeries</p>
          {/* SEPARATED 8 Dec 2026 (visual-consistency sweep): the
              two back links used to run together on one line
              ("← Back to the Garage ← Back to the Menu"). They are
              two distinct pill buttons now. */}
          <div className="mt-2 flex flex-wrap gap-2">
            <Link to="/garage" className="btn-ghost min-h-[44px] px-3 text-sm">
              ← Back to the Garage
            </Link>
            <Link to="/" className="btn-ghost min-h-[44px] px-3 text-sm">
              ← Back to the Menu
            </Link>
          </div>
        </div>
        <div className="plate hidden shrink-0 rounded-sm px-4 py-2 text-sm text-paper sm:block">District register · {LOCATIONS.length} locations</div>
      </header>
      <TerritoryMap initialNodeId={nodeId} />
      </main>
    </div>
  );
}
