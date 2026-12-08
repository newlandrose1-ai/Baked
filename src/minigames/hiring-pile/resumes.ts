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

/** One factory per shift so names don't repeat within a pile. */
export function createResumeFactory() {
  const used = new Set<string>();
  let counter = 0;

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
      return { id: counter, name: uniqueName(), role: pick(ROLES), skill, rate, fair: fairRate(skill) };
    },
  };
}

export function verdictFor(r: Resume): Verdict {
  const m = r.rate / r.fair;
  return m <= 0.5 ? 'steal' : m <= 0.85 ? 'bargain' : m <= 1.15 ? 'fair' : m <= 1.5 ? 'pricey' : 'ripoff';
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

export function buildReport(kept: Resume[], seen: number): ShiftReport {
  const pool: KeptRecruit[] = kept.map((r) => ({
    ...r,
    verdict: verdictFor(r),
    score: r.skill * 12 + clamp((r.fair - r.rate) / r.fair, -1, 0.7) * 50,
  }));
  const sum = pool.reduce((s, p) => s + p.score, 0);
  const rating = clamp(Math.round((sum / (4 * 80)) * 100), 0, 100);
  return { seen, pool, rating, title: ratingTitle(rating) };
}
