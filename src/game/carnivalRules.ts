export const BELL_TOSS_POINTS = 20;
export const BELL_BREAK_SCORE = 100;

// Kid tantrum choreography timings (seconds after reaching score 100)
export const KID_CRY_END = 1.9;
export const KID_PUNCH_AT = 2.75;
export const KID_FLEE_START = 3.15;
export const KID_FLEE_END = 8.2;

export type KidPhase = 'idle' | 'cheer' | 'crying' | 'punching' | 'fleeing' | 'gone';

export interface BellThrowResolution {
  nextScore: number;
  justBroke: boolean;
  broken: boolean;
}

export function resolveBellTossThrow(
  currentScore: number,
  alreadyBroken: boolean,
): BellThrowResolution {
  if (alreadyBroken) {
    return {
      nextScore: Math.max(BELL_BREAK_SCORE, currentScore),
      justBroke: false,
      broken: true,
    };
  }
  const nextScore = Math.min(BELL_BREAK_SCORE, Math.max(0, currentScore) + BELL_TOSS_POINTS);
  const justBroke = nextScore >= BELL_BREAK_SCORE;
  return {
    nextScore,
    justBroke,
    broken: justBroke,
  };
}

export function getKidPhaseAtElapsed(
  bellBroken: boolean,
  elapsedAfterBreak: number,
  cheerTimer: number,
): KidPhase {
  if (!bellBroken) {
    return cheerTimer > 0 ? 'cheer' : 'idle';
  }
  if (elapsedAfterBreak < KID_CRY_END) return 'crying';
  if (elapsedAfterBreak < KID_FLEE_START) return 'punching';
  if (elapsedAfterBreak < KID_FLEE_END) return 'fleeing';
  return 'gone';
}

export function computeBellHitDamageFactor(score: number): number {
  return Math.max(0, Math.min(1, score / BELL_BREAK_SCORE));
}
