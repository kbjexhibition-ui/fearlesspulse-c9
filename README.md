# FearlessPulse C9 — LoL Bo5 Hard Fearless Draft & Macro Scouting Engine

> **Live Web App**: https://kbjexhibition-ui.github.io/fearlesspulse-c9/  
> **Hackathon**: Cloud9 × JetBrains — Sky's The Limit Hackathon 2026  
> **Category**: Category 2 — League of Legends (Macro Scouting & Fearless Draft Management) + Bonus Prize (Best AI-Powered Workflow Story)

---

## Overview

In 2026 professional League of Legends (LTA, LCK, LEC, international Bo5s), **Hard Fearless Draft** permanently locks every champion picked in earlier games for both teams—removing up to **40 champions by Game 5**. Coaching staffs need a zero-latency war room to enforce the 20-step Riot competitive draft order, track S-tier role exhaustion across games, and exploit opponent macro tendencies using **GRID Esports Data**.

**FearlessPulse C9** is a dark-mode esports coaching & scouting platform built with **JetBrains WebStorm**, React 19, TypeScript 5.8, and Tailwind CSS v4.

---

## Key Features

| Module | Capability |
| --- | --- |
| **20-Step Bo5 Hard Fearless Engine** | Strict TypeScript state machine enforcing Riot's exact 20-step draft sequence (10 bans, 10 picks) and throwing real-time Hard Fearless violation errors if any previously picked champion is re-selected in Games 2–5. |
| **AI Coach Recommendations & Win Probability** | Scores every available champion using pro presence, C9 player mastery, synergy links, counter edges, damage balance (AP/AD), and opponent GRID comfort picks—rendering live Blue vs Red win probability via an SVG semi-gauge. |
| **Role S-Tier Depth & Pool Exhaustion** | Tracks remaining S-tier champions per role (`TOP`, `JUNGLE`, `MID`, `BOT`, `SUPPORT`) and series lockout percentage as the Bo5 deepens. |
| **Opponent Macro Scouting & GRID Connector** | Visualizes Gold Diff @15m timelines, First Blood/Dragon/Voidgrubs/Baron rates, and Bo5 Fearless exploitation plans. Supports live **GRID Central Data GraphQL** queries (BYOK) and local **GRID JSON dump import**. |
| **One-Click Coaching Brief Export** | Exports the active series draft state, lockouts, and opponent scouting notes as a clean Markdown brief for coaches. |

---

## Run Locally

```bash
npm install
npm test        # Runs automated 20-step Fearless Draft & GRID schema invariants
npm run dev     # Starts local dev server at http://localhost:5185
npm run build   # Builds production bundle into dist/
```

## JetBrains AI-Powered Workflow

See **[JETBRAINS_AI_WORKFLOW.md](./JETBRAINS_AI_WORKFLOW.md)** for the full engineering workflow case study detailing how JetBrains WebStorm and AI-assisted refactoring accelerated type-safe state machine design, GRID GraphQL schema modeling, and CI deployment.

## License

MIT License — see [LICENSE](./LICENSE).
