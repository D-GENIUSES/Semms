// Builds the boards for Ayo, Pour, Lights on, Word hunt and Target. The same code always gives the same boards.
// Run `node scripts/play-game-levels.mjs` to print the rows used in the migration.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ts = createRequire(path.join(root, "packages/core/package.json"))("typescript");
const compiled = ts.transpileModule(readFileSync(path.join(root, "packages/core/src/play-board.ts"), "utf8"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
export const rules = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);

function randomFrom(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const below = n => Math.floor(next() * n);
  const shuffle = list => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) { const j = below(i + 1); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  };
  return { below, shuffle };
}
const id = (game, ordinal) => `${game}-${String(ordinal).padStart(2, "0")}`;

function lights() {
  return Array.from({ length: 30 }, (_, i) => {
    const ordinal = i + 1;
    const [width, height] = ordinal <= 5 ? [3, 3] : ordinal <= 12 ? [4, 4] : ordinal <= 22 ? [5, 5] : [5, 6];
    const first = [1, 6, 13, 23].findLast(start => ordinal >= start);
    const wanted = (width === 3 ? 2 : width === 4 ? 3 : height === 5 ? 5 : 8) + Math.floor((ordinal - first) / 2);
    const { shuffle } = randomFrom(4100 + ordinal);
    const level = { id: id("lights", ordinal), game: "lights", ordinal, version: 1, width, height, cells: new Array(width * height).fill(1) };
    for (;;) {
      const presses = shuffle(level.cells.map((_, cell) => cell)).slice(0, wanted);
      const cells = rules.replayLights({ ...level, cells: new Array(width * height).fill(1) }, presses);
      const dark = cells.filter(on => !on).length;
      if (dark >= wanted && dark < cells.length) return { ...level, cells };
    }
  });
}

function pour() {
  return Array.from({ length: 30 }, (_, i) => {
    const ordinal = i + 1;
    const colours = Math.min(9, 3 + Math.floor((ordinal - 1) / 4));
    const { shuffle } = randomFrom(5200 + ordinal);
    for (;;) {
      const deal = shuffle(Array.from({ length: colours * 4 }, (_, at) => Math.floor(at / 4)));
      const tubes = Array.from({ length: colours }, (_, t) => deal.slice(t * 4, t * 4 + 4));
      if (tubes.some(rules.tubeDone)) continue;
      const cells = [...deal, ...new Array(8).fill(-1)];
      if (rules.solvePour([...tubes, [], []])) return { id: id("pour", ordinal), game: "pour", ordinal, version: 1, width: colours + 2, height: 4, cells };
    }
  });
}

function target() {
  const used = new Set();
  return Array.from({ length: 30 }, (_, i) => {
    const ordinal = i + 1;
    const count = ordinal <= 6 ? 3 : ordinal <= 18 ? 4 : 5;
    const { below } = randomFrom(6300 + ordinal);
    for (;;) {
      const cells = Array.from({ length: count }, () => 1 + below(ordinal <= 6 ? 9 : 12));
      const goal = 10 + below(ordinal <= 6 ? 40 : 90);
      const sum = cells.reduce((a, b) => a + b, 0);
      const key = `${[...cells].sort()}=${goal}`;
      if (new Set(cells).size < count || cells.includes(1) || goal === sum || used.has(key)) continue;
      if (!rules.solveTarget(cells, goal)) continue;
      used.add(key);
      return { id: id("target", ordinal), game: "target", ordinal, version: 1, width: count, cells, extra: { target: goal } };
    }
  });
}

