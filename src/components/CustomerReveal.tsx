import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { regularById } from '../game/config.ts';
import { store, type Order } from '../game/store.ts';
import { asset } from '../lib/asset.ts';
import './CustomerReveal.css';

const REVEAL_DURATION_MS = 5000;

type RevealVariant = { impact: string; line: string };
type RevealProfile = { art: string; accent: string; variants: RevealVariant[] };

const REVEALS: Record<string, RevealProfile> = {
  wesley: {
    art: asset('/art/customer-reveals/wesley-intro.webp'),
    accent: '#e8a33d',
    variants: [
      { impact: 'THE SCALE FALLS SILENT', line: 'He catches the needle before it settles.' },
      { impact: 'A PERFECT LINE', line: 'He notices the one mark you almost missed.' },
    ],
  },
  tony: {
    art: asset('/art/customer-reveals/tony-intro.webp'),
    accent: '#efbd64',
    variants: [
      { impact: 'PRECISION HAS A WITNESS', line: 'The tape snaps out. Every millimetre has a price.' },
      { impact: 'MEASURED. THEN JUDGED.', line: 'He checks the number. Then he checks you.' },
    ],
  },
  nigel: {
    art: asset('/art/customer-reveals/nigel-intro.webp'),
    accent: '#d84b37',
    variants: [
      { impact: 'THE ROOM GOES QUIET', line: 'The salt hits the tray. Nobody looks away.' },
      { impact: 'ONE BAG. ONE VERDICT.', line: 'He watches the scale like a fuse.' },
    ],
  },
};

type RevealRequest = {
  regularId: string;
  destination: string | null;
  replay: boolean;
  variantIndex: number;
};

type CustomerDiscoveryContextValue = {
  startOrder: (order: Order) => void;
  replayIntroduction: (regularId: string) => void;
};

const CustomerDiscoveryContext = createContext<CustomerDiscoveryContextValue | null>(null);

function orderPath(order: Order) {
  const id = encodeURIComponent(order.id);
  return order.kind === 'flour' ? `/minigames/flour?order=${id}` : `/minigames/salt?order=${id}`;
}

function makeRequest(regularId: string, destination: string | null, replay: boolean): RevealRequest {
  const variants = REVEALS[regularId]?.variants ?? [];
  return {
    regularId,
    destination,
    replay,
    variantIndex: variants.length > 1 ? Math.floor(Math.random() * variants.length) : 0,
  };
}

export function CustomerDiscoveryProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [pending, setPending] = useState<RevealRequest | null>(null);

  const startOrder = useCallback((order: Order) => {
    const destination = orderPath(order);
    const live = store.getState();
    if (live.seenCustomerReveals.includes(order.regularId)) {
      navigate(destination);
      return;
    }
    setPending(makeRequest(order.regularId, destination, false));
  }, [navigate]);

  const replayIntroduction = useCallback((regularId: string) => {
    setPending(makeRequest(regularId, null, true));
  }, []);

  // Direct links into a real customer order still get their first-contact
  // moment. Normal in-app order buttons show it before navigating instead.
  useEffect(() => {
    if (!location.pathname.startsWith('/minigames/')) return;
    const orderId = new URLSearchParams(location.search).get('order');
    if (!orderId) return;
    const game = store.getState();
    const order = game.orders.find((candidate) => candidate.id === orderId);
    if (!order || game.seenCustomerReveals.includes(order.regularId)) return;
    setPending((current) => current ?? makeRequest(order.regularId, null, false));
  }, [location.pathname, location.search]);

  const finish = useCallback(() => {
    if (!pending) return;
    if (!pending.replay) {
      store.dispatch((game) => ({
        ok: true,
        patch: {
          seenCustomerReveals: game.seenCustomerReveals.includes(pending.regularId)
            ? game.seenCustomerReveals
            : [...game.seenCustomerReveals, pending.regularId],
        },
      }));
    }
    setPending(null);
    if (pending.destination) navigate(pending.destination);
  }, [navigate, pending]);

  const value = useMemo(
    () => ({ startOrder, replayIntroduction }),
    [replayIntroduction, startOrder],
  );

  return (
    <CustomerDiscoveryContext.Provider value={value}>
      {children}
      {pending && (
        <CustomerRevealOverlay
          regularId={pending.regularId}
          variantIndex={pending.variantIndex}
          replay={pending.replay}
          onDone={finish}
        />
      )}
    </CustomerDiscoveryContext.Provider>
  );
}

