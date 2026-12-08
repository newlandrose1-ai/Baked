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
 */
import { useEffect } from "react";
import { TerritoryMap } from "@/components/map/TerritoryMap";
import { LOCATIONS } from "@/game/config";
import { portraitUrls } from "@/lib/map/portraits";

export default function WorldMapScreen() {
  // Preload the regular portraits we actually have (Wesley so far).
  useEffect(() => {
    Object.values(portraitUrls).forEach((url) => {
      const img = new Image();
      img.src = url;
    });
  }, []);

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-3 py-4 sm:px-6 sm:py-8">
      <header className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-wide text-paper sm:text-5xl">Baked</h1>
          <p className="text-sm text-muted-foreground">District map · territories &amp; bakeries</p>
        </div>
        <div className="plate hidden rounded-sm px-4 py-2 text-sm text-paper sm:block">District register · {LOCATIONS.length} locations</div>
      </header>
      <TerritoryMap />
    </main>
  );
}