const hunts = [
  ["On campus", ["LIBRARY", "Where you go to read quietly"], ["HOSTEL", "Where many students live"], ["LECTURE", "A class given by a lecturer"], ["DEGREE", "What you earn when you graduate"], ["MATRIC", "The number that identifies each student"], ["FACULTY", "A group of related departments"]],
  ["The body", ["HEART", "Pumps blood"], ["LUNGS", "You breathe with these"], ["LIVER", "Makes bile"], ["KIDNEY", "Filters blood to make urine"], ["BRAIN", "Controls the nervous system"], ["SKIN", "The largest organ"]],
  ["Nigeria", ["ABUJA", "The capital city"], ["NIGER", "The longest river in the country"], ["NAIRA", "The money we spend"], ["KANO", "Northern city known for its old dye pits"], ["ZUMA", "Famous rock on the road to Abuja"], ["OSUN", "State with a sacred grove in Osogbo"]],
  ["In the lab", ["BEAKER", "Glass container with a pouring lip"], ["BURETTE", "Measures the liquid you add in a titration"], ["PIPETTE", "Moves a small, exact amount of liquid"], ["GOGGLES", "Protect your eyes"], ["FUNNEL", "Holds the filter paper"], ["FLASK", "Cone-shaped glass container"]],
  ["Money", ["PROFIT", "What is left after costs"], ["BUDGET", "A plan for your spending"], ["ASSET", "Something of value that you own"], ["LOAN", "Borrowed money"], ["TAX", "Paid to the government"], ["AUDIT", "A formal check of the accounts"]],
  ["Food", ["JOLLOF", "Rice cooked in tomato and pepper"], ["SUYA", "Spicy grilled meat on a stick"], ["AKARA", "Fried bean cakes"], ["EGUSI", "Soup made with melon seeds"], ["GARRI", "Grated, fermented and fried cassava"], ["MOIMOI", "Steamed bean pudding"]],
  ["Computers", ["PIXEL", "The smallest dot on a screen"], ["BINARY", "Counting with only 0 and 1"], ["SERVER", "Computer that answers other computers"], ["LOOP", "Code that repeats"], ["BYTE", "Eight bits"], ["ROUTER", "Sends data between networks"]],
  ["Chemistry", ["ACID", "Has a pH below 7"], ["ISOTOPE", "Same protons, different neutrons"], ["ION", "An atom with a charge"], ["ALLOY", "A mixture of metals"], ["CARBON", "Element number 6"], ["OXYGEN", "Element number 8"]],
  ["The law", ["COURT", "Where cases are heard"], ["JUDGE", "Gives the ruling"], ["BAIL", "Lets an accused person wait outside custody"], ["TORT", "A civil wrong, such as negligence"], ["STATUTE", "A written law passed by lawmakers"], ["WITNESS", "Tells the court what they saw"]],
  ["Physics", ["FORCE", "Mass times acceleration"], ["VOLT", "Unit of electric potential difference"], ["JOULE", "Unit of energy"], ["INERTIA", "Resistance to a change in motion"], ["LENS", "Bends light to a focus"], ["ORBIT", "The path of a planet round the sun"]],
  ["Writing", ["SIMILE", "Compares using like or as"], ["NOVEL", "A long story in prose"], ["VERB", "A doing word"], ["ESSAY", "A short piece on one subject"], ["PROSE", "Writing that is not poetry"], ["RHYME", "Cat and hat do this"]],
  ["The Earth", ["MAGMA", "Melted rock below the ground"], ["DELTA", "Where a river splits before the sea"], ["EROSION", "Soil worn away by wind and water"], ["CLIMATE", "Weather over many years"], ["EQUATOR", "The line at zero degrees latitude"], ["DESERT", "Land with very little rain"]],
  ["The cell", ["NUCLEUS", "Holds most of the DNA"], ["ENZYME", "Protein that speeds up a reaction"], ["OSMOSIS", "Water moving across a membrane"], ["MITOSIS", "Division into two matching cells"], ["GENE", "A section of DNA for one trait"], ["TISSUE", "A group of similar cells"]],
  ["Maths", ["PRIME", "Divides only by 1 and itself"], ["RADIUS", "Centre to the edge of a circle"], ["MEDIAN", "The middle value"], ["MATRIX", "Numbers set out in rows and columns"], ["RATIO", "Compares two amounts"], ["VECTOR", "Has size and direction"]],
  ["Society", ["CULTURE", "Shared customs and beliefs"], ["CENSUS", "An official count of people"], ["VOTE", "What you cast in an election"], ["KINSHIP", "Ties of blood and marriage"], ["TREATY", "An agreement between countries"], ["NORM", "What a group sees as usual behaviour"]],
];

