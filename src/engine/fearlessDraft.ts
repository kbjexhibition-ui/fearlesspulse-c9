import { CHAMPIONS, CHAMPION_MAP, type Champion, type Role } from '../data/champions';
import type { OpponentProfile } from '../data/gridTeams';

export type Side = 'BLUE' | 'RED';
export type ActionType = 'BAN' | 'PICK';

export interface DraftStep {
  step: number; // 0..19
  phase: 'BAN_1' | 'PICK_1' | 'BAN_2' | 'PICK_2';
  side: Side;
  action: ActionType;
  label: string;
}

// Official Riot Games 20-step competitive draft order
export const RIOT_DRAFT_ORDER: DraftStep[] = [
  { step: 0, phase: 'BAN_1', side: 'BLUE', action: 'BAN', label: 'Blue Ban 1' },
  { step: 1, phase: 'BAN_1', side: 'RED', action: 'BAN', label: 'Red Ban 1' },
  { step: 2, phase: 'BAN_1', side: 'BLUE', action: 'BAN', label: 'Blue Ban 2' },
  { step: 3, phase: 'BAN_1', side: 'RED', action: 'BAN', label: 'Red Ban 2' },
  { step: 4, phase: 'BAN_1', side: 'BLUE', action: 'BAN', label: 'Blue Ban 3' },
  { step: 5, phase: 'BAN_1', side: 'RED', action: 'BAN', label: 'Red Ban 3' },

  { step: 6, phase: 'PICK_1', side: 'BLUE', action: 'PICK', label: 'Blue Pick 1' },
  { step: 7, phase: 'PICK_1', side: 'RED', action: 'PICK', label: 'Red Pick 1' },
  { step: 8, phase: 'PICK_1', side: 'RED', action: 'PICK', label: 'Red Pick 2' },
  { step: 9, phase: 'PICK_1', side: 'BLUE', action: 'PICK', label: 'Blue Pick 2' },
  { step: 10, phase: 'PICK_1', side: 'BLUE', action: 'PICK', label: 'Blue Pick 3' },
  { step: 11, phase: 'PICK_1', side: 'RED', action: 'PICK', label: 'Red Pick 3' },

  { step: 12, phase: 'BAN_2', side: 'RED', action: 'BAN', label: 'Red Ban 4' },
  { step: 13, phase: 'BAN_2', side: 'BLUE', action: 'BAN', label: 'Blue Ban 4' },
  { step: 14, phase: 'BAN_2', side: 'RED', action: 'BAN', label: 'Red Ban 5' },
  { step: 15, phase: 'BAN_2', side: 'BLUE', action: 'BAN', label: 'Blue Ban 5' },

  { step: 16, phase: 'PICK_2', side: 'RED', action: 'PICK', label: 'Red Pick 4' },
  { step: 17, phase: 'PICK_2', side: 'BLUE', action: 'PICK', label: 'Blue Pick 4' },
  { step: 18, phase: 'PICK_2', side: 'BLUE', action: 'PICK', label: 'Blue Pick 5' },
  { step: 19, phase: 'PICK_2', side: 'RED', action: 'PICK', label: 'Red Pick 5' },
];

export interface CompletedGameRecord {
  gameNumber: number;
  bluePicks: string[];
  redPicks: string[];
  blueBans: string[];
  redBans: string[];
  blueWinProb: number;
}

export interface SeriesDraftState {
  gameNumber: number; // 1..5 (Bo5 Hard Fearless)
  stepIndex: number; // 0..20 (20 = draft complete)
  blueBans: string[];
  redBans: string[];
  bluePicks: string[];
  redPicks: string[];
  fearlessLocked: string[]; // All picks from prior games in this Bo5
  history: CompletedGameRecord[];
}

export function createInitialSeriesState(): SeriesDraftState {
  return {
    gameNumber: 1,
    stepIndex: 0,
    blueBans: [],
    redBans: [],
    bluePicks: [],
    redPicks: [],
    fearlessLocked: [],
    history: [],
  };
}

export function getUnavailableSet(state: SeriesDraftState): Set<string> {
  return new Set([
    ...state.fearlessLocked,
    ...state.blueBans,
    ...state.redBans,
    ...state.bluePicks,
    ...state.redPicks,
  ]);
}

