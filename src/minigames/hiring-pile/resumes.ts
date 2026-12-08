import type { KeptRecruit, Resume, ShiftReport, Skill, Verdict } from './types';

const FIRST = ['Marlene', 'Dev', 'Tomasz', 'Imani', 'Callum', 'Priya', 'Ruben', 'Yuki', 'Odalys', 'Femi', 'Hana', 'Bram', 'Soledad', 'Idris', 'Nadia', 'Cormac', 'Lucia', 'Anders', 'Kwame', 'Maeve', 'Pilar', 'Joaquin', 'Sunniva', 'Teodor', 'Rosalind', 'Emeka', 'Greta', 'Mateus', 'Zainab', 'Fletcher'];
const INITIALS = 'ABCDEFGHJKLMNOPRSTVW';
const ROLES = ['Night baker', 'Warehouse picker', 'Delivery driver', 'Pastry assistant', 'Forklift operator', 'Line cook', 'Bookkeeper', 'Grain mill hand', 'Market stall hand', 'Mixer technician', 'Pharmacy tech', 'Ex-chemistry teacher', 'Dock loader', 'Bread-van driver', 'Dishwasher'];

const rnd = (a: number, b: number) => Math.floor(a + Math.random() * (b - a + 1));
const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

/** What a person of this skill would normally cost per day. Hidden from the player. */
export const fairRate = (skill: number) => 30 + skill * 30;

const weightedSkill = (): Skill => {
  const r = Math.random();
  return r < 0.14 ? 1 : r < 0.38 ? 2 : r < 0.7 ? 3 : r < 0.9 ? 4 : 5;
};

/**
 * Skill and rate are only loosely linked, so every card is a gut call:
 * 8% gems (great and almost free), 8% duds (useless and expensive),
 * 18% wildcards (skill and price unrelated), the rest priced near skill with lots of noise.
 */
function rollSkillAndRate(): { skill: Skill; rate: number } {
  const roll = Math.random();
  let skill: Skill;
  let rate: number;
  if (roll < 0.08) {
    skill = rnd(4, 5) as Skill;
    rate = rnd(3, 9) * 5; // $15 to $45
  } else if (roll < 0.16) {
    skill = rnd(1, 2) as Skill;
    rate = rnd(30, 40) * 5; // $150 to $200
  } else if (roll < 0.34) {
    skill = rnd(1, 5) as Skill;
    rate = rnd(4, 40) * 5; // $20 to $200
  } else {
    skill = weightedSkill();
    rate = Math.round((fairRate(skill) * (0.45 + Math.random() * 1.3)) / 5) * 5;
  }
  return { skill, rate: clamp(rate, 15, 200) };
}

const SUMMARIES_BY_SKILL: Record<Skill, readonly string[]> = {
  1: [
    'Can lift half a bag before needing a smoke break.',
    'Knows where the broom is kept, mostly.',
    'Showed up on time once and brought his own spoon.',
    'Dropped three sacks yesterday but swept up most of it.',
    'Wrote this on a napkin behind the dumpster.',
  ],
  2: [
    'Knows the back roads if the van starts up.',
    'Worked two night shifts until the oven alarm tripped.',
    'Counts pallets fast as long as nobody talks to him.',
    'Prefers cash in an envelope, no questions asked.',
    'Can stack flour bags waist-high without spilling.',
  ],
  3: [
    'Reliable on third shift and keeps the scales balanced.',
    'Never missed a pre-dawn drop in four straight winters.',
    'Clean driving record and knows every alley dock in town.',
    'Sifts, weighs, and seals fifty sacks an hour.',
    'Keeps quiet when inspectors poke around the garage.',
  ],
  4: [
    'Ex-foreman who runs an entire bake line off a pocket watch.',
    'Balances batch ledgers to the gram without a calculator.',
    'Moved three tons of bleached winter wheat before sunrise.',
    'Trained six crews and never lost a single delivery.',
    'Keeps ovens tuned, mixers oiled, and routes invisible.',
  ],
  5: [
    'Master miller with twenty years of silent night-shift logistics.',
    'Turns a backyard garage into a clockwork wholesale depot.',
    'Zero shrinkage, zero noise, and every route ahead of schedule.',
    'Memorized every supplier ledger and back-alley drop in the county.',
    'Runs three crews effortlessly and spots bad grain by smell alone.',
  ],
};

