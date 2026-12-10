import { ROUTE_STINGS, stingForRoute, type RouteSting } from './config.ts';

export type RouteSnapshot = { pathname: string; search?: string };
export type RouteTransitionDecision =
  | { kind: 'channel-swap' }
  | { kind: 'route-sting'; sting: RouteSting }
  | null;

const ORDER_MINIGAME_PATHS = new Set(['/minigames/flour', '/minigames/salt']);
const CHANNEL_SWAP_PATHS = new Set(
  Object.keys(ROUTE_STINGS).filter((pathname) => pathname !== '/map' && pathname !== '/garage'),
);

function isOrderServiceRoute(route: RouteSnapshot): boolean {
  return ORDER_MINIGAME_PATHS.has(route.pathname) && new URLSearchParams(route.search ?? '').has('order');
}

/**
 * Pick a route effect without overriding the reserved Cat/Gaz action flows.
 * Map routes and order-mode serving routes keep their existing owned stings;
 * the title-to-garage roller-door transition is also left alone. Ordinary
 * transitions through other mapped pages use the CRT/VHS channel swap.
 */
export function routeTransitionForChange(
  previous: RouteSnapshot,
  current: RouteSnapshot,
  options: { firstCustomerOrder?: boolean } = {},
): RouteTransitionDecision {
  if (options.firstCustomerOrder) return null;

  const isMapFlow = previous.pathname === '/map' || current.pathname === '/map';
  const isOrderFlow = isOrderServiceRoute(previous) || isOrderServiceRoute(current);
  if (isMapFlow || isOrderFlow) {
    const sting = stingForRoute(current.pathname);
    return sting ? { kind: 'route-sting', sting } : null;
  }

  // The Menu already owns this opening with GarageDoorTransition imagery and sound.
  if (previous.pathname === '/' && current.pathname === '/garage') return null;

  if (CHANNEL_SWAP_PATHS.has(previous.pathname) || CHANNEL_SWAP_PATHS.has(current.pathname)) {
    return { kind: 'channel-swap' };
  }

  const sting = stingForRoute(current.pathname);
  return sting ? { kind: 'route-sting', sting } : null;
}
