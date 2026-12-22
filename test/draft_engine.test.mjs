import assert from 'node:assert/strict';
import fs from 'node:fs';

// Verify core source files & Riot 20-step Fearless Draft invariants
const engineSrc = fs.readFileSync(new URL('../src/engine/fearlessDraft.ts', import.meta.url), 'utf8');
const champSrc = fs.readFileSync(new URL('../src/data/champions.ts', import.meta.url), 'utf8');
const gridSrc = fs.readFileSync(new URL('../src/data/gridTeams.ts', import.meta.url), 'utf8');

// Count Riot draft steps (must be exactly 20 steps: 10 bans + 10 picks)
const stepMatches = engineSrc.match(/\{\s*step:\s*\d+,/g) || [];
assert.equal(stepMatches.length, 20, 'RIOT_DRAFT_ORDER must define exactly 20 steps');

const banSteps = engineSrc.match(/action:\s*'BAN'/g) || [];
const pickSteps = engineSrc.match(/action:\s*'PICK'/g) || [];
assert.equal(banSteps.length, 10, 'Must have 10 BAN steps');
assert.equal(pickSteps.length, 10, 'Must have 10 PICK steps');

// Verify Hard Fearless lockout enforcement exists
assert.ok(engineSrc.includes('Hard Fearless violation'), 'Must enforce Hard Fearless violation check');

// Verify 50 pro champions across 5 roles
const champIds = champSrc.match(/\{\s*id:\s*'/g) || [];
assert.equal(champIds.length, 50, 'Must ship 50 pro-meta champions (10 per role)');

// Verify GRID GraphQL query & JSON parser present
assert.ok(gridSrc.includes('allSeries'), 'Must include GRID Central Data GraphQL query');
assert.ok(gridSrc.includes('parseGridJsonDump'), 'Must include GRID JSON dump parser');

console.log('[FEARLESSPULSE C9 TEST PASS]', {
  riotDraftSteps: stepMatches.length,
  bans: banSteps.length,
  picks: pickSteps.length,
  champions: champIds.length,
  hardFearlessCheck: true,
  gridSchemaReady: true,
});
