export type Skill = 1 | 2 | 3 | 4 | 5;
export type Verdict = 'steal' | 'bargain' | 'fair' | 'pricey' | 'ripoff';
export type Decision = 'keep' | 'toss';
export type Phase = 'start' | 'play' | 'ending' | 'report';

export interface Resume {
  id: number;
  name: string; // alias, e.g. "Marlene K."
  role: string; // past job, one line
  summary: string; // one-sentence bio/summary
  skill: Skill; // 1 to 5
  rate: number; // day rate in dollars
  fair: number; // hidden market rate for that skill, only used for the verdict
  sealed?: boolean; // rare high-skill dossier wrapped in a pull-string cover page
}

export interface KeptRecruit extends Resume {
  verdict: Verdict;
  score: number;
}

export interface ShiftReport {
  day: number;
  seen: number;
  remaining: number; // unreviewed resumes left in the folder for tomorrow
  pool: KeptRecruit[]; // exactly the people the player kept
  rating: number; // 0 to 100
  title: string;
  // GAME ADAPTATION (8 Dec 2026, Hiring Pile v2 merge): the actual
  // unreviewed resumes, so the engine can persist the pile in the
  // store and carry it into tomorrow. The standalone build only
  // reported the count; the game needs the sheets themselves.
  remainingPile?: Resume[];
}
