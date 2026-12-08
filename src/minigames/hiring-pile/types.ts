export type Skill = 1 | 2 | 3 | 4 | 5;
export type Verdict = 'steal' | 'bargain' | 'fair' | 'pricey' | 'ripoff';
export type Decision = 'keep' | 'toss';
export type Phase = 'start' | 'play' | 'ending' | 'report';

export interface Resume {
  id: number;
  name: string; // alias, e.g. "Marlene K."
  role: string; // past job, one line
  skill: Skill; // 1 to 5
  rate: number; // day rate in dollars
  fair: number; // hidden market rate for that skill, only used for the verdict
}

export interface KeptRecruit extends Resume {
  verdict: Verdict;
  score: number;
}

export interface ShiftReport {
  seen: number;
  pool: KeptRecruit[]; // exactly the people the player kept
  rating: number; // 0 to 100
  title: string;
}
