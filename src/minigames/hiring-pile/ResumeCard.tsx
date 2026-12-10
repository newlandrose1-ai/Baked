import React, { forwardRef, useRef, useState } from 'react';
import { sfx } from './audio';
import type { Resume } from './types';

/** Hand-inked 5-point comic star skill pip matching the garage illustration linework */
export const StarPip = ({ on }: { on: boolean }) => (
  <svg
    className={`hp-star${on ? ' on' : ''}`}
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      d="M12 2.2l2.9 6.1 6.7.9-4.9 4.7 1.2 6.7L12 17.4l-5.9 3.2 1.2-6.7L2.4 9.2l6.7-.9L12 2.2z"
      className="hp-star-body"
    />
    {on && (
      <path
        d="M12 3.8l-2 4.6-4.8.7 3.5 3.4"
        className="hp-star-gleam"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )}
  </svg>
);

export const Sack = StarPip;

export const Sacks = ({ skill }: { skill: number }) => (
  <span className="hp-pips" role="img" aria-label={`Skill ${skill} of 5 stars`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <StarPip key={i} on={i <= skill} />
    ))}
  </span>
);

/** Hand-inked comic portrait sketch attached to 5-star resumes */
function CrudePhoto({ seed }: { seed: number }) {
  const hasGlasses = seed % 2 === 0;
  const hasCap = seed % 3 === 0;
  const hairColor = seed % 2 === 0 ? '#423328' : '#6c4932';
  const shirtColor = seed % 3 === 1 ? '#576850' : '#353130';

  return (
    <div className="hp-photo" aria-hidden="true">
      <div className="hp-photo-tape" />
      <svg viewBox="0 0 56 62" className="hp-photo-svg">
        <rect x="0" y="0" width="56" height="62" fill="#d9ceb8" />
        {/* Soft comic wall wash shadow */}
        <path d="M36 14c5 6 7 15 4 24l12 10v14H34V14z" fill="#c7bba2" />
        {/* Shoulders + collar */}
        <path
          d="M8 62c2-12 10-16 20-16s18 4 20 16"
          fill={shirtColor}
          stroke="#1b1817"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M21 46l7 7 7-7"
          fill="#ede3cf"
          stroke="#1b1817"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Neck & Head */}
        <rect x="23" y="38" width="10" height="9" fill="#c79570" stroke="#1b1817" strokeWidth="1.8" />
        <ellipse cx="28" cy="27" rx="12" ry="14" fill="#dfa983" stroke="#1b1817" strokeWidth="2" />
        {/* Warm cel shadow on right cheek */}
        <path d="M34 16c4 3 6 10 4 17-2 5-6 7-10 7 4-2 7-8 6-16 0-3 0-6 0-8z" fill="#c9936d" />
        {/* Hair or cap */}
        {hasCap ? (
          <>
            <path d="M15 22c2-9 24-9 26 0l5 2-18 1-13-3z" fill="#5a6b51" stroke="#1b1817" strokeWidth="1.9" strokeLinejoin="round" />
            <path d="M22 15c4-2 9-2 13 0" fill="none" stroke="#7c8f71" strokeWidth="1.5" strokeLinecap="round" />
          </>
        ) : (
          <path
            d="M15 23c1-11 25-11 26 0-4-4-22-4-26 0z"
            fill={hairColor}
            stroke="#1b1817"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
        )}
        {/* Eyes & glasses */}
        <circle cx="23.5" cy="26" r="1.5" fill="#1b1817" />
        <circle cx="32.5" cy="26" r="1.5" fill="#1b1817" />
        {hasGlasses && (
          <g fill="none" stroke="#1b1817" strokeWidth="1.6">
            <rect x="19.2" y="23" width="7.8" height="6" rx="1" />
            <rect x="29" y="23" width="7.8" height="6" rx="1" />
            <path d="M27 25.5h2" />
          </g>
        )}
        {/* Nose & subtle smirk */}
        <path d="M28 27v4l-1.5 1" fill="none" stroke="#a87250" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M23.5 34.5c3 1.5 6 1.5 9 0" fill="none" stroke="#1b1817" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    </div>
  );
}

interface CoverProps {
  resumeId: number;
  skill: number;
  onOpened: (id: number) => void;
}

