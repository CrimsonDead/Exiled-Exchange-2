import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  findZone,
  selectText,
  selectVisitByCounter,
  validateGuide,
} from "@/web/acts-guide/guide";

const source = JSON.parse(
  fs.readFileSync(
    path.resolve(__dirname, "../../../public/data/acts-guide/guide.json"),
    "utf8",
  ),
) as unknown;

function validGuide() {
  return JSON.parse(JSON.stringify(source)) as Record<string, any>;
}

function twoActGuide() {
  const guide = validGuide();
  guide.acts.push({
    id: "act-02",
    title: "Акт 2",
    zones: [
      {
        id: "vastiri-outskirts",
        aliases: ["Vastiri Outskirts", "G2_1"],
        title: { en: "Vastiri Outskirts" },
      },
    ],
    visits: [
      {
        id: "act-2-r01",
        zoneId: "vastiri-outskirts",
        items: [{ id: "act-2-r01-raided-camp", text: "Raided Camp" }],
      },
    ],
  });
  return guide;
}

describe("Acts Guide content", () => {
  it("validates the bundled guide and keeps localization fallback", () => {
    const guide = validateGuide(source);
    expect(guide.acts).toHaveLength(1);
    expect(guide.acts[0].visits).toHaveLength(9);
    expect(guide.acts[0].visits.flatMap((visit) => visit.items)).toHaveLength(
      13,
    );
    expect(findZone(guide, "G1_TOWN")?.zone.id).toBe("clearfell-encampment");
    expect(findZone(guide, "the-grelwood")?.zone.id).toBe("the-grelwood");
    expect(findZone(guide, "G1_999")).toBeUndefined();
    expect(selectText(findZone(guide, "g1_1")!.zone.title, "ru")).toBe(
      "The Riverbank",
    );
    expect(selectText({ en: "Act 1" }, "de")).toBe("Act 1");
  });

  it("accepts a multi-act file and finds zones across acts", () => {
    const guide = validateGuide(twoActGuide());
    expect(guide.acts.map((act) => act.id)).toEqual(["act-01", "act-02"]);
    expect(findZone(guide, "g2_1")?.act.id).toBe("act-02");
  });

  it("accepts an empty acts array", () => {
    expect(validateGuide({ schemaVersion: 3, acts: [] }).acts).toEqual([]);
  });

  it("selects visits by counter with the last visit as the ceiling", () => {
    const guide = validateGuide(source);
    const act = guide.acts[0];
    const zone = "clearfell-encampment";
    expect(selectVisitByCounter(act, zone, 0)?.id).toBe(
      "clearfell-encampment-first",
    );
    expect(selectVisitByCounter(act, zone, 1)?.id).toBe(
      "clearfell-encampment-first",
    );
    expect(selectVisitByCounter(act, zone, 2)?.id).toBe(
      "clearfell-encampment-second",
    );
    expect(selectVisitByCounter(act, zone, 3)?.id).toBe(
      "clearfell-encampment-third",
    );
    expect(selectVisitByCounter(act, zone, 9)?.id).toBe(
      "clearfell-encampment-third",
    );
  });

  it("marks optional visits and defaults the flag to false", () => {
    const guide = validGuide();
    guide.acts[0].visits[0].optional = true;
    const validated = validateGuide(guide);
    expect(validated.acts[0].visits[0].optional).toBe(true);
    expect(validated.acts[0].visits[1].optional).toBe(false);
  });

  it.each([
    [
      "schema version",
      (guide: any) => {
        guide.schemaVersion = 2;
      },
      "unsupported schemaVersion",
    ],
    [
      "missing acts",
      (guide: any) => {
        delete guide.acts;
      },
      "guide.json.acts: expected an array",
    ],
    [
      "missing English zone title",
      (guide: any) => {
        delete guide.acts[0].zones[0].title.en;
      },
      "English text is required",
    ],
    [
      "empty visits",
      (guide: any) => {
        guide.acts[0].visits = [];
      },
      "expected a non-empty array",
    ],
    [
      "duplicate zone IDs across acts",
      (guide: any) => {
        guide.acts.push(twoActGuide().acts[1]);
        guide.acts[1].zones[0].id = guide.acts[0].zones[0].id;
      },
      "duplicate ID",
    ],
    [
      "duplicate alias across acts",
      (guide: any) => {
        guide.acts.push(twoActGuide().acts[1]);
        guide.acts[1].zones[0].aliases = ["g1_1"];
      },
      "duplicate ID",
    ],
    [
      "duplicate visit IDs across acts",
      (guide: any) => {
        guide.acts.push(twoActGuide().acts[1]);
        guide.acts[1].visits[0].id = "riverbank-initial";
      },
      "duplicate ID",
    ],
    [
      "duplicate item IDs across acts",
      (guide: any) => {
        guide.acts.push(twoActGuide().acts[1]);
        guide.acts[1].visits[0].items[0].id = "riverbank-miller";
      },
      "duplicate ID",
    ],
    [
      "visit zone from another act",
      (guide: any) => {
        guide.acts.push(twoActGuide().acts[1]);
        guide.acts[1].visits[0].zoneId = "the-riverbank";
      },
      "unknown zone ID",
    ],
    [
      "unknown zone",
      (guide: any) => {
        guide.acts[0].visits[0].zoneId = "missing";
      },
      "unknown zone ID",
    ],
    [
      "zone without visits",
      (guide: any) => {
        guide.acts[0].zones.push({
          id: "empty-zone",
          aliases: [],
          title: { en: "Empty" },
        });
      },
      "has no visits",
    ],
    [
      "non-boolean optional flag",
      (guide: any) => {
        guide.acts[0].visits[0].optional = "yes";
      },
      "expected a boolean",
    ],
    [
      "invalid automatic rule",
      (guide: any) => {
        guide.acts[0].visits[2].items[1].autoComplete.permanentBonus = "";
      },
      "permanentBonus",
    ],
  ])("rejects %s with context", (_name, change, message) => {
    const guide = validGuide();
    change(guide);
    expect(() => validateGuide(guide)).toThrow(message);
  });
});
