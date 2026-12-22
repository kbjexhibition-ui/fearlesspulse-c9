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

/**
 * Tactile Liquid Capsule Bar Chart (Web adaptation of @uxmurad Lull Liquid Stats)
 */
function LiquidCapsuleChart({
  items,
  accent = 'coral',
}: {
  items: Array<{ label: string; value: number; max: number; display: string; sub?: string }>;
  accent?: 'cyan' | 'coral';
}) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  return (
    <div className="pt-7 pb-1">
      <div className="grid gap-3 items-end" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((it, idx) => {
          const pct = Math.max(12, Math.min(100, Math.round((it.value / Math.max(1, it.max)) * 100)));
          const isHot = activeIdx === idx;
          const barCls = it.value < 0 ? 'liquid-coral' : accent === 'cyan' ? 'liquid-cyan' : 'liquid-coral';
          return (
            <div
              key={it.label}
              onMouseEnter={() => setActiveIdx(idx)}
              onMouseLeave={() => setActiveIdx(null)}
              onClick={() => setActiveIdx(isHot ? null : idx)}
              className="flex flex-col items-center gap-2.5 cursor-pointer relative group"
            >
              {/* Floating Liquid Tooltip Bubble */}
              <div
                className={`absolute -top-8 z-10 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold whitespace-nowrap transition-all duration-200 ${
                  isHot
                    ? 'opacity-100 translate-y-0 scale-100 bg-[#0F131A] text-white shadow-lg border border-white/10'
                    : 'opacity-0 translate-y-1 scale-95 pointer-events-none'
                }`}
              >
                {it.display}
              </div>

              {/* Inset Glass Capsule Track */}
              <div className="w-full max-w-[34px] h-[126px] rounded-full neu-inset p-1 flex items-end overflow-hidden">
                <div
                  className={`w-full liquid-bar-fill ${barCls} ${isHot ? 'brightness-110 scale-x-105' : ''}`}
                  style={{ height: `${pct}%` }}
                />
              </div>

              <div className="text-center">
                <div className="text-[11px] font-mono font-bold tracking-tight">{it.label}</div>
                {it.sub && <div className="text-[10px] opacity-60 font-mono">{it.sub}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Tactile Liquid Semi-Gauge for Win Probability
 */
function LiquidWinGauge({ value, opponentTag }: { value: number; opponentTag: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = 62;
  const arcLen = Math.PI * r;
  const dash = (clamped / 100) * arcLen;
  const isAdv = value >= 50;

  return (
    <div className="flex flex-col items-center py-1">
      <div className="relative">
        <svg width="176" height="104" viewBox="0 0 176 104">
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
            d="M 22 86 A 62 62 0 0 1 154 86"
            fill="none"
            stroke="rgba(148,163,184,0.16)"
            strokeWidth="13"
            strokeLinecap="round"
          />
          <path
            d="M 22 86 A 62 62 0 0 1 154 86"
            fill="none"
            stroke={isAdv ? 'url(#liqCyan)' : 'url(#liqCoral)'}
            strokeWidth="13"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${arcLen}`}
          />
          <text x="88" y="68" textAnchor="middle" fill="currentColor" fontSize="26" fontWeight="800">
            {value.toFixed(1)}%
          </text>
          <text x="88" y="88" textAnchor="middle" fill="#64748B" fontSize="10" fontWeight="700" letterSpacing="1.2">
            CLOUD9 WIN PROB
          </text>
        </svg>
      </div>
      <div className="flex items-center gap-3 text-[11px] font-mono opacity-75">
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
      setErrorBanner('Complete all 20 draft steps (or click Auto-Fill Game) before advancing to the next Fearless game.');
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
    <div className={`${darkMode ? 'theme-dark' : 'theme-light'} neu-canvas min-h-screen p-5 md:p-7`}>
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Top Floating Tactile Header Pill */}
        <header className="neu-card px-6 py-4 flex flex-wrap items-center justify-between gap-4">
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

          {/* Center Tactile Inset Segmented Nav */}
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
                  className={`px-4 py-2 rounded-full flex items-center gap-1.5 transition-all ${
                    active ? 'neu-pill text-[#00AEEF] font-bold' : 'opacity-65 hover:opacity-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <select
              value={opponent.id}
              onChange={(e) => setOpponentId(e.target.value)}
              className="neu-inset rounded-full px-3.5 py-2 text-xs font-semibold focus:outline-none cursor-pointer"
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
              className="neu-btn rounded-full px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5"
              title="Export Coaching Brief"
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
          <div className="neu-card px-5 py-3 border border-[#FF5E3A]/40 text-[#FF5E3A] text-xs font-semibold flex items-center justify-between">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {errorBanner}
            </span>
            <button onClick={() => setErrorBanner(null)} className="underline">
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: FEARLESS DRAFT WAR ROOM */}
        {nav === 'draft' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Left 8 cols: Draft Action Bar + Blue/Red Boards + Tactile Champion Grid */}
            <div className="xl:col-span-8 space-y-6">
              {/* Action Control Strip */}
              <div className="neu-card px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-2.5 h-2.5 rounded-full liquid-cyan inline-block" />
                  <div>
                    <div className="text-xs font-extrabold tracking-tight">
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
                    className="neu-btn rounded-full px-3 py-1.5 text-xs font-semibold disabled:opacity-35 flex items-center gap-1"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    Undo
                  </button>
                  <button
                    onClick={handleAutoStep}
                    disabled={!currentStep}
                    className="neu-btn rounded-full px-3.5 py-1.5 text-xs font-bold text-[#00AEEF] disabled:opacity-35 flex items-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    AI Step
                  </button>
                  <button
                    onClick={handleSimulateRemainingGame}
                    disabled={!currentStep}
                    className="neu-btn rounded-full px-3.5 py-1.5 text-xs font-semibold disabled:opacity-35 flex items-center gap-1"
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

              {/* Blue vs Red Side Tactile Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Cloud9 Blue */}
                <div className="neu-card p-5 space-y-3.5">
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

                {/* Opponent Red */}
                <div className="neu-card p-5 space-y-3.5">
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

              {/* Champion Pool Selector */}
              <div className="neu-card p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="neu-inset rounded-full p-1 flex items-center gap-1">
                    {ROLES.map((r) => (
                      <button
                        key={r}
                        onClick={() => setRoleFilter(r)}
                        className={`px-3 py-1 rounded-full text-[10px] font-mono font-bold transition ${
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
                      className="neu-inset rounded-full pl-8 pr-4 py-1.5 text-xs focus:outline-none w-48"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 max-h-[250px] overflow-y-auto p-1">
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

            {/* Right 4 cols: Lull Liquid Win Gauge + Liquid S-Tier Role Chart + AI Coach Cards */}
            <div className="xl:col-span-4 space-y-6">
              {/* Win Probability Card */}
              <div className="neu-card p-5 space-y-2">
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

              {/* Liquid S-Tier Role Depth Card (@uxmurad Lull Liquid Bar Adaptation) */}
              <div className="neu-card p-5 space-y-1">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-extrabold">Remaining S-Tier Pool</div>
                    <div className="text-[11px] opacity-60">
                      {series.fearlessLocked.length}/{CHAMPIONS.length} champions locked ({evalMetrics.poolExhaustionPct}%)
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full neu-inset text-[10px] font-mono font-bold text-[#00AEEF]">
                    LIQUID DEPTH
                  </span>
                </div>
                <LiquidCapsuleChart items={roleLiquidItems} accent="cyan" />
              </div>

              {/* AI Coach Recommendations */}
              <div className="neu-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#FF5E3A]" />
                    AI Coach Picks
                  </span>
                  <span className="text-[10px] font-mono font-bold text-[#00AEEF]">
                    {currentStep ? `${currentStep.side} ${currentStep.action}` : 'COMPLETE'}
                  </span>
                </div>
                {recommendations.length === 0 ? (
                  <div className="text-xs opacity-65 py-2">
                    Game {series.gameNumber} complete. Press <strong>Next Game</strong> to carry Hard Fearless lockouts forward.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {recommendations.slice(0, 3).map((rec, idx) => (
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
            </div>
          </div>
        )}

        {/* TAB 2: OPPONENT MACRO SCOUTING */}
        {nav === 'scouting' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { label: 'Blue / Red WR', val: `${opponent.blueSideWinRate}% / ${opponent.redSideWinRate}%`, sub: `${opponent.seriesSampled} series` },
                { label: 'First Blood', val: `${opponent.firstBloodRate}%`, sub: 'Early tempo' },
                { label: 'First Dragon', val: `${opponent.firstDragonRate}%`, sub: 'Bot prio' },
                { label: 'Voidgrubs', val: `${opponent.voidgrubsRate}%`, sub: '6:00 top setup' },
                { label: 'Baron Control', val: `${opponent.baronControlRate}%`, sub: `Avg ${opponent.avgGameMinutes}m` },
              ].map((m) => (
                <div key={m.label} className="neu-card p-5">
                  <div className="text-[11px] opacity-60 font-medium">{m.label}</div>
                  <div className="text-2xl font-extrabold mt-1 tracking-tight">{m.val}</div>
                  <div className="text-[11px] text-[#00AEEF] font-mono mt-1">{m.sub}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 neu-card p-6 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-extrabold">Gold Differential @15m — {opponent.name}</h2>
                    <p className="text-xs opacity-60">Tap or hover any liquid capsule to inspect exact 15-minute gold delta</p>
                  </div>
                  <span className="px-3 py-1 rounded-full neu-inset text-[10px] font-mono font-bold text-[#FF5E3A]">
                    {opponent.league}
                  </span>
                </div>
                <LiquidCapsuleChart items={goldLiquidItems} accent="coral" />
              </div>

              <div className="lg:col-span-5 space-y-5">
                <div className="neu-card p-5 space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#00AEEF]">Macro Tendency</h3>
                  <p className="text-xs leading-relaxed opacity-85">{opponent.macroTendency}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {opponent.signaturePicks.map((id) => (
                      <span key={id} className="px-3 py-1 rounded-full neu-inset text-[11px] font-semibold text-[#FF5E3A]">
                        {CHAMPION_MAP.get(id)?.name || id}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="neu-card p-5 space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#FF5E3A]">Bo5 Fearless Weakness</h3>
                  <p className="text-xs leading-relaxed opacity-85">{opponent.fearlessWeakness}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {opponent.priorityBansAgainst.map((id) => (
                      <span key={id} className="px-3 py-1 rounded-full neu-inset text-[11px] font-semibold text-[#00AEEF]">
                        Ban {CHAMPION_MAP.get(id)?.name || id}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: GRID CONNECTOR & JETBRAINS WORKFLOW */}
        {nav === 'grid' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 neu-card p-6 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h2 className="text-sm font-extrabold flex items-center gap-2">
                    <Database className="w-4 h-4 text-[#00AEEF]" />
                    GRID Esports Data Connector (GraphQL + JSON Dump)
                  </h2>
                  <p className="text-xs opacity-60 mt-1">
                    Query GRID Central Data live with your own API key (browser RAM only) or import any GRID LoL series JSON.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full neu-inset text-[10px] font-mono text-emerald-400">
                  <CheckCircle2 className="w-3 h-3 inline mr-1" />
                  GRID Schema Ready
                </span>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <input
                  type="password"
                  value={gridApiKey}
                  onChange={(e) => setGridApiKey(e.target.value)}
                  placeholder="Optional GRID x-api-key..."
                  className="flex-1 min-w-[220px] neu-inset rounded-full px-4 py-2 text-xs font-mono focus:outline-none"
                />
                <button
                  onClick={handleTestGridQuery}
                  className="rounded-full px-4 py-2 text-xs font-bold text-white liquid-cyan"
                >
                  Query GRID GraphQL
                </button>
                <button
                  onClick={() => fileRef.current?.click()}
                  className="neu-btn rounded-full px-4 py-2 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5 text-[#00AEEF]" />
                  Import JSON
                </button>
                <input ref={fileRef} type="file" accept=".json" onChange={handleGridFileUpload} className="hidden" />
              </div>

              <div className="neu-inset rounded-2xl px-4 py-2.5 text-xs font-mono opacity-85">
                Status: {gridStatus}
              </div>

              <pre className="neu-inset rounded-2xl p-4 text-[11px] font-mono opacity-80 overflow-x-auto">
                {GRID_GRAPHQL_QUERY}
              </pre>
            </div>

            <div className="lg:col-span-4 neu-card p-6 space-y-3">
              <h3 className="text-sm font-extrabold flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#00AEEF]" />
                JetBrains WebStorm + AI Workflow
              </h3>
              <p className="text-xs leading-relaxed opacity-75">
                Built with strict TypeScript 5.8 state-machine validation for Riot&apos;s 20-step Bo5 Hard Fearless Draft sequence,
                automated invariant testing (<code className="text-[#00AEEF]">npm test</code>), tactile liquid neumorphic UI, and zero-backend GitHub Pages deployment.
              </p>
              <div className="neu-inset rounded-2xl p-3.5 text-[11px] font-mono space-y-1 opacity-80">
                <div>• 20-Step Riot Competitive Order</div>
                <div>• 50 Pro Champions (5 Roles × 10)</div>
                <div>• Hard Fearless Game 1–5 Lockout</div>
                <div>• Dual Theme: Dark &amp; Soft Ceramic</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
