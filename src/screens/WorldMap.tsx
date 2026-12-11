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
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { TerritoryMap } from "@/components/map/TerritoryMap";
import { Hud } from "@/components/Hud";
import { SCOUT_AP } from "@/game/config";
import { useStore } from "@/game/store";
import { portraitUrls } from "@/lib/map/portraits";

export default function WorldMapScreen() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const nodeId = searchParams.get("node");
  const { game } = useStore();
  const [firstMapTipOpen, setFirstMapTipOpen] = useState(false);

  // The Garage sends this cue only for the first tutorial handoff.
  // Consume the history state so browser Back does not replay it.
  useEffect(() => {
    const state = location.state as { firstMapTip?: boolean } | null;
    if (state?.firstMapTip !== true) return;
    setFirstMapTipOpen(true);
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
  }, [location.key, location.pathname, location.search, location.state, navigate]);

  // Preload the regular portraits (all three starting regulars).
  useEffect(() => {
    Object.values(portraitUrls).forEach((url) => {
      const img = new Image();
      img.src = url;
    });
  }, []);

  return (
    <div className="pixel-bg screen-frame flex flex-col overflow-hidden text-[#e8e6e3]">
      {game && <Hud game={game} />}
      <main className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 sm:px-6 sm:py-5">
      <header className="mb-2 flex shrink-0 items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-4xl font-bold tracking-wide text-paper sm:text-5xl">The Patch</h1>
          {/* The HUD already provides the global Menu escape. Keep only
              the local parent action here so the route hierarchy reads
              as Garage → Patch, not two competing exits. */}
          <div className="mt-2 flex flex-wrap gap-2">
            <Link to="/garage" className="btn-ghost min-h-[44px] px-3 text-sm">
              ← Back to the Garage
            </Link>
          </div>
        </div>
      </header>
      {firstMapTipOpen && (
        <aside
          role="note"
          aria-labelledby="first-map-tip-title"
          className="mb-2 flex shrink-0 items-start gap-3 rounded-xl border border-[#e8a33d]/70 bg-[#21150d]/95 p-3 shadow-lg"
          data-testid="first-map-tip"
        >
          <div className="min-w-0 flex-1">
            <h2 id="first-map-tip-title" className="font-serif-baked text-base font-bold text-[#fbe6cc]">Scout The Patch</h2>
            <p className="mt-1 text-sm leading-snug text-[#d9c4a6]">
              Choose a district, then a location and tap Scout ({SCOUT_AP} AP). Your first order is ready at the Garage, so scouting can wait.
            </p>
          </div>
          <button type="button" onClick={() => setFirstMapTipOpen(false)} className="btn-ghost min-h-[44px] shrink-0 px-3 text-sm">
            Got it
          </button>
        </aside>
      )}
      <div className="map-screen-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain pb-3">
        <TerritoryMap initialNodeId={nodeId} />
      </div>
      </main>
    </div>
  );
}