export function applyDraftSelection(
  state: SeriesDraftState,
  champId: string
): { nextState: SeriesDraftState; error?: string } {
  if (state.stepIndex >= RIOT_DRAFT_ORDER.length) {
    return { nextState: state, error: 'Current game draft is already complete (20/20).' };
  }
  if (!CHAMPION_MAP.has(champId)) {
    return { nextState: state, error: `Unknown champion ID: ${champId}` };
  }
  if (state.fearlessLocked.includes(champId)) {
    const name = CHAMPION_MAP.get(champId)?.name || champId;
    return {
      nextState: state,
      error: `Hard Fearless violation: ${name} was already picked in an earlier game of this Bo5.`,
    };
  }
  if (getUnavailableSet(state).has(champId)) {
    const name = CHAMPION_MAP.get(champId)?.name || champId;
    return { nextState: state, error: `${name} is already banned or picked in Game ${state.gameNumber}.` };
  }

  const cur = RIOT_DRAFT_ORDER[state.stepIndex];
  const next: SeriesDraftState = {
    ...state,
    stepIndex: state.stepIndex + 1,
    blueBans: [...state.blueBans],
    redBans: [...state.redBans],
    bluePicks: [...state.bluePicks],
    redPicks: [...state.redPicks],
  };

  if (cur.side === 'BLUE' && cur.action === 'BAN') next.blueBans.push(champId);
  if (cur.side === 'RED' && cur.action === 'BAN') next.redBans.push(champId);
  if (cur.side === 'BLUE' && cur.action === 'PICK') next.bluePicks.push(champId);
  if (cur.side === 'RED' && cur.action === 'PICK') next.redPicks.push(champId);

  return { nextState: next };
}

export function undoLastSelection(state: SeriesDraftState): SeriesDraftState {
  if (state.stepIndex === 0) return state;
  const prevStep = RIOT_DRAFT_ORDER[state.stepIndex - 1];
  const next: SeriesDraftState = {
    ...state,
    stepIndex: state.stepIndex - 1,
    blueBans: [...state.blueBans],
    redBans: [...state.redBans],
    bluePicks: [...state.bluePicks],
    redPicks: [...state.redPicks],
  };
  if (prevStep.side === 'BLUE' && prevStep.action === 'BAN') next.blueBans.pop();
  if (prevStep.side === 'RED' && prevStep.action === 'BAN') next.redBans.pop();
  if (prevStep.side === 'BLUE' && prevStep.action === 'PICK') next.bluePicks.pop();
  if (prevStep.side === 'RED' && prevStep.action === 'PICK') next.redPicks.pop();
  return next;
}

export function advanceToNextFearlessGame(
  state: SeriesDraftState,
  blueWinProb: number
): SeriesDraftState {
  if (state.gameNumber >= 5) return state;
  const locked = Array.from(new Set([...state.fearlessLocked, ...state.bluePicks, ...state.redPicks]));
  const rec: CompletedGameRecord = {
    gameNumber: state.gameNumber,
    bluePicks: [...state.bluePicks],
    redPicks: [...state.redPicks],
    blueBans: [...state.blueBans],
    redBans: [...state.redBans],
    blueWinProb,
  };
  return {
    gameNumber: state.gameNumber + 1,
    stepIndex: 0,
    blueBans: [],
    redBans: [],
    bluePicks: [],
    redPicks: [],
    fearlessLocked: locked,
    history: [...state.history, rec],
  };
}

export interface CompEvaluation {
  blueWinProb: number; // 20..80
  blueApCount: number;
  blueAdCount: number;
  redApCount: number;
  redAdCount: number;
  blueSynergyLinks: number;
  blueCounterEdges: number;
  poolExhaustionPct: number;
  remainingSTierByRole: Record<Role, number>;
}

export function evaluateDraftState(
  state: SeriesDraftState,
  opponent: OpponentProfile
): CompEvaluation {
  const blueChamps = state.bluePicks.map((id) => CHAMPION_MAP.get(id)).filter(Boolean) as Champion[];
  const redChamps = state.redPicks.map((id) => CHAMPION_MAP.get(id)).filter(Boolean) as Champion[];

  let score = 50 + (opponent.redSideWinRate < 55 ? 1.5 : -0.5);
  let blueSynergyLinks = 0;
  let blueCounterEdges = 0;

  for (const b of blueChamps) {
    score += (b.winRate - 50) * 0.55 + (b.c9Mastery - 85) * 0.12;
    for (const mate of blueChamps) {
      if (mate.id !== b.id && b.synergies.includes(mate.id)) {
        blueSynergyLinks++;
        score += 1.4;
      }
    }
    for (const r of redChamps) {
      if (b.counters.includes(r.id)) {
        blueCounterEdges++;
        score += 2.2;
      }
    }
  }

  for (const r of redChamps) {
    score -= (r.winRate - 50) * 0.5;
    if (opponent.signaturePicks.includes(r.id)) score -= 2.0;
    for (const b of blueChamps) {
      if (r.counters.includes(b.id)) score -= 2.1;
    }
  }

  const blueApCount = blueChamps.filter((c) => c.damage === 'AP' || c.damage === 'MIXED').length;
  const blueAdCount = blueChamps.filter((c) => c.damage === 'AD' || c.damage === 'MIXED').length;
  const redApCount = redChamps.filter((c) => c.damage === 'AP' || c.damage === 'MIXED').length;
  const redAdCount = redChamps.filter((c) => c.damage === 'AD' || c.damage === 'MIXED').length;

  // Damage balance bonus/penalty when >= 4 picks
  if (blueChamps.length >= 4 && blueApCount >= 1 && blueAdCount >= 2) score += 2.0;
  if (blueChamps.length >= 4 && (blueApCount === 0 || blueAdCount === 0)) score -= 3.5;

  const unavailable = getUnavailableSet(state);
  const roles: Role[] = ['TOP', 'JUNGLE', 'MID', 'BOT', 'SUPPORT'];
  const remainingSTierByRole = { TOP: 0, JUNGLE: 0, MID: 0, BOT: 0, SUPPORT: 0 } as Record<Role, number>;
  for (const r of roles) {
    remainingSTierByRole[r] = CHAMPIONS.filter((c) => c.role === r && c.tier === 'S' && !unavailable.has(c.id)).length;
  }

  const poolExhaustionPct = Math.round((state.fearlessLocked.length / CHAMPIONS.length) * 100);
  const clamped = Math.max(22, Math.min(78, Math.round(score * 10) / 10));

  return {
    blueWinProb: clamped,
    blueApCount,
    blueAdCount,
    redApCount,
    redAdCount,
    blueSynergyLinks: Math.floor(blueSynergyLinks / 2),
    blueCounterEdges,
    poolExhaustionPct,
    remainingSTierByRole,
  };
}

