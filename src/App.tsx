import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Database,
  Download,
  FastForward,
  Lock,
  Moon,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Sun,
  Swords,
  Target,
  Undo2,
  Upload,
} from 'lucide-react';
import { CHAMPIONS, CHAMPION_MAP, type Role } from './data/champions';
import {
  BUILTIN_GRID_TEAMS,
  GRID_GRAPHQL_QUERY,
  parseGridJsonDump,
  type OpponentProfile,
} from './data/gridTeams';
import {
  RIOT_DRAFT_ORDER,
  advanceToNextFearlessGame,
  applyDraftSelection,
  createInitialSeriesState,
  evaluateDraftState,
  getDraftRecommendations,
  getUnavailableSet,
  undoLastSelection,
  type SeriesDraftState,
} from './engine/fearlessDraft';

const ROLES: Array<'ALL' | Role> = ['ALL', 'TOP', 'JUNGLE', 'MID', 'BOT', 'SUPPORT'];

function LiquidCapsuleChart({
  items,
  accent = 'coral',
  heightClass = 'h-[140px]',
}: {
  items: Array<{ label: string; value: number; max: number; display: string; sub?: string }>;
  accent?: 'cyan' | 'coral';
  heightClass?: string;
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  return (
    <div className="pt-8 pb-1">
      <div className="grid gap-3 items-end" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((it, idx) => {
          const pct = Math.max(12, Math.min(100, Math.round((it.value / Math.max(1, it.max)) * 100)));
          const isHot = activeIdx === idx;
          const barCls = accent === 'cyan' ? 'liquid-cyan' : 'liquid-coral';
          return (
            <div
              key={it.label}
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
              onClick={() => setActiveIdx(isHot ? null : idx)}
              className="flex flex-col items-center gap-2.5 cursor-pointer relative group"
            >
              <div
                className={`absolute -top-8 z-10 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold whitespace-nowrap transition-all duration-200 ${
                  isHot
                    ? 'opacity-100 translate-y-0 scale-100 bg-[#0F131A] text-white shadow-lg border border-white/10'
                    : 'opacity-0 translate-y-1 scale-95 pointer-events-none'
                }`}
              >
                {it.display}
              </div>

              <div className={`w-full max-w-[40px] ${heightClass} rounded-full neu-inset p-1.5 flex items-end overflow-hidden`}>
                <div
                  className={`w-full liquid-bar-fill ${barCls} ${isHot ? 'brightness-110 scale-x-105' : ''}`}
                  style={{ height: `${pct}%` }}
                />
              </div>

              <div className="text-center">
                <div className="text-xs font-mono font-bold tracking-tight">{it.label}</div>
                {it.sub && <div className="text-[11px] opacity-60 font-mono">{it.sub}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LiquidHorizontalBar({ label, pct, accent = 'cyan' }: { label: string; pct: number; accent?: 'cyan' | 'coral' | 'emerald' }) {
  const cls = accent === 'cyan' ? 'liquid-cyan' : accent === 'coral' ? 'liquid-coral' : 'liquid-emerald';
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs font-semibold">
        <span className="opacity-80">{label}</span>
        <span className="font-mono font-bold">{pct.toFixed(1)}%</span>
      </div>
      <div className="h-4 rounded-full neu-inset p-0.5 overflow-hidden">
        <div className={`h-full rounded-full ${cls} transition-all duration-500`} style={{ width: `${Math.min(100, Math.max(8, pct))}%` }} />
      </div>
    </div>
  );
}

function LiquidWinGauge({ value, opponentTag }: { value: number; opponentTag: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = 64;
  const arcLen = Math.PI * r;
  const dash = (clamped / 100) * arcLen;
  const isAdv = value >= 50;

  return (
    <div className="flex flex-col items-center">
      <svg width="184" height="106" viewBox="0 0 184 106">
        <defs>
          <linearGradient id="liqCyan" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#5CE1FF" />
            <stop offset="100%" stopColor="#0072CE" />
          </linearGradient>
          <linearGradient id="liqCoral" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FF9366" />
            <stop offset="100%" stopColor="#E11D48" />
          </linearGradient>
        </defs>
        <path
          d="M 24 88 A 64 64 0 0 1 160 88"
          fill="none"
          stroke="rgba(148,163,184,0.16)"
          strokeWidth="14"
          strokeLinecap="round"
        />
        <path
          d="M 24 88 A 64 64 0 0 1 160 88"
          fill="none"
          stroke={isAdv ? 'url(#liqCyan)' : 'url(#liqCoral)'}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${arcLen}`}
        />
        <text x="92" y="70" textAnchor="middle" fill="currentColor" fontSize="28" fontWeight="800">
          {value.toFixed(1)}%
        </text>
        <text x="92" y="90" textAnchor="middle" fill="#64748B" fontSize="10" fontWeight="700" letterSpacing="1.2">
          CLOUD9 WIN PROB
        </text>
      </svg>
      <div className="flex items-center gap-3 text-xs font-mono opacity-80">
        <span className="text-[#00AEEF] font-bold">C9 {value.toFixed(1)}%</span>
        <span>·</span>
        <span className="text-[#FF5E3A] font-bold">
          {opponentTag} {(100 - value).toFixed(1)}%
        </span>
      </div>
    </div>
  );
}

export default function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [nav, setNav] = useState<'draft' | 'scouting' | 'grid'>('draft');
  const [teams, setTeams] = useState<OpponentProfile[]>(BUILTIN_GRID_TEAMS);
  const [opponentId, setOpponentId] = useState<string>(BUILTIN_GRID_TEAMS[0].id);
  const [dataSourceLabel, setDataSourceLabel] = useState<string>('Built-in Pro Series Dataset (GRID Schema)');

  const [series, setSeries] = useState<SeriesDraftState>(createInitialSeriesState);
  const [roleFilter, setRoleFilter] = useState<'ALL' | Role>('ALL');
  const [search, setSearch] = useState('');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [gridApiKey, setGridApiKey] = useState('');
  const [gridStatus, setGridStatus] = useState<string>('Ready — Load a GRID JSON series dump or enter your GRID API key.');
  const fileRef = useRef<HTMLInputElement>(null);

  const opponent = useMemo(() => teams.find((t) => t.id === opponentId) || teams[0], [teams, opponentId]);
  const evalMetrics = useMemo(() => evaluateDraftState(series, opponent), [series, opponent]);
  const recommendations = useMemo(() => getDraftRecommendations(series, opponent, 4), [series, opponent]);
  const unavailable = useMemo(() => getUnavailableSet(series), [series]);
  const currentStep = series.stepIndex < RIOT_DRAFT_ORDER.length ? RIOT_DRAFT_ORDER[series.stepIndex] : null;

  const filteredChampions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CHAMPIONS.filter((c) => {
      if (roleFilter !== 'ALL' && c.role !== roleFilter && !(c.flexRoles || []).includes(roleFilter)) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.role.toLowerCase().includes(q) && !c.style.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [roleFilter, search]);

  const roleLiquidItems = useMemo(
    () =>
      (['TOP', 'JUNGLE', 'MID', 'BOT', 'SUPPORT'] as Role[]).map((r) => {
        const cnt = evalMetrics.remainingSTierByRole[r];
        return {
          label: r.slice(0, 3),
          value: cnt,
          max: 4,
          display: `${cnt} S-Tier left`,
          sub: `${cnt}/4`,
        };
      }),
    [evalMetrics]
  );

  const goldLiquidItems = useMemo(
    () =>
      opponent.goldDiffAt15.map((g, idx) => ({
        label: `G${idx + 1}`,
        value: Math.abs(g),
        max: 3000,
        display: `${g >= 0 ? '+' : ''}${g}g @15m`,
        sub: g >= 0 ? `+${(g / 1000).toFixed(1)}k` : `${(g / 1000).toFixed(1)}k`,
      })),
    [opponent]
  );

  const handleSelectChampion = (champId: string) => {
    const { nextState, error } = applyDraftSelection(series, champId);
    if (error) {
      setErrorBanner(error);
      return;
    }
    setErrorBanner(null);
    setSeries(nextState);
  };

  const handleAutoStep = () => {
    if (!currentStep || recommendations.length === 0) return;
    handleSelectChampion(recommendations[0].champion.id);
  };

  const handleSimulateRemainingGame = () => {
    let cur = series;
    while (cur.stepIndex < RIOT_DRAFT_ORDER.length) {
      const recs = getDraftRecommendations(cur, opponent, 1);
      if (!recs.length) break;
      const res = applyDraftSelection(cur, recs[0].champion.id);
      if (res.error) break;
      cur = res.nextState;
    }
    setErrorBanner(null);
    setSeries(cur);
  };

  const handleNextGame = () => {
    if (series.stepIndex < RIOT_DRAFT_ORDER.length) {
      setErrorBanner('Complete all 20 draft steps (or click Auto-Fill) before advancing to the next Fearless game.');
      return;
    }
    setErrorBanner(null);
    setSeries(advanceToNextFearlessGame(series, evalMetrics.blueWinProb));
  };

  const handleExportBrief = () => {
    const lines = [
      `# FearlessPulse C9 — Series Coaching Brief (Cloud9 vs ${opponent.name})`,
      `- **Data Source**: ${dataSourceLabel}`,
      `- **Current Game**: Bo5 Game ${series.gameNumber} (${series.stepIndex}/20 steps)`,
      `- **Predicted Blue (C9) Win Probability**: ${evalMetrics.blueWinProb.toFixed(1)}%`,
      `- **Fearless Locked Pool**: ${series.fearlessLocked.length} champions (${evalMetrics.poolExhaustionPct}% exhausted)`,
      '',
      `## Game ${series.gameNumber} Draft`,
      `- **C9 (Blue) Bans**: ${series.blueBans.map((id) => CHAMPION_MAP.get(id)?.name || id).join(', ') || 'None'}`,
      `- **${opponent.tag} (Red) Bans**: ${series.redBans.map((id) => CHAMPION_MAP.get(id)?.name || id).join(', ') || 'None'}`,
      `- **C9 (Blue) Picks**: ${series.bluePicks.map((id) => CHAMPION_MAP.get(id)?.name || id).join(', ') || 'None'}`,
      `- **${opponent.tag} (Red) Picks**: ${series.redPicks.map((id) => CHAMPION_MAP.get(id)?.name || id).join(', ') || 'None'}`,
      '',
      `## Opponent Scouting (${opponent.name})`,
      `- **Macro Tendency**: ${opponent.macroTendency}`,
      `- **Fearless Weakness**: ${opponent.fearlessWeakness}`,
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/markdown' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `fearlesspulse-c9-vs-${opponent.tag.toLowerCase()}-g${series.gameNumber}.md`;
    a.click();
  };

  const handleGridFileUpload = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const f = ev.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseGridJsonDump(String(reader.result || ''));
      if (!parsed) {
        setGridStatus('Invalid JSON file. Expected GRID series/team profile JSON.');
        return;
      }
      setTeams((prev) => [parsed, ...prev]);
      setOpponentId(parsed.id);
      setDataSourceLabel(`Imported GRID JSON (${f.name})`);
      setGridStatus(`Loaded "${parsed.name}" (${parsed.seriesSampled} series) from ${f.name}.`);
      setNav('scouting');
    };
    reader.readAsText(f);
  };

  const handleTestGridQuery = async () => {
    if (!gridApiKey.trim()) {
      setGridStatus('Enter a GRID API key to query https://api-op.grid.gg/central-data/graphql live, or upload a GRID JSON dump.');
      return;
    }
    setGridStatus('Querying GRID Central Data GraphQL endpoint...');
    try {
      const res = await fetch('https://api-op.grid.gg/central-data/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': gridApiKey.trim() },
        body: JSON.stringify({ query: GRID_GRAPHQL_QUERY, variables: { teamId: '47351', first: 5 } }),
      });
      if (!res.ok) {
        setGridStatus(`GRID API returned HTTP ${res.status}. Verify key permissions or use JSON file import.`);
        return;
      }
      const json = await res.json();
      const count = json?.data?.allSeries?.edges?.length ?? 0;
      setDataSourceLabel(`Live GRID Central Data API (${count} series)`);
      setGridStatus(`Connected to GRID Central Data GraphQL — fetched ${count} recent LoL esports series.`);
    } catch (e: any) {
      setGridStatus(`GRID request blocked or unavailable (${e?.message || 'CORS/network'}). Upload a local GRID JSON dump instead.`);
    }
  };

  return (
    <div className={`${darkMode ? 'theme-dark' : 'theme-light'} neu-canvas min-h-screen w-full p-4 md:p-5 flex flex-col gap-4`}>
      {/* Top Full-Bleed Header Pill */}
      <header className="neu-card px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-2xl liquid-cyan flex items-center justify-center text-white font-black text-sm tracking-tight">
            C9
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg font-extrabold tracking-tight">FearlessPulse</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#00AEEF]/15 text-[#00AEEF]">
                Bo5 · GAME {series.gameNumber}/5
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#FF5E3A]/15 text-[#FF5E3A]">
                <Lock className="w-2.5 h-2.5 inline mr-1 -mt-0.5" />
                {series.fearlessLocked.length} LOCKED
              </span>
            </div>
            <div className="text-xs opacity-60 mt-0.5">
              Cloud9 (Blue) vs <strong className="opacity-100 text-[#FF5E3A]">{opponent.name}</strong> (Red) · {dataSourceLabel}
            </div>
          </div>
        </div>

        <nav className="neu-inset rounded-full p-1.5 flex items-center gap-1 text-xs font-semibold">
          {[
            { id: 'draft', label: 'Draft Room', icon: Swords },
            { id: 'scouting', label: 'Macro Scouting', icon: BarChart3 },
            { id: 'grid', label: 'GRID & JetBrains', icon: Database },
          ].map((item) => {
            const Icon = item.icon;
            const active = nav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setNav(item.id as any)}
                className={`px-5 py-2 rounded-full flex items-center gap-1.5 transition-all ${
                  active ? 'neu-pill text-[#00AEEF] font-bold' : 'opacity-65 hover:opacity-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <select
            value={opponent.id}
            onChange={(e) => setOpponentId(e.target.value)}
            className="neu-inset rounded-full px-4 py-2 text-xs font-semibold focus:outline-none cursor-pointer"
            aria-label="Target Opponent"
          >
            {teams.map((t) => (
              <option key={t.id} value={t.id} className="bg-[#1A1E26] text-white">
                vs {t.name} ({t.tag})
              </option>
            ))}
          </select>
          <button
            onClick={handleExportBrief}
            className="neu-btn rounded-full px-4 py-2 text-xs font-semibold flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#00AEEF]" />
            Export
          </button>
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="neu-btn w-9 h-9 rounded-full flex items-center justify-center"
            title="Toggle Lull Dark / Soft Light"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>
        </div>
      </header>

      {errorBanner && (
        <div className="neu-card px-5 py-3 border border-[#FF5E3A]/40 text-[#FF5E3A] text-xs font-semibold flex items-center justify-between shrink-0">
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {errorBanner}
          </span>
          <button onClick={() => setErrorBanner(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: FULL-BLEED FEARLESS DRAFT WAR ROOM */}
      {nav === 'draft' && (
        <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-4 min-h-0">
          {/* Left 8 cols */}
          <div className="xl:col-span-8 flex flex-col gap-4 min-h-0">
            {/* Action Control Strip */}
            <div className="neu-card px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full liquid-cyan inline-block" />
                <div>
                  <div className="text-sm font-extrabold tracking-tight">
                    {currentStep ? `Step ${currentStep.step + 1}/20 · ${currentStep.label}` : '20/20 · Game Draft Locked'}
                  </div>
                  <div className="text-[11px] opacity-60 font-mono">
                    {currentStep ? `${currentStep.phase} · ${currentStep.side} ${currentStep.action}` : 'Advance to lock all 10 picks for Hard Fearless'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => {
                    setErrorBanner(null);
                    setSeries(undoLastSelection(series));
                  }}
                  disabled={series.stepIndex === 0}
                  className="neu-btn rounded-full px-3.5 py-1.5 text-xs font-semibold disabled:opacity-35 flex items-center gap-1"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  Undo
                </button>
                <button
                  onClick={handleAutoStep}
                  disabled={!currentStep}
                  className="neu-btn rounded-full px-4 py-1.5 text-xs font-bold text-[#00AEEF] disabled:opacity-35 flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  AI Step
                </button>
                <button
                  onClick={handleSimulateRemainingGame}
                  disabled={!currentStep}
                  className="neu-btn rounded-full px-4 py-1.5 text-xs font-semibold disabled:opacity-35 flex items-center gap-1"
                >
                  <FastForward className="w-3.5 h-3.5 text-emerald-400" />
                  Auto-Fill
                </button>
                {series.gameNumber < 5 && (
                  <button
                    onClick={handleNextGame}
                    className="rounded-full px-4 py-1.5 text-xs font-bold text-white liquid-cyan flex items-center gap-1 active:scale-95 transition"
                  >
                    Next Game
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={() => {
                    setErrorBanner(null);
                    setSeries(createInitialSeriesState());
                  }}
                  className="neu-btn w-8 h-8 rounded-full flex items-center justify-center opacity-70 hover:opacity-100"
                  title="Reset Series"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Blue vs Red Side Boards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 shrink-0">
              <div className="neu-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#00AEEF]">
                    Blue Side · Cloud9
                  </span>
                  <span className="text-[11px] font-mono opacity-60">
                    {evalMetrics.blueApCount} AP / {evalMetrics.blueAdCount} AD
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[0, 1, 2, 3, 4].map((i) => {
                    const c = series.blueBans[i] ? CHAMPION_MAP.get(series.blueBans[i]) : null;
                    return (
                      <span
                        key={i}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold ${
                          c ? 'neu-inset text-[#FF5E3A] line-through' : 'neu-inset opacity-40'
                        }`}
                      >
                        {c ? c.name : `BAN ${i + 1}`}
                      </span>
                    );
                  })}
                </div>
                <div className="space-y-2">
                  {[0, 1, 2, 3, 4].map((i) => {
                    const c = series.bluePicks[i] ? CHAMPION_MAP.get(series.bluePicks[i]) : null;
                    return (
                      <div
                        key={i}
                        className={`h-10 px-4 rounded-2xl flex items-center justify-between text-xs transition ${
                          c ? 'neu-pill border-[#00AEEF]/35 font-bold' : 'neu-inset opacity-45'
                        }`}
                      >
                        <span>{c ? c.name : `Blue Pick ${i + 1}`}</span>
                        {c && (
                          <span className="text-[10px] font-mono text-[#00AEEF]">
                            {c.role} · {c.style}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="neu-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#FF5E3A]">
                    Red Side · {opponent.name}
                  </span>
                  <span className="text-[11px] font-mono opacity-60">
                    {evalMetrics.redApCount} AP / {evalMetrics.redAdCount} AD
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[0, 1, 2, 3, 4].map((i) => {
                    const c = series.redBans[i] ? CHAMPION_MAP.get(series.redBans[i]) : null;
                    return (
                      <span
                        key={i}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold ${
                          c ? 'neu-inset text-[#FF5E3A] line-through' : 'neu-inset opacity-40'
                        }`}
                      >
                        {c ? c.name : `BAN ${i + 1}`}
                      </span>
                    );
                  })}
                </div>
                <div className="space-y-2">
                  {[0, 1, 2, 3, 4].map((i) => {
                    const c = series.redPicks[i] ? CHAMPION_MAP.get(series.redPicks[i]) : null;
                    return (
                      <div
                        key={i}
                        className={`h-10 px-4 rounded-2xl flex items-center justify-between text-xs transition ${
                          c ? 'neu-pill border-[#FF5E3A]/35 font-bold' : 'neu-inset opacity-45'
                        }`}
                      >
                        <span>{c ? c.name : `Red Pick ${i + 1}`}</span>
                        {c && (
                          <span className="text-[10px] font-mono text-[#FF5E3A]">
                            {c.role} · {c.style}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Full-Fill Champion Pool */}
            <div className="neu-card p-5 flex-1 flex flex-col gap-3 min-h-[280px]">
              <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="neu-inset rounded-full p-1 flex items-center gap-1">
                  {ROLES.map((r) => (
                    <button
                      key={r}
                      onClick={() => setRoleFilter(r)}
                      className={`px-3.5 py-1 rounded-full text-[10px] font-mono font-bold transition ${
                        roleFilter === r ? 'liquid-cyan text-white' : 'opacity-60 hover:opacity-100'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 opacity-50 absolute left-3 top-2.5" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search champion..."
                    className="neu-inset rounded-full pl-8 pr-4 py-1.5 text-xs focus:outline-none w-56"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2.5 flex-1 overflow-y-auto p-1 content-start">
                {filteredChampions.map((c) => {
                  const isFearless = series.fearlessLocked.includes(c.id);
                  const isUsed = unavailable.has(c.id);
                  const isEnemySig = opponent.signaturePicks.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      onClick={() => handleSelectChampion(c.id)}
                      className={`p-2.5 rounded-2xl text-left transition ${
                        isFearless
                          ? 'neu-inset opacity-50 border border-[#FF5E3A]/30'
                          : isUsed
                            ? 'neu-inset opacity-35'
                            : 'neu-btn hover:scale-[1.02]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold truncate">{c.name}</span>
                        <span
                          className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                            c.tier === 'S'
                              ? 'bg-[#00AEEF]/20 text-[#00AEEF]'
                              : c.tier === 'A'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-slate-500/20 opacity-70'
                          }`}
                        >
                          {c.tier}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-1.5 text-[10px] font-mono opacity-60">
                        <span>{c.role.slice(0, 3)}</span>
                        <span>
                          {isFearless ? 'LOCKED' : isUsed ? 'USED' : isEnemySig ? `${opponent.tag}★` : `${c.proPresence}%`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 4 cols — Vertically Balanced Full Height */}
          <div className="xl:col-span-4 flex flex-col gap-4">
            <div className="neu-card p-5 space-y-2 shrink-0">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-[#00AEEF]" />
                  Live Win Probability
                </span>
                <span className="text-[10px] font-mono opacity-60">
                  {evalMetrics.blueSynergyLinks} SYN · {evalMetrics.blueCounterEdges} CTR
                </span>
              </div>
              <LiquidWinGauge value={evalMetrics.blueWinProb} opponentTag={opponent.tag} />
            </div>

            <div className="neu-card p-5 space-y-1 shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-extrabold">Remaining S-Tier Pool</div>
                  <div className="text-[11px] opacity-60">
                    {series.fearlessLocked.length}/{CHAMPIONS.length} locked ({evalMetrics.poolExhaustionPct}%)
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full neu-inset text-[10px] font-mono font-bold text-[#00AEEF]">
                  LIQUID DEPTH
                </span>
              </div>
              <LiquidCapsuleChart items={roleLiquidItems} accent="cyan" heightClass="h-[135px]" />
            </div>

            <div className="neu-card p-5 flex-1 flex flex-col justify-between gap-3">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#FF5E3A]" />
                    AI Coach Recommendations
                  </span>
                  <span className="text-[10px] font-mono font-bold text-[#00AEEF]">
                    {currentStep ? `${currentStep.side} ${currentStep.action}` : 'COMPLETE'}
                  </span>
                </div>
                {recommendations.length === 0 ? (
                  <div className="text-xs opacity-65 py-3">
                    Game {series.gameNumber} complete. Click <strong>Next Game</strong> to lock all 10 picks and continue the Bo5.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {recommendations.map((rec, idx) => (
                      <button
                        key={rec.champion.id}
                        onClick={() => handleSelectChampion(rec.champion.id)}
                        className="w-full p-3 rounded-2xl neu-btn text-left"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono opacity-50">#{idx + 1}</span>
                            <span className="text-xs font-extrabold">{rec.champion.name}</span>
                            <span className="text-[10px] font-mono opacity-60">{rec.champion.role}</span>
                          </div>
                          <span className="text-[11px] font-mono font-bold text-emerald-400">{rec.winDelta}</span>
                        </div>
                        <div className="text-[11px] opacity-65 mt-1">{rec.reason}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="neu-inset rounded-2xl px-4 py-3 text-[11px] flex items-center justify-between">
                <span className="opacity-70 font-mono">Series Lockout History</span>
                <span className="font-mono font-bold text-[#00AEEF]">{series.history.length} Games Completed</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FULL-BLEED OPPONENT MACRO SCOUTING (ZERO DEAD SPACE) */}
      {nav === 'scouting' && (
        <div className="flex-1 flex flex-col gap-4">
          {/* Top 5 KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 shrink-0">
            {[
              { label: 'Blue / Red Win Rate', val: `${opponent.blueSideWinRate}% / ${opponent.redSideWinRate}%`, sub: `${opponent.seriesSampled} GRID series` },
              { label: 'First Blood Rate', val: `${opponent.firstBloodRate}%`, sub: 'Early skirmish tempo' },
              { label: 'First Dragon Rate', val: `${opponent.firstDragonRate}%`, sub: 'Bot-side priority' },
              { label: 'Voidgrubs Control', val: `${opponent.voidgrubsRate}%`, sub: '6:00 top rotation' },
              { label: 'Baron Control', val: `${opponent.baronControlRate}%`, sub: `Avg game ${opponent.avgGameMinutes}m` },
            ].map((m) => (
              <div key={m.label} className="neu-card p-5">
                <div className="text-xs opacity-60 font-medium">{m.label}</div>
                <div className="text-2xl font-extrabold mt-1 tracking-tight">{m.val}</div>
                <div className="text-xs text-[#00AEEF] font-mono mt-1">{m.sub}</div>
              </div>
            ))}
          </div>

          {/* Main Full-Height 12-Col Bento Grid */}
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left 7 Cols: Liquid Gold Diff + Objective Control Liquid Bars */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="neu-card p-6 flex-1 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-extrabold">Gold Differential @15m — {opponent.name}</h2>
                    <p className="text-xs opacity-60 mt-0.5">Hover or tap any liquid capsule to inspect exact 15-minute gold delta</p>
                  </div>
                  <span className="px-3.5 py-1 rounded-full neu-inset text-xs font-mono font-bold text-[#FF5E3A]">
                    {opponent.league}
                  </span>
                </div>
                <LiquidCapsuleChart items={goldLiquidItems} accent="coral" heightClass="h-[220px]" />
              </div>

              <div className="neu-card p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold">Objective Control Breakdown (GRID Feed)</h3>
                  <span className="text-xs font-mono opacity-60">Normalized % across {opponent.seriesSampled} series</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                  <LiquidHorizontalBar label="Voidgrubs Control (6:00)" pct={opponent.voidgrubsRate} accent="cyan" />
                  <LiquidHorizontalBar label="First Dragon Priority" pct={opponent.firstDragonRate} accent="coral" />
                  <LiquidHorizontalBar label="Baron Nashor Conversion" pct={opponent.baronControlRate} accent="emerald" />
                  <LiquidHorizontalBar label="First Blood Tempo" pct={opponent.firstBloodRate} accent="cyan" />
                </div>
              </div>
            </div>

            {/* Right 5 Cols: Macro Tendency + Fearless Exploitation + Bo5 Game Plan */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="neu-card p-6 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#00AEEF]">Macro Tendency &amp; Win Condition</h3>
                <p className="text-sm leading-relaxed opacity-90">{opponent.macroTendency}</p>
                <div className="pt-1">
                  <div className="text-[11px] opacity-60 mb-2">Signature Comfort Picks (High-Priority Pinch Targets)</div>
                  <div className="flex flex-wrap gap-2">
                    {opponent.signaturePicks.map((id) => (
                      <span key={id} className="px-3.5 py-1.5 rounded-full neu-inset text-xs font-bold text-[#FF5E3A]">
                        {CHAMPION_MAP.get(id)?.name || id}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="neu-card p-6 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#FF5E3A]">Bo5 Hard Fearless Exploitation</h3>
                <p className="text-sm leading-relaxed opacity-90">{opponent.fearlessWeakness}</p>
                <div className="pt-1">
                  <div className="text-[11px] opacity-60 mb-2">Recommended Game 1–2 Bans</div>
                  <div className="flex flex-wrap gap-2">
                    {opponent.priorityBansAgainst.map((id) => (
                      <span key={id} className="px-3.5 py-1.5 rounded-full neu-inset text-xs font-bold text-[#00AEEF]">
                        Ban {CHAMPION_MAP.get(id)?.name || id}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="neu-card p-6 flex-1 flex flex-col justify-between space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5" />
                  Cloud9 Series Game-by-Game Blueprint
                </h3>
                <div className="space-y-2.5 text-xs">
                  <div className="neu-inset rounded-2xl px-4 py-3">
                    <span className="font-mono font-bold text-[#00AEEF]">GAMES 1–2:</span> Trade S-tier engage tanks early to accelerate {opponent.tag}&apos;s frontline pool exhaustion.
                  </div>
                  <div className="neu-inset rounded-2xl px-4 py-3">
                    <span className="font-mono font-bold text-[#FF5E3A]">GAME 3:</span> Pinch remaining comfort jungle/mid flex picks once 20 champions are locked.
                  </div>
                  <div className="neu-inset rounded-2xl px-4 py-3">
                    <span className="font-mono font-bold text-emerald-400">GAMES 4–5:</span> Leverage Cloud9&apos;s deep dive/pick mastery (Vi, Ahri, Kai&apos;Sa, Rakan) for late-series edge.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: FULL-BLEED GRID CONNECTOR & JETBRAINS WORKFLOW */}
      {nav === 'grid' && (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 neu-card p-6 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h2 className="text-base font-extrabold flex items-center gap-2">
                    <Database className="w-4 h-4 text-[#00AEEF]" />
                    GRID Esports Data Connector (GraphQL + JSON Dump)
                  </h2>
                  <p className="text-xs opacity-60 mt-1">
                    Query GRID Central Data live with your own API key (browser RAM only) or import any GRID LoL series JSON.
                  </p>
                </div>
                <span className="px-3.5 py-1 rounded-full neu-inset text-xs font-mono text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />
                  GRID Schema Ready
                </span>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <input
                  type="password"
                  value={gridApiKey}
                  onChange={(e) => setGridApiKey(e.target.value)}
                  placeholder="Optional GRID x-api-key..."
                  className="flex-1 min-w-[240px] neu-inset rounded-full px-4 py-2.5 text-xs font-mono focus:outline-none"
                />
                <button
                  onClick={handleTestGridQuery}
                  className="rounded-full px-5 py-2.5 text-xs font-bold text-white liquid-cyan"
                >
                  Query GRID GraphQL
                </button>
                <button
                  onClick={() => fileRef.current?.click()}
                  className="neu-btn rounded-full px-5 py-2.5 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5 text-[#00AEEF]" />
                  Import JSON
                </button>
                <input ref={fileRef} type="file" accept=".json" onChange={handleGridFileUpload} className="hidden" />
              </div>

              <div className="neu-inset rounded-2xl px-4 py-3 text-xs font-mono opacity-85">
                Status: {gridStatus}
              </div>
            </div>

            <pre className="neu-inset rounded-2xl p-5 text-xs font-mono opacity-85 overflow-x-auto flex-1">
              {GRID_GRAPHQL_QUERY}
            </pre>
          </div>

          <div className="lg:col-span-4 neu-card p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#00AEEF]" />
                JetBrains WebStorm + AI Workflow
              </h3>
              <p className="text-xs leading-relaxed opacity-80">
                Built with strict TypeScript 5.8 state-machine validation for Riot&apos;s 20-step Bo5 Hard Fearless Draft sequence,
                automated Node invariant testing (<code className="text-[#00AEEF]">npm test</code>), tactile liquid neumorphic UI, and zero-backend GitHub Pages deployment.
              </p>
            </div>
            <div className="neu-inset rounded-2xl p-4 text-xs font-mono space-y-2 opacity-85">
              <div>• 20-Step Riot Competitive Order</div>
              <div>• 50 Pro Champions (5 Roles × 10)</div>
              <div>• Hard Fearless Game 1–5 Lockout</div>
              <div>• Dual Theme: Lull Dark &amp; Ceramic Light</div>
              <div>• Full-Bleed 16:9 Coaching War Room</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