function words() {
  const width = 8;
  return hunts.map(([title, ...entries], i) => {
    const ordinal = i + 1;
    const { below, shuffle } = randomFrom(7400 + ordinal);
    // Right and down first, then diagonals, then backwards too.
    const directions = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1]].slice(0, ordinal <= 3 ? 2 : ordinal <= 8 ? 4 : 6);
    for (;;) {
      const grid = new Array(width * width).fill(null);
      const paths = [];
      const lines = new Map();
      for (const [word] of [...entries].sort((a, b) => b[0].length - a[0].length)) {
        const choices = [];
        for (let cell = 0; cell < grid.length; cell++) for (const [dx, dy] of directions) {
          const run = [...word].map((_, n) => [cell % width + dx * n, Math.floor(cell / width) + dy * n]);
          if (run.some(([x, y]) => x < 0 || y < 0 || x >= width || y >= width)) continue;
          const at = run.map(([x, y]) => y * width + x);
          if (at.every((spot, n) => grid[spot] === null || grid[spot] === word[n])) choices.push(at);
        }
        if (!choices.length) break;
        const at = choices[below(choices.length)];
        at.forEach((spot, n) => { grid[spot] = word[n]; });
        lines.set(word, at);
      }
      if (lines.size < entries.length) continue;
      for (let cell = 0; cell < grid.length; cell++) grid[cell] ??= "BCDFGHKLMNPRSTVWYAEIOU"[below(22)];
      // Every word appears once, so the answer is never in two places.
      const text = [];
      for (let cell = 0; cell < grid.length; cell++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]]) {
        let line = "";
        for (let x = cell % width, y = Math.floor(cell / width); x >= 0 && y >= 0 && x < width && y < width; x += dx, y += dy) line += grid[y * width + x];
        text.push(line);
      }
      if (entries.some(([word]) => text.filter(line => line.startsWith(word)).length !== 1)) continue;
      if (text.some(line => /^(FUCK|SHIT|CUNT|DICK|COCK|TITS|PUSS|SLUT|RAPE|NUDE|ANUS|NIG{2}|WHORE|OLODO|MUMU|YANSH)/.test(line))) continue;
      const order = shuffle(entries);
      for (const [word] of order) paths.push(lines.get(word));
      return { id: id("words", ordinal), game: "words", ordinal, version: 1, width, height: width, cells: grid.map(letter => letter.charCodeAt(0) - 65), paths, extra: { title, clues: order.map(([, clue]) => clue) } };
    }
  });
}

function ayo() {
  return [[1, 6], [1, 3], [1, 0], [2, 2], [2, 0], [3, 1], [4, 0], [5, 0]].map(([depth, slip], i) => ({
    id: id("ayo", i + 1), game: "ayo", ordinal: i + 1, version: 1, width: 6, height: 2, cells: new Array(12).fill(4), extra: { depth, slip },
  }));
}

export const createPlayGameLevels = () => [...ayo(), ...pour(), ...lights(), ...words(), ...target()];

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const quote = value => value === undefined ? "null" : `'${JSON.stringify(value).replaceAll("'", "''")}'::jsonb`;
  const rows = createPlayGameLevels().map(l => `('${l.id}','${l.game}',${l.ordinal},${l.version},${l.width},${l.height ?? "null"},${quote(l.cells)},${quote(l.paths)},${quote(l.extra)})`);
  console.log(`insert into private.puzzle_levels(id,game,ordinal,version,width,height,cells,paths,extra) values\n${rows.join(",\n")};`);
}