export interface DraftRecommendation {
  champion: Champion;
  score: number;
  winDelta: string;
  reason: string;
}

export function getDraftRecommendations(
  state: SeriesDraftState,
  opponent: OpponentProfile,
  limit = 4
): DraftRecommendation[] {
  if (state.stepIndex >= RIOT_DRAFT_ORDER.length) return [];
  const step = RIOT_DRAFT_ORDER[state.stepIndex];
  const unavailable = getUnavailableSet(state);
  const candidates = CHAMPIONS.filter((c) => !unavailable.has(c.id));

  const allyIds = step.side === 'BLUE' ? state.bluePicks : state.redPicks;
  const enemyIds = step.side === 'BLUE' ? state.redPicks : state.bluePicks;
  const allyRoles = new Set(allyIds.map((id) => CHAMPION_MAP.get(id)?.role).filter(Boolean));

  const scored = candidates.map((c) => {
    let pts = c.proPresence * 0.45 + (c.tier === 'S' ? 22 : c.tier === 'A' ? 12 : 4);
    const reasons: string[] = [];

    if (step.action === 'BAN') {
      if (step.side === 'BLUE' && opponent.signaturePicks.includes(c.id)) {
        pts += 28;
        reasons.push(`${opponent.tag} signature comfort`);
      }
      if (step.side === 'BLUE' && opponent.priorityBansAgainst.includes(c.id)) {
        pts += 16;
        reasons.push('High GRID ban priority');
      }
      if (step.side === 'RED' && c.c9Mastery >= 91) {
        pts += 24;
        reasons.push(`Denies C9 ${c.c9Mastery}% mastery`);
      }
      for (const allyId of allyIds) {
        if (c.counters.includes(allyId)) {
          pts += 15;
          reasons.push(`Protects ${CHAMPION_MAP.get(allyId)?.name}`);
        }
      }
    } else {
      // PICK
      if (allyRoles.has(c.role)) {
        pts -= 40; // avoid duplicate roles unless flex
      } else {
        pts += 14;
      }
      if (step.side === 'BLUE' && c.c9Mastery >= 90) {
        pts += 15;
        reasons.push(`C9 ${c.c9Mastery}% mastery`);
      }
      if (step.side === 'RED' && opponent.signaturePicks.includes(c.id)) {
        pts += 22;
        reasons.push(`${opponent.tag} comfort pick`);
      }
      for (const allyId of allyIds) {
        if (c.synergies.includes(allyId)) {
          pts += 16;
          reasons.push(`Synergy w/ ${CHAMPION_MAP.get(allyId)?.name}`);
        }
      }
      for (const enemyId of enemyIds) {
        if (c.counters.includes(enemyId)) {
          pts += 18;
          reasons.push(`Counters ${CHAMPION_MAP.get(enemyId)?.name}`);
        }
      }
      if (state.gameNumber >= 3 && c.tier === 'S') {
        pts += 12;
        reasons.push(`Scarce Game ${state.gameNumber} S-tier`);
      }
    }

    const finalScore = Math.max(10, Math.min(99, Math.round(pts)));
    const deltaVal = ((finalScore - 62) / 14).toFixed(1);
    return {
      champion: c,
      score: finalScore,
      winDelta: `${Number(deltaVal) >= 0 ? '+' : ''}${deltaVal}%`,
      reason: reasons.slice(0, 2).join(' · ') || `${c.tier}-tier ${c.style} (${c.proPresence}% pres.)`,
    };
  });

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}
