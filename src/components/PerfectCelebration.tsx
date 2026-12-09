import type { CSSProperties } from 'react';

const PARTICLES = [
  ['#e8a04a', '-46px', '34px', '-12deg'],
  ['#f6d58f', '-34px', '52px', '-28deg'],
  ['#d97706', '-18px', '62px', '-4deg'],
  ['#8fd18b', '0px', '68px', '14deg'],
  ['#f6ead5', '18px', '62px', '28deg'],
  ['#e8a04a', '36px', '50px', '42deg'],
  ['#f6d58f', '48px', '32px', '58deg'],
  ['#8fd18b', '-52px', '16px', '-52deg'],
  ['#f6ead5', '52px', '12px', '66deg'],
  ['#d97706', '-28px', '8px', '-20deg'],
  ['#e8a04a', '28px', '5px', '24deg'],
  ['#f6d58f', '0px', '-4px', '0deg'],
] as const;

export function PerfectCelebration({ label = 'Perfect!' }: { label?: string }) {
  return (
    <div className="perfect-celebration" aria-label={label} role="status">
      <div className="perfect-celebration__burst" aria-hidden="true">
        {PARTICLES.map(([color, x, y, rotation], index) => (
          <span
            key={`${color}-${index}`}
            className="perfect-celebration__particle"
            style={
              {
                '--particle-color': color,
                '--particle-x': x,
                '--particle-y': y,
                '--particle-rotation': rotation,
                '--particle-delay': `${index * 18}ms`,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <span className="perfect-celebration__spark" aria-hidden="true">✦</span>
      <strong className="perfect-celebration__label">{label}</strong>
    </div>
  );
}
