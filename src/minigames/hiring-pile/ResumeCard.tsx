import React, { forwardRef } from 'react';
import type { Resume } from './types';

export const Sack = ({ on }: { on: boolean }) => (
  <svg className={`hp-sack${on ? ' on' : ''}`} viewBox="0 0 20 24" aria-hidden="true">
    <path d="M6.5 1.5h7l-1.3 3.6c3.4 1.5 5.8 4.9 5.8 8.8 0 5-3.7 8.6-8 8.6s-8-3.6-8-8.6c0-3.9 2.4-7.3 5.8-8.8L6.5 1.5z" />
  </svg>
);

export const Sacks = ({ skill }: { skill: number }) => (
  <span className="hp-pips" role="img" aria-label={`Skill ${skill} of 5`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <Sack key={i} on={i <= skill} />
    ))}
  </span>
);

interface Props {
  resume: Resume;
  depth: number; // 0 = top of the pile
  tilt: number; // resting tilt in degrees for sheets under the top one, e.g. random in +-1.3
}

/** One sheet. Depth and tilt are CSS variables so the top card's inline transform stays free for dragging. */
export const ResumeCard = forwardRef<HTMLElement, Props>(({ resume, depth, tilt }, ref) => (
  <article
    ref={ref}
    className="hp-card"
    data-depth={depth}
    style={{ '--d': depth, '--r': `${depth === 0 ? 0 : tilt}deg`, zIndex: 20 - depth } as React.CSSProperties}
    aria-label={`${resume.name}, skill ${resume.skill} of 5, $${resume.rate} a day`}
  >
    <div className="hp-stamp keep">Keep</div>
    <div className="hp-stamp toss">Toss</div>
    <div>
      <h2 className="hp-name">{resume.name}</h2>
      <p className="hp-role">{resume.role}</p>
    </div>
    <div>
      <span className="hp-label">Skill</span>
      <Sacks skill={resume.skill} />
    </div>
    <div>
      <span className="hp-label">Day rate</span>
      <span className="hp-price-wrap">
        <span className="hp-price">${resume.rate}</span>
        <span className="hp-per">/day</span>
      </span>
    </div>
  </article>
));
ResumeCard.displayName = 'ResumeCard';
