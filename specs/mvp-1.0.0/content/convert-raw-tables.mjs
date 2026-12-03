// Converts the raw act tables in ./source into one schema 3 guide file.
// Usage: node convert-raw-tables.mjs [output-path]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const outputPath = process.argv[2] ?? path.join(here, "guide.json");

// Verified or route-derived log area IDs per zone base name (see SOL-013).
// Zones without an entry keep empty aliases until verified from logs.
const logAliases = {
  "The Riverbank": ["g1_1"],
  "Clearfell Encampment": ["g1_town"],
  Clearfell: ["g1_2"],
  "The Grelwood": ["g1_4"],
  "The Red Vale": ["g1_5"],
  "The Grim Tangle": ["g1_6"],
  "Cemetery of the Eternals": ["g1_7"],
  "Mausoleum of the Praetor": ["g1_8"],
  "Tomb of the Consort": ["g1_9"],
  "Hunting Grounds": ["g1_11"],
  "Ogham Farmlands": ["g1_12"],
  Freythorn: ["g1_13_1"],
  "The Ardura Caravan": ["g2_town"],
  "Vastiri Outskirts": ["g2_1"],
  "Mawdun Quarry": ["g2_10_1"],
  "Mawdun Mine": ["g2_10_2"],
  "Traitor's Passage": ["g2_2"],
  "The Halani Gates": ["g2_3", "g2_3a"],
  "Mastodon Badlands": ["g2_13", "g2_5_1"],
  "Sandswept Marsh": ["g3_1"],
  "Ziggurat Encampment": ["g3_town"],
  Kingsmarch: ["g4_town"],
  "Ogham Village": ["g1_13_2"],
  "The Manor Ramparts": ["g1_14"],
  "Ogham Manor": ["g1_15"],
  "Lightless Passage": ["abyss_intro"],
  "The Well of Souls": ["abyss_hub"],
  "The Bone Pits": ["g2_5_2"],
  Keth: ["g2_4_1"],
  "The Lost City": ["g2_4_2"],
  "Buried Shrines": ["g2_4_3"],
  "Valley of the Titans": ["g2_6"],
  "The Titan Grotto": ["g2_7"],
  Deshar: ["g2_8"],
  "Path of Mourning": ["g2_9_1"],
  "The Spires of Deshar": ["g2_9_2"],
  Dreadnought: ["g2_12"],
  "Jungle Ruins": ["g3_3"],
  "The Venom Crypts": ["g3_4"],
  "Infested Barrens": ["g3_2_1"],
  "Chimeral Wetlands": ["g3_5"],
  "Jiquani's Machinarium": ["g3_6_1"],
  "Jiquani's Sanctum": ["g3_6_2"],
  "The Matlan Waterways": ["g3_2_2"],
  "The Azak Bog": ["g3_7"],
  "The Drowned City": ["g3_8"],
  "The Molten Vault": ["g3_9"],
  "Apex of Filth": ["g3_11"],
  "Temple of Kopec": ["g3_12"],
  Utzaal: ["g3_14"],
  Aggorat: ["g3_16"],
  "The Black Chambers": ["g3_17"],
  "Isle of Kin": ["g4_1_1"],
  "Volcanic Warrens": ["g4_1_2"],
  "Kedge Bay": ["g4_2_1"],
  "Journey's End": ["g4_2_2"],
  "Whakapanu Island": ["g4_3_1"],
  "Singing Caverns": ["g4_3_2"],
  "Shrike Island": ["g4_7"],
  "Abandoned Prison": ["g4_5_1"],
  "Solitary Confinement": ["g4_5_2"],
  "Eye of Hinekora": ["g4_4_1"],
  "Halls of the Dead": ["g4_4_2"],
  "Trial of the Ancestors": ["g4_4_3"],
  Arastas: ["g4_8b"],
  "The Excavation": ["g4_10"],
  Ngakanu: ["g4_11_1b"],
  "Heart of the Tribe": ["g4_11_2"],
};

const expectedRows = { 1: 25, 2: 27, 3: 28, 4: 22 };
const actFiles = [1, 2, 3, 4].map((n) => ({
  act: n,
  file: path.join(here, "source", `act_${n}_raw.md`),
}));

const errors = [];
const report = [];

const pad = (n) => String(n).padStart(2, "0");
const slug = (name) =>
  name
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const baseName = (location) => location.replace(/\s*\([^()]*\)\s*$/, "").trim();
const cellText = (cell) =>
  cell
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

