# Best AI-Powered Workflow Story — Building FearlessPulse C9 with JetBrains WebStorm

## 1. The Challenge
Designing a professional **League of Legends Bo5 Hard Fearless Draft** engine requires zero-bug state transitions across 20 competitive draft steps × 5 games (up to 100 cumulative actions), real-time synergy/counter scoring, and clean GRID Esports Data ingestion.

## 2. How JetBrains Tools & AI Accelerated Delivery
1. **Type-Safe State Machine First (WebStorm TypeScript Inspection)**:
   - Modeled `RIOT_DRAFT_ORDER`, `SeriesDraftState`, and `applyDraftSelection()` in `src/engine/fearlessDraft.ts` under strict TypeScript (`strict: true`).
   - Used JetBrains WebStorm's real-time type narrowing and unused-symbol inspections to guarantee that `fearlessLocked` champions can never leak into available pick pools across Game 1 → Game 5 transitions.
2. **GRID GraphQL & JSON Schema Verification**:
   - Authored the `GetLoLSeriesDrafts` GraphQL query (`titleId: 3`, `types: ESPORTS`) and `parseGridJsonDump()` fallback parser so coaches can switch seamlessly between live GRID API keys and offline series JSON dumps without exposing keys outside browser RAM.
3. **Rapid UI Iteration & Automated Invariant Guardrails**:
   - Built custom zero-dependency SVG visualizations (`SemiGauge` for live win probability, `GoldDiffChart` for 15-minute macro timelines) and wired `npm test` + GitHub Actions CI (`deploy.yml`) so every commit validates the 20-step Riot order, 50-champion role matrix, and production Vite bundle before deploying to GitHub Pages.
