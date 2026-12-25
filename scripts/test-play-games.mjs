// Checks the five board games: every board can be finished, the stored boards match the source,
// and the database agrees with the app about finished, unfinished and invalid games.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { createPlayGameLevels, rules } from "./play-game-levels.mjs";
const runtime = createRequire(path.resolve(process.env.XP_TEST_RUNTIME ?? "../.xp-test-runtime", "package.json"));
const { PGlite } = runtime("@electric-sql/pglite");
const db = new PGlite();
const user = "00000000-0000-4000-8000-000000000001";
let checks = 0, sequence = 0;
const check = (value, message) => { assert.ok(value, message); checks++; };
const newId = () => `10000000-0000-4000-8000-${String(++sequence).padStart(12, "0")}`;
async function save(id, level, moves) {
  await db.exec("update private.puzzle_runs set updated_at=now()-interval '2 minutes'");
  return (await db.query("select public.save_puzzle_run_v1($1,$2,$3::jsonb) as result", [id, level, JSON.stringify(moves)])).rows[0].result;
}
const appAccepts = (level, moves) => { try { return { complete: rules.boardComplete(level, moves) }; } catch { return null; } };
async function agree(level, moves, message) {
  const app = appAccepts(level, moves);
  let database = null;
  try { database = { complete: (await save(newId(), level.id, moves)).completed }; } catch (error) { assert.match(error.message, /VALIDATION_FAILED/); }
  assert.deepEqual(database, app, `${level.id}: ${message} ${JSON.stringify(moves)}`);
  checks++;
}
let seed = 77;
const below = n => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return Math.floor(seed / 4294967296 * n); };

function playAyo(level) {
  // Both sides look ahead; the player looks further, so most boards end in a win.
  for (let attempt = 0; attempt < 200; attempt++) {
    let state = rules.ayoStart(level);
    const moves = [];
    while (!state.over) {
      let pit;
      if (state.turn) pit = rules.ayoReply(state, level.extra.depth, level.extra.slip);
      else if (moves.length < 4) { const options = rules.ayoLegal(state); pit = options[below(options.length)]; }
      else pit = rules.ayoReply({ ...state, pits: [...state.pits.slice(6), ...state.pits.slice(0, 6)], stores: [state.stores[1], state.stores[0]], turn: 1 }, 5, 0) - 6;
      state = rules.ayoPlay(state, pit);
      assert.equal(state.pits.reduce((a, b) => a + b, 0) + state.stores[0] + state.stores[1], 48, "no seed is lost");
      moves.push(pit);
    }
    if (rules.ayoWon(state)) return moves;
  }
  throw new Error(`${level.id} was never won`);
}
const solve = level => level.game === "lights" ? rules.solveLights(level, level.cells)
  : level.game === "pour" ? rules.solvePour(rules.replayPour(level, []))
  : level.game === "target" ? rules.solveTarget(level.cells, level.extra.target)
  : level.game === "words" ? level.paths.map((_, i) => i) : playAyo(level);

