export type Role = 'TOP' | 'JUNGLE' | 'MID' | 'BOT' | 'SUPPORT';
export type DamageType = 'AD' | 'AP' | 'MIXED';
export type CompStyle = 'Engage' | 'Poke' | 'Scaling' | 'Pick' | 'Split';

export interface Champion {
  id: string;
  name: string;
  role: Role;
  flexRoles?: Role[];
  tier: 'S' | 'A' | 'B';
  damage: DamageType;
  style: CompStyle;
  proPresence: number; // %
  winRate: number; // %
  c9Mastery: number; // 0-100
  counters: string[];
  synergies: string[];
}

export const CHAMPIONS: Champion[] = [
  // TOP (10)
  { id: 'rumble', name: 'Rumble', role: 'TOP', tier: 'S', damage: 'AP', style: 'Engage', proPresence: 82, winRate: 54.2, c9Mastery: 92, counters: ['ksante', 'gnar'], synergies: ['jarvaniv', 'sejuani', 'ori'] },
  { id: 'ksante', name: "K'Sante", role: 'TOP', tier: 'S', damage: 'AD', style: 'Engage', proPresence: 79, winRate: 52.8, c9Mastery: 90, counters: ['jayce', 'jax'], synergies: ['azir', 'jinx', 'vi'] },
  { id: 'ambessa', name: 'Ambessa', role: 'TOP', tier: 'S', damage: 'AD', style: 'Engage', proPresence: 74, winRate: 53.5, c9Mastery: 88, counters: ['gnar', 'aatrox'], synergies: ['orianna', 'maokai', 'kaisa'] },
  { id: 'gnar', name: 'Gnar', role: 'TOP', tier: 'A', damage: 'AD', style: 'Split', proPresence: 64, winRate: 51.4, c9Mastery: 89, counters: ['ksante', 'ornn'], synergies: ['sejuani', 'taliyah'] },
  { id: 'jayce', name: 'Jayce', role: 'TOP', flexRoles: ['MID'], tier: 'A', damage: 'AD', style: 'Poke', proPresence: 61, winRate: 50.9, c9Mastery: 84, counters: ['rumble', 'renekton'], synergies: ['nidalee', 'ezreal', 'maokai'] },
  { id: 'jax', name: 'Jax', role: 'TOP', tier: 'A', damage: 'MIXED', style: 'Split', proPresence: 58, winRate: 51.7, c9Mastery: 86, counters: ['camille', 'gnar'], synergies: ['taliyah', 'rakan'] },
  { id: 'renekton', name: 'Renekton', role: 'TOP', tier: 'A', damage: 'AD', style: 'Pick', proPresence: 55, winRate: 50.5, c9Mastery: 87, counters: ['jax', 'ambessa'], synergies: ['nidalee', 'taliyah', 'sejuani'] },
  { id: 'ornn', name: 'Ornn', role: 'TOP', tier: 'A', damage: 'AP', style: 'Scaling', proPresence: 51, winRate: 52.1, c9Mastery: 83, counters: ['jayce', 'rumble'], synergies: ['jinx', 'azir', 'varus'] },
  { id: 'aatrox', name: 'Aatrox', role: 'TOP', tier: 'B', damage: 'AD', style: 'Engage', proPresence: 44, winRate: 49.8, c9Mastery: 81, counters: ['gnar', 'ornn'], synergies: ['maokai', 'rakan'] },
  { id: 'camille', name: 'Camille', role: 'TOP', tier: 'B', damage: 'AD', style: 'Pick', proPresence: 41, winRate: 50.2, c9Mastery: 80, counters: ['jayce', 'rumble'], synergies: ['galio', 'vi', 'taliyah'] },

  // JUNGLE (10)
  { id: 'vi', name: 'Vi', role: 'JUNGLE', tier: 'S', damage: 'AD', style: 'Pick', proPresence: 85, winRate: 53.9, c9Mastery: 95, counters: ['sejuani', 'nidalee'], synergies: ['ahri', 'taliyah', 'kaisa'] },
  { id: 'sejuani', name: 'Sejuani', role: 'JUNGLE', tier: 'S', damage: 'AP', style: 'Engage', proPresence: 80, winRate: 53.1, c9Mastery: 91, counters: ['vi', 'xin'], synergies: ['yone', 'renekton', 'gnar'] },
  { id: 'maokai', name: 'Maokai', role: 'JUNGLE', flexRoles: ['SUPPORT'], tier: 'S', damage: 'AP', style: 'Engage', proPresence: 76, winRate: 52.6, c9Mastery: 90, counters: ['nidalee', 'viego'], synergies: ['jayce', 'varus', 'rumble'] },
  { id: 'skarn', name: 'Skarner', role: 'JUNGLE', tier: 'S', damage: 'AD', style: 'Engage', proPresence: 73, winRate: 54.0, c9Mastery: 88, counters: ['viego', 'lee'], synergies: ['orianna', 'azir', 'jinx'] },
  { id: 'xin', name: 'Xin Zhao', role: 'JUNGLE', tier: 'A', damage: 'AD', style: 'Engage', proPresence: 62, winRate: 51.8, c9Mastery: 92, counters: ['nidalee', 'maokai'], synergies: ['orianna', 'ahri', 'kalista'] },
  { id: 'nidalee', name: 'Nidalee', role: 'JUNGLE', tier: 'A', damage: 'AP', style: 'Poke', proPresence: 57, winRate: 51.3, c9Mastery: 89, counters: ['sejuani', 'skarn'], synergies: ['renekton', 'jayce', 'varus'] },
  { id: 'viego', name: 'Viego', role: 'JUNGLE', tier: 'A', damage: 'AD', style: 'Pick', proPresence: 54, winRate: 50.9, c9Mastery: 87, counters: ['maokai', 'jarvaniv'], synergies: ['galio', 'nautilus', 'ahri'] },
  { id: 'jarvaniv', name: 'Jarvan IV', role: 'JUNGLE', tier: 'A', damage: 'AD', style: 'Engage', proPresence: 50, winRate: 51.0, c9Mastery: 88, counters: ['nidalee', 'viego'], synergies: ['rumble', 'orianna', 'kaisa'] },
  { id: 'lee', name: 'Lee Sin', role: 'JUNGLE', tier: 'B', damage: 'AD', style: 'Pick', proPresence: 45, winRate: 49.6, c9Mastery: 93, counters: ['nidalee', 'xin'], synergies: ['leblanc', 'syndra', 'kalista'] },
  { id: 'zyra', name: 'Zyra', role: 'JUNGLE', tier: 'B', damage: 'AP', style: 'Poke', proPresence: 42, winRate: 50.7, c9Mastery: 82, counters: ['sejuani', 'skarn'], synergies: ['varus', 'ezreal', 'jayce'] },

  // MID (10)
  { id: 'azir', name: 'Azir', role: 'MID', tier: 'S', damage: 'AP', style: 'Scaling', proPresence: 86, winRate: 53.7, c9Mastery: 93, counters: ['orianna', 'taliyah'], synergies: ['ksante', 'skarn', 'rell'] },
  { id: 'orianna', name: 'Orianna', role: 'MID', tier: 'S', damage: 'AP', style: 'Scaling', proPresence: 81, winRate: 52.9, c9Mastery: 91, counters: ['ahri', 'syndra'], synergies: ['jarvaniv', 'xin', 'ambessa'] },
  { id: 'taliyah', name: 'Taliyah', role: 'MID', tier: 'S', damage: 'AP', style: 'Pick', proPresence: 77, winRate: 53.4, c9Mastery: 90, counters: ['yone', 'leblanc'], synergies: ['vi', 'renekton', 'gnar'] },
  { id: 'yone', name: 'Yone', role: 'MID', flexRoles: ['TOP'], tier: 'S', damage: 'MIXED', style: 'Engage', proPresence: 74, winRate: 52.5, c9Mastery: 88, counters: ['azir', 'syndra'], synergies: ['sejuani', 'maokai', 'rell'] },
  { id: 'ahri', name: 'Ahri', role: 'MID', tier: 'A', damage: 'AP', style: 'Pick', proPresence: 68, winRate: 51.6, c9Mastery: 92, counters: ['taliyah', 'syndra'], synergies: ['vi', 'xin', 'viego'] },
  { id: 'syndra', name: 'Syndra', role: 'MID', tier: 'A', damage: 'AP', style: 'Pick', proPresence: 59, winRate: 51.1, c9Mastery: 87, counters: ['azir', 'orianna'], synergies: ['lee', 'vi', 'nautilus'] },
  { id: 'aurora', name: 'Aurora', role: 'MID', flexRoles: ['TOP'], tier: 'A', damage: 'AP', style: 'Engage', proPresence: 63, winRate: 52.2, c9Mastery: 85, counters: ['orianna', 'galio'], synergies: ['jarvaniv', 'rumble', 'kaisa'] },
  { id: 'galio', name: 'Galio', role: 'MID', tier: 'A', damage: 'AP', style: 'Engage', proPresence: 52, winRate: 51.9, c9Mastery: 84, counters: ['aurora', 'leblanc'], synergies: ['camille', 'vi', 'viego'] },
  { id: 'leblanc', name: 'LeBlanc', role: 'MID', tier: 'B', damage: 'AP', style: 'Pick', proPresence: 46, winRate: 50.3, c9Mastery: 86, counters: ['azir', 'syndra'], synergies: ['lee', 'vi', 'maokai'] },
  { id: 'corki', name: 'Corki', role: 'MID', flexRoles: ['BOT'], tier: 'B', damage: 'MIXED', style: 'Poke', proPresence: 49, winRate: 50.8, c9Mastery: 84, counters: ['galio', 'ahri'], synergies: ['sejuani', 'maokai', 'braum'] },

  // BOT (10)
  { id: 'varus', name: 'Varus', role: 'BOT', tier: 'S', damage: 'MIXED', style: 'Poke', proPresence: 84, winRate: 53.6, c9Mastery: 92, counters: ['kalista', 'ezreal'], synergies: ['maokai', 'zyra', 'renata'] },
  { id: 'kalista', name: 'Kalista', role: 'BOT', tier: 'S', damage: 'AD', style: 'Pick', proPresence: 80, winRate: 53.2, c9Mastery: 90, counters: ['jinx', 'kaisa'], synergies: ['renata', 'nautilus', 'xin'] },
  { id: 'kaisa', name: "Kai'Sa", role: 'BOT', tier: 'S', damage: 'MIXED', style: 'Engage', proPresence: 76, winRate: 52.4, c9Mastery: 94, counters: ['ezreal', 'varus'], synergies: ['nautilus', 'rell', 'vi'] },
  { id: 'ezreal', name: 'Ezreal', role: 'BOT', tier: 'A', damage: 'AD', style: 'Poke', proPresence: 67, winRate: 51.5, c9Mastery: 91, counters: ['jinx', 'zeri'], synergies: ['karma', 'jayce', 'zyra'] },
  { id: 'jinx', name: 'Jinx', role: 'BOT', tier: 'A', damage: 'AD', style: 'Scaling', proPresence: 64, winRate: 52.3, c9Mastery: 90, counters: ['kaisa', 'ashe'], synergies: ['thresh', 'braum', 'ornn'] },
  { id: 'ashe', name: 'Ashe', role: 'BOT', tier: 'A', damage: 'AD', style: 'Pick', proPresence: 62, winRate: 51.8, c9Mastery: 89, counters: ['kalista', 'zeri'], synergies: ['braum', 'nautilus', 'sejuani'] },
  { id: 'zeri', name: 'Zeri', role: 'BOT', tier: 'A', damage: 'AD', style: 'Scaling', proPresence: 56, winRate: 51.1, c9Mastery: 88, counters: ['kaisa', 'jinx'], synergies: ['rakan', 'lulu', 'sejuani'] },
  { id: 'xayah', name: 'Xayah', role: 'BOT', tier: 'A', damage: 'AD', style: 'Scaling', proPresence: 53, winRate: 51.0, c9Mastery: 89, counters: ['kaisa', 'vi'], synergies: ['rakan', 'maokai', 'azir'] },
  { id: 'ziggs', name: 'Ziggs', role: 'BOT', tier: 'B', damage: 'AP', style: 'Poke', proPresence: 47, winRate: 51.4, c9Mastery: 83, counters: ['kalista', 'jinx'], synergies: ['jayce', 'ksante', 'leona'] },
  { id: 'caitlyn', name: 'Caitlyn', role: 'BOT', tier: 'B', damage: 'AD', style: 'Poke', proPresence: 44, winRate: 50.6, c9Mastery: 86, counters: ['kaisa', 'xayah'], synergies: ['karma', 'lux', 'maokai'] },

  // SUPPORT (10)
  { id: 'rell', name: 'Rell', role: 'SUPPORT', tier: 'S', damage: 'AP', style: 'Engage', proPresence: 85, winRate: 53.8, c9Mastery: 92, counters: ['nautilus', 'leona'], synergies: ['kaisa', 'azir', 'yone'] },
  { id: 'nautilus', name: 'Nautilus', role: 'SUPPORT', tier: 'S', damage: 'AP', style: 'Pick', proPresence: 81, winRate: 52.7, c9Mastery: 93, counters: ['karma', 'lulu'], synergies: ['kaisa', 'kalista', 'syndra'] },
  { id: 'rakan', name: 'Rakan', role: 'SUPPORT', tier: 'S', damage: 'AP', style: 'Engage', proPresence: 75, winRate: 53.1, c9Mastery: 94, counters: ['leona', 'braum'], synergies: ['xayah', 'zeri', 'jax'] },
  { id: 'renata', name: 'Renata Glasc', role: 'SUPPORT', tier: 'S', damage: 'AP', style: 'Scaling', proPresence: 71, winRate: 53.4, c9Mastery: 89, counters: ['rell', 'nautilus'], synergies: ['kalista', 'varus', 'jinx'] },
  { id: 'braum', name: 'Braum', role: 'SUPPORT', tier: 'A', damage: 'AP', style: 'Scaling', proPresence: 64, winRate: 52.0, c9Mastery: 90, counters: ['nautilus', 'ornn'], synergies: ['ashe', 'jinx', 'corki'] },
  { id: 'leona', name: 'Leona', role: 'SUPPORT', tier: 'A', damage: 'AP', style: 'Engage', proPresence: 61, winRate: 51.2, c9Mastery: 88, counters: ['karma', 'renata'], synergies: ['ziggs', 'kaisa', 'varus'] },
  { id: 'alistar', name: 'Alistar', role: 'SUPPORT', tier: 'A', damage: 'AP', style: 'Engage', proPresence: 58, winRate: 51.5, c9Mastery: 91, counters: ['rell', 'leona'], synergies: ['kaisa', 'orianna', 'taliyah'] },
  { id: 'karma', name: 'Karma', role: 'SUPPORT', tier: 'A', damage: 'AP', style: 'Poke', proPresence: 54, winRate: 50.9, c9Mastery: 86, counters: ['braum', 'alistar'], synergies: ['ezreal', 'caitlyn', 'varus'] },
  { id: 'thresh', name: 'Thresh', role: 'SUPPORT', tier: 'B', damage: 'AP', style: 'Pick', proPresence: 47, winRate: 50.4, c9Mastery: 90, counters: ['leona', 'alistar'], synergies: ['jinx', 'varus', 'aphelios'] },
  { id: 'lulu', name: 'Lulu', role: 'SUPPORT', tier: 'B', damage: 'AP', style: 'Scaling', proPresence: 43, winRate: 51.1, c9Mastery: 85, counters: ['rakan', 'vi'], synergies: ['zeri', 'jinx', 'kaisa'] },
];

export const CHAMPION_MAP = new Map<string, Champion>(CHAMPIONS.map((c) => [c.id, c]));