function parseActions(cell) {
  const lines = cell
    .split(/<br\s*\/?>/i)
    .map((line) => line.trim())
    .filter(Boolean);
  const steps = [];
  for (const line of lines) {
    if (/^Любой порядок:?$/.test(line)) continue;
    const numbered = line.match(/^\d+\.\s*(.*)$/);
    const text = (numbered ? numbered[1] : line)
      .replace(/^Любой порядок:\s*/, "")
      .trim();
    if (/\s\d+\.\s/.test(text)) {
      errors.push(`Unsplit numbered marker in step: ${text}`);
    }
    steps.push(text);
  }
  return steps;
}

const zoneIds = new Map(); // slug -> base name, to catch cross-act collisions
const acts = [];
const allVisitIds = new Set();

for (const { act, file } of actFiles) {
  const source = fs.readFileSync(file, "utf8");
  const rows = source
    .split(/\r?\n/)
    .filter((line) => /^\|\s*\d+\s*\|/.test(line));
  const zones = new Map();
  const visits = [];
  const optionalRows = [];
  const emptyRows = [];

  if (rows.length !== expectedRows[act]) {
    errors.push(
      `Act ${act}: expected ${expectedRows[act]} rows, found ${rows.length}`,
    );
  }

  rows.forEach((line, index) => {
    const cells = line
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim());
    if (cells.length !== 4) {
      errors.push(
        `Act ${act} row ${index + 1}: expected 4 cells, found ${cells.length}`,
      );
      return;
    }
    const [numberCell, locationCell, actionCell, notesCell] = cells;
    const rowNumber = Number(numberCell);
    if (rowNumber !== index + 1) {
      errors.push(`Act ${act}: row ${index + 1} is numbered ${rowNumber}`);
    }
    const name = baseName(locationCell);
    const zoneKey = `${act}:${name}`;
    if (!zones.has(zoneKey)) {
      const zoneId = slug(name);
      const owner = zoneIds.get(zoneId);
      if (owner !== undefined && owner !== name) {
        errors.push(`Zone ID "${zoneId}" collides: "${owner}" and "${name}"`);
      }
      zoneIds.set(zoneId, name);
      zones.set(zoneKey, {
        id: zoneId,
        aliases: [name, ...(logAliases[name] ?? [])],
        title: { en: name },
      });
    }
    const visitId = `act-${act}-r${pad(rowNumber)}`;
    if (allVisitIds.has(visitId)) errors.push(`Duplicate visit ID ${visitId}`);
    allVisitIds.add(visitId);

    const steps = parseActions(actionCell);
    const optionalSteps = steps.filter((step) => /^Опционально:/.test(step));
    const isOptional =
      steps.length > 0 && optionalSteps.length === steps.length;
    if (isOptional) optionalRows.push(rowNumber);
    if (steps.length === 0) emptyRows.push(rowNumber);

    const items = (steps.length ? steps : [""]).map((step, itemIndex) => ({
      id: `${visitId}-i${pad(itemIndex + 1)}`,
      text: isOptional ? step.replace(/^Опционально:\s*/, "") : step,
    }));

    const notes = cellText(notesCell);
    visits.push({
      id: visitId,
      zoneId: zones.get(zoneKey).id,
      optional: isOptional,
      items,
      ...(notes ? { notes } : {}),
      zoneName: name,
    });
  });

  for (const rowNumber of optionalRows) {
    const index = rowNumber - 1;
    const previous = visits[index - 1];
    const visit = visits[index];
    if (!previous) {
      errors.push(
        `Act ${act} row ${rowNumber}: optional visit has no preceding row`,
      );
      continue;
    }
    const sentence = `Зона ${visit.zoneName} опциональна.`;
    previous.notes = previous.notes
      ? `${previous.notes} ${sentence}`
      : sentence;
  }

  acts.push({
    id: `act-${pad(act)}`,
    title: `Акт ${act}`,
    zones: [...zones.values()],
    visits: visits.map(({ zoneName, ...visit }) => visit),
  });

  const unaliased = [...zones.values()]
    .filter((zone) => zone.aliases.length === 1)
    .map((zone) => zone.title.en);
  report.push({
    act,
    rows: rows.length,
    zones: zones.size,
    optionalRows,
    emptyRows,
    unaliased,
  });
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

const guide = { schemaVersion: 3, acts };
fs.writeFileSync(outputPath, JSON.stringify(guide, null, 2) + "\n", "utf8");

for (const entry of report) {
  console.log(
    `Act ${entry.act}: ${entry.rows} rows, ${entry.zones} zones, optional rows ${entry.optionalRows.join(", ") || "none"}, empty-action rows ${entry.emptyRows.join(", ") || "none"}`,
  );
  console.log(
    `  zones without log aliases: ${entry.unaliased.join(", ") || "none"}`,
  );
}
console.log(`Wrote ${outputPath}`);