/** One factory per shift so names don't repeat within a pile.
 *
 * GAME ADAPTATION (8 Dec 2026, Hiring Pile v2 merge): the factory
 * takes an optional starting id. The engine mints resume ids from a
 * counter in the store (`nextResumeId`) so ids stay unique across
 * days — a fresh factory per day would otherwise restart at 1 and
 * collide with ids already in the pile or on the Desk, and
 * `keepResumes` dedupes by id. Standalone use: no argument, ids
 * start at 1 as before.
 */
export function createResumeFactory(startId = 1) {
  const used = new Set<string>();
  let counter = startId - 1;

  const uniqueName = () => {
    let name = '';
    for (let i = 0; i < 30; i++) {
      name = `${pick(FIRST)} ${INITIALS[rnd(0, INITIALS.length - 1)]}.`;
      if (!used.has(name)) break;
    }
    used.add(name);
    return name;
  };

  return {
    next(): Resume {
      counter++;
      const { skill, rate } = rollSkillAndRate();
      const sealed =
        skill === 5 ? Math.random() < 0.85 : skill === 4 ? Math.random() < 0.35 : false;
      return {
        id: counter,
        name: uniqueName(),
        role: pick(ROLES),
        summary: pick(SUMMARIES_BY_SKILL[skill]),
        skill,
        rate,
        fair: fairRate(skill),
        sealed,
      };
    },
  };
}

export function verdictFor(r: Resume): Verdict {
  const m = r.rate / r.fair;
  return m <= 0.5 ? 'steal' : m <= 0.85 ? 'bargain' : m <= 1.15 ? 'fair' : m <= 1.5 ? 'pricey' : 'ripoff';
}

/** Skill-to-cost efficiency ratio (higher = more skill per dollar). */
export function efficiencyRatio(r: Resume): number {
  return r.skill / Math.max(1, r.rate);
}

/**
 * Statistical top ~10% efficiency / cost ratio from rollSkillAndRate():
 * normal rolls cap at 5/$80 = 0.0625, while the 8% gems + ~2% lucky wildcards
 * clear >= 0.085 (e.g. 5★ <= $55, 4★ <= $45, 3★ <= $35, 2★ <= $20).
 */
export function isTopTenEfficiency(r: Resume): boolean {
  return efficiencyRatio(r) >= 0.085;
}

/** High-ticket day rate that triggers the angelic choir keep reaction. */
export function isExpensiveResume(r: Resume): boolean {
  return r.rate >= 130;
}

export const VERDICT_LABEL: Record<Verdict, string> = {
  steal: 'Steal',
  bargain: 'Bargain',
  fair: 'Fair',
  pricey: 'Pricey',
  ripoff: 'Rip-off',
};

export function ratingTitle(rating: number): string {
  return rating < 20 ? 'Skeleton crew' : rating < 40 ? 'Warm bodies' : rating < 60 ? 'Reliable crew' : rating < 80 ? 'Sharp eye' : 'Golden crew';
}

export function buildReport(
  kept: Resume[],
  seen: number,
  day = 1,
  remaining = 0,
): ShiftReport {
  const pool: KeptRecruit[] = kept.map((r) => ({
    ...r,
    verdict: verdictFor(r),
    score: r.skill * 12 + clamp((r.fair - r.rate) / r.fair, -1, 0.7) * 50,
  }));
  const sum = pool.reduce((s, p) => s + p.score, 0);
  const rating = clamp(Math.round((sum / (4 * 80)) * 100), 0, 100);
  return { day, seen, remaining, pool, rating, title: ratingTitle(rating) };
}