try {
  await db.exec(`create role anon; create role authenticated; create schema auth; create schema private;
  create table auth.users(id uuid primary key);
  create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  create function private.require_user() returns uuid language plpgsql as $$ begin if auth.uid() is null then raise exception 'UNAUTHENTICATED'; end if; return auth.uid(); end $$;
  create function private.raise_error(code text,message text default null) returns void language plpgsql as $$ begin raise exception '%: %',code,coalesce(message,''); end $$;
  create table private.point_rules(code text constraint point_rules_code_check check(true),version integer,amount integer,daily_cap integer,policy jsonb,effective_from timestamptz);
  create table public.points_ledger(source_type text constraint points_ledger_source_type_check check(true));
  create table private.test_awards(key text primary key,amount integer);
  create function private.award_points(uuid,text,text,uuid,p_key text,p_amount integer) returns void language sql as $$ insert into private.test_awards values(p_key,p_amount) on conflict do nothing $$;
  insert into auth.users values('${user}');`);
  for (const name of ["20261130000100_play_puzzles", "20261130000201_progressive_arrow_mazes", "20261130000300_arrow_path_puzzles", "20261203000200_puzzle_rewards_and_progression"]) await db.exec(fs.readFileSync(`supabase/migrations/${name}.sql`, "utf8"));
  await db.exec(`set request.jwt.claim.sub='${user}'`);
  const read = async () => (await db.query("select public.get_puzzle_library_v1() as data")).rows[0].data;
  const before = await read();
  await db.exec(fs.readFileSync("supabase/migrations/20261225001100_more_games.sql", "utf8"));
  const library = await read();
  for (const level of before.levels) assert.deepEqual(library.levels.find(l => l.id === level.id), { ...level, extra: null });
  check(true, "Pairs and Arrow maze boards are unchanged");

  const levels = createPlayGameLevels();
  check(library.levels.length === before.levels.length + levels.length, "every board is stored");
  for (const level of levels) {
    const stored = library.levels.find(l => l.id === level.id);
    for (const key of ["game", "ordinal", "width", "cells"]) assert.deepEqual(stored[key], level[key], `${level.id} ${key}`);
    for (const key of ["height", "paths", "extra"]) assert.deepEqual(stored[key], level[key] ?? null, `${level.id} ${key}`);
    check(!rules.boardComplete(level, []), `${level.id} does not start finished`);
    const moves = solve(level);
    check(moves && rules.boardComplete(level, moves), `${level.id} can be finished`);
    await agree(level, moves, "finished game");
    await agree(level, moves.slice(0, -1), "unfinished game");
    const award = (await db.query("select amount from private.test_awards where key=$1", [`puzzle:${level.game}:${level.ordinal}`])).rows[0];
    check(award?.amount === 5 + 5 * Math.min(3, Math.ceil(level.ordinal / 4)), `${level.id} pays its XP once`);
    if (level.game === "words") check(level.extra.clues.length === level.paths.length && level.cells.length === 64, "one clue for each word");
    if (rules.canUndo(level.game)) {
      await agree(level, [moves[0], rules.UNDO, ...moves], "take a move back");
      await agree(level, [rules.UNDO], "nothing to take back");
    } else await agree(level, [...moves.slice(0, 1), rules.UNDO], "no take-backs here");
    await agree(level, [...moves, moves[0]], "a move after the end");
    // Random games, legal and not, must get the same answer from both sides.
    for (let round = 0; round < 12; round++) {
      const limit = { lights: level.cells.length + 1, pour: level.width * 16, target: level.cells.length * 32, words: 7, ayo: 12 }[level.game];
      const random = [];
      for (let i = 0; i < 1 + round * 2; i++) {
        const next = below(limit);
        if (appAccepts(level, [...random, next]) || below(12) === 0) random.push(next);
      }
      await agree(level, random, "random game");
    }
  }
  await assert.rejects(() => save(newId(), "lights-01", [0.5]), /Invalid/); checks++;
  await assert.rejects(() => save(newId(), "lights-01", [-1]), /Invalid/); checks++;
  await assert.rejects(() => save(newId(), "ayo-01", [null]), /Invalid/); checks++;
  const pairs = library.levels.find(l => l.id === "pairs-01");
  const id = newId();
  check((await save(id, pairs.id, [...new Set(pairs.cells)].flatMap(v => pairs.cells.flatMap((c, i) => c === v ? [i] : [])))).completed, "Pairs still finishes");
  await assert.rejects(() => save(newId(), pairs.id, [0, 0]), /Invalid card/); checks++;
  check(!(await db.query("select has_function_privilege('authenticated','private.replay_board_game(private.puzzle_levels,jsonb)','EXECUTE') as allowed")).rows[0].allowed, "replay is private");
  check(!(await db.query("select has_function_privilege('anon','public.save_puzzle_run_v1(uuid,text,jsonb)','EXECUTE') as allowed")).rows[0].allowed, "visitors cannot save");
  console.log(`Play games: ${checks} checks passed.`);
} finally { await db.close(); }