export function useCustomerDiscovery() {
  const value = useContext(CustomerDiscoveryContext);
  if (!value) throw new Error('useCustomerDiscovery must be used inside CustomerDiscoveryProvider.');
  return value;
}

function CustomerRevealOverlay({
  regularId,
  variantIndex,
  replay,
  onDone,
}: {
  regularId: string;
  variantIndex: number;
  replay: boolean;
  onDone: () => void;
}) {
  const regular = regularById(regularId);
  const profile = REVEALS[regularId];
  const variant = profile?.variants[variantIndex] ?? {
    impact: 'A NEW NAME ON THE BOARD',
    line: 'Every first meeting leaves a mark.',
  };
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false,
  );
  const continueRef = useRef<HTMLButtonElement>(null);
  const name = regular?.name ?? regularId;
  const epithet = regular?.epithet ?? 'New regular';
  const art = profile?.art;
  const accent = profile?.accent ?? '#e8a33d';

  useEffect(() => {
    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!motionQuery) return;
    const onChange = () => setReducedMotion(motionQuery.matches);
    motionQuery.addEventListener?.('change', onChange);
    return () => motionQuery.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const timer = window.setTimeout(onDone, REVEAL_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [onDone, reducedMotion]);

  useEffect(() => {
    continueRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onDone();
        return;
      }
      if (event.key === 'Tab') {
        event.preventDefault();
        continueRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onDone]);

  const style = {
    '--reveal-accent': accent,
    ...(art ? { '--reveal-image': `url("${art}")` } : {}),
    '--reveal-duration': `${REVEAL_DURATION_MS}ms`,
  } as CSSProperties;

  return (
    <div
      className={`customer-reveal-overlay${reducedMotion ? ' is-reduced-motion' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${replay ? 'Replay' : 'First contact'}: ${name}, ${epithet}`}
      style={style}
      onClick={(event) => {
        if (event.target === event.currentTarget) onDone();
      }}
    >
      {art && <div className="customer-reveal-backdrop" aria-hidden="true" />}
      <section className="customer-reveal-stage">
        {art && <img className="customer-reveal-art" src={art} alt="" />}
        <div className="customer-reveal-wash" aria-hidden="true" />
        <div className="customer-reveal-topline" aria-hidden="true">
          <span>BAKED // CUSTOMER FILE</span>
          <span>{replay ? 'REPLAY' : 'FIRST CONTACT'}</span>
        </div>
        <div className="customer-reveal-impact" aria-live="polite">
          <span className="customer-reveal-impact-kicker">{variant.impact}</span>
          <h1 className="customer-reveal-name">{name}</h1>
          <p className="customer-reveal-epithet">{epithet}</p>
          <p className="customer-reveal-line">{variant.line}</p>
        </div>
        <div className="customer-reveal-bottomline" aria-hidden="true">
          <span>{replay ? 'DOSSIER REPLAY' : 'REGULAR // INTRODUCTION'}</span>
          {!reducedMotion && <span>5 SEC</span>}
        </div>
        <button
          ref={continueRef}
          type="button"
          className="customer-reveal-skip"
          onClick={onDone}
        >
          {reducedMotion ? 'Continue to order' : 'Skip intro'}
          <span aria-hidden="true"> ↗</span>
        </button>
        {!reducedMotion && <div className="customer-reveal-progress" aria-hidden="true" />}
      </section>
    </div>
  );
}