/** Interactive fancy outer cover page with a haptic pull-the-string fastener */
function SealedCover({ resumeId, skill, onOpened }: CoverProps) {
  const [pullY, setPullY] = useState(0);
  const [opening, setOpening] = useState(false);
  const openingRef = useRef(false);
  const dragRef = useRef<{ id: number; startX: number; startY: number } | null>(null);

  const triggerOpen = () => {
    if (openingRef.current) return;
    openingRef.current = true;
    setOpening(true);
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([14, 16, 10]);
    }
    sfx.unseal();
    window.setTimeout(() => {
      onOpened(resumeId);
    }, 220);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (opening) return;
    e.stopPropagation();
    dragRef.current = { id: e.pointerId, startX: e.clientX, startY: e.clientY };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture unavailable
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current || dragRef.current.id !== e.pointerId || opening) return;
    e.stopPropagation();
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const dist = Math.min(46, Math.max(0, Math.hypot(dx, Math.max(0, dy))));
    setPullY(dist);
    if (dist >= 24) {
      dragRef.current = null;
      triggerOpen();
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current || dragRef.current.id !== e.pointerId) return;
    e.stopPropagation();
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    dragRef.current = null;
    if (Math.hypot(dx, dy) < 10 || pullY >= 16) {
      triggerOpen();
    } else {
      setPullY(0);
    }
  };

  return (
    <div
      className={`hp-cover${opening ? ' is-opening' : ''}`}
      data-tier={skill}
    >
      <div className="hp-cover-border" aria-hidden="true" />
      <div className="hp-cover-ribbon" aria-hidden="true" />
      <div className="hp-cover-crest" aria-hidden="true">
        <StarPip on />
      </div>

      <button
        type="button"
        className={`hp-string-zone${opening ? ' is-opening' : ''}`}
        data-no-swipe="true"
        disabled={opening}
        aria-label="Pull string to open dossier"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={(e) => {
          if (dragRef.current?.id !== e.pointerId) return;
          dragRef.current = null;
          setPullY(0);
        }}
        onClick={triggerOpen}
      >
        <div className="hp-string-stud top" aria-hidden="true" />
        <div
          className="hp-string-cord"
          aria-hidden="true"
          style={{ height: `${54 + pullY}px` }}
        />
        <div
          className="hp-string-stud bottom"
          aria-hidden="true"
          style={{ transform: `translateY(${pullY * 0.4}px)` }}
        />
        <div
          className="hp-string-tab"
          aria-hidden="true"
          style={{ transform: `translateY(${pullY}px) rotate(${pullY * 0.25}deg)` }}
        >
          <span className="hp-string-arrow" />
        </div>
      </button>
    </div>
  );
}

interface Props {
  resume: Resume;
  depth: number; // 0 = top of the pile
  tilt: number; // resting tilt in degrees for sheets under the top one, e.g. random in +-1.3
  isUnsealed?: boolean;
  onUnseal?: (id: number) => void;
}

/** One sheet. Depth and tilt are CSS variables so the top card's inline transform stays free for dragging. */
export const ResumeCard = forwardRef<HTMLElement, Props>(
  ({ resume, depth, tilt, isUnsealed = false, onUnseal }, ref) => {
    const variant = resume.id % 3;
    const showCover = Boolean(resume.sealed && !isUnsealed && depth === 0 && onUnseal);
    const serial = `#${String(100 + resume.id * 7).slice(-3)}`;

    return (
      <article
        ref={ref}
        className="hp-card"
        data-depth={depth}
        data-skill={resume.skill}
        data-variant={variant}
        style={{ '--d': depth, '--r': `${depth === 0 ? 0 : tilt}deg`, zIndex: 20 - depth } as React.CSSProperties}
        aria-label={`${resume.name}, skill ${resume.skill} of 5, $${resume.rate} a day`}
      >
        <div className="hp-stamp keep">Keep</div>
        <div className="hp-stamp toss">Toss</div>

        {/* Low-skill physical defects: napkins, stains, staples, dog-ears */}
        {resume.skill === 1 && variant === 0 && (
          <>
            <div className="hp-napkin-crease" aria-hidden="true" />
            <div className="hp-grease-stain" aria-hidden="true" />
          </>
        )}
        {resume.skill === 1 && variant === 1 && <div className="hp-flour-smudge" aria-hidden="true" />}
        {resume.skill === 1 && variant === 2 && <div className="hp-coffee-ring" aria-hidden="true" />}

        {resume.skill <= 2 && <div className="hp-dogear" aria-hidden="true" />}
        {resume.skill === 2 && variant === 0 && <div className="hp-staple" aria-hidden="true" />}
        {resume.skill === 2 && variant === 1 && <div className="hp-walkin-mark" aria-hidden="true">WALK-IN</div>}
        {resume.skill === 3 && variant === 0 && <div className="hp-punch-holes" aria-hidden="true" />}
        {resume.skill >= 3 && <div className="hp-serial" aria-hidden="true">{serial}</div>}

        {resume.skill === 4 && (
          <>
            <div className="hp-corner-ticks" aria-hidden="true" />
            <svg className="hp-paperclip" viewBox="0 0 24 48" aria-hidden="true">
              <path d="M7 14v21a5 5 0 0 0 10 0V10a3.5 3.5 0 0 0-7 0v22a1.8 1.8 0 0 0 3.6 0V14" />
            </svg>
          </>
        )}

        {resume.skill === 5 && (
          <>
            <div className="hp-fancy-frame" aria-hidden="true" />
            <div className="hp-foil-seal" aria-hidden="true">
              <StarPip on />
            </div>
            <CrudePhoto seed={resume.id} />
          </>
        )}

        <div className="hp-card-head">
          <h2 className="hp-name">{resume.name}</h2>
          <p className="hp-role">{resume.role}</p>
          {resume.skill === 1 && (
            <svg className="hp-crayon-line" viewBox="0 0 160 8" preserveAspectRatio="none" aria-hidden="true">
              <path d="M2 5c32-3 66 2 98-2 20-2 39 1 58 0" />
            </svg>
          )}
        </div>

        <p className="hp-summary">{resume.summary}</p>

        <div>
          <span className="hp-label">Skill</span>
          <Sacks skill={resume.skill} />
        </div>

        <div>
          <span className="hp-label">Day rate</span>
          <span className="hp-price-wrap">
            <span className="hp-price">${resume.rate}</span>
          </span>
        </div>

        {showCover && onUnseal && (
          <SealedCover resumeId={resume.id} skill={resume.skill} onOpened={onUnseal} />
        )}
      </article>
    );
  },
);
ResumeCard.displayName = 'ResumeCard';
