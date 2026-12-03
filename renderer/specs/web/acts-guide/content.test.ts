import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { findZone, validateGuide } from "@/web/acts-guide/guide";

const guide = validateGuide(
  JSON.parse(
    fs.readFileSync(
      path.resolve(__dirname, "../../../../specs/mvp-1.0.0/content/guide.json"),
      "utf8",
    ),
  ) as unknown,
);

describe("Converted acts 1-4 content", () => {
  it("converts every raw table row into a visit in row order", () => {
    expect(guide.acts.map((act) => act.visits.length)).toEqual([
      25, 27, 28, 22,
    ]);
    expect(guide.acts.flatMap((act) => act.visits)).toHaveLength(102);
    expect(guide.acts[0].visits[0].id).toBe("act-1-r01");
    expect(guide.acts[3].visits.at(-1)?.id).toBe("act-4-r22");
  });

  it("flags the four optional rows and attaches the preceding notes", () => {
    const optional = guide.acts.flatMap((act) =>
      act.visits.filter((visit) => visit.optional).map((visit) => visit.id),
    );
    expect(optional).toEqual([
      "act-1-r23",
      "act-2-r03",
      "act-2-r06",
      "act-3-r06",
    ]);
    const notes = (id: string) =>
      guide.acts.flatMap((act) => act.visits).find((visit) => visit.id === id)
        ?.notes;
    expect(notes("act-1-r22")).toContain(
      "Зона The Manor Ramparts опциональна.",
    );
    expect(notes("act-2-r02")).toContain("Зона Mawdun Quarry опциональна.");
    expect(notes("act-2-r05")).toContain("Зона Traitor's Passage опциональна.");
    expect(notes("act-3-r05")).toContain("Зона Infested Barrens опциональна.");
  });

  it("keeps empty-action rows as one empty item and drops the order prefix", () => {
    const empty = guide.acts
      .flatMap((act) => act.visits)
      .filter((visit) => visit.items.length === 1 && visit.items[0].text === "")
      .map((visit) => visit.id);
    expect(empty).toEqual([
      "act-2-r10",
      "act-2-r11",
      "act-2-r12",
      "act-2-r23",
      "act-3-r05",
      "act-4-r04",
      "act-4-r20",
    ]);
    const grelwood = guide.acts[0].visits.find(
      (visit) => visit.id === "act-1-r04",
    )!;
    expect(grelwood.items[0].text.startsWith("Находим Areagne's Hut")).toBe(
      true,
    );
  });

  it("maps verified log IDs and leaves unverified zones explicit", () => {
    expect(findZone(guide, "G2_2")?.zone.id).toBe("traitors-passage");
    expect(findZone(guide, "G2_3")?.zone.id).toBe("the-halani-gates");
    expect(findZone(guide, "G1_1")?.zone.id).toBe("the-riverbank");
    expect(findZone(guide, "G1_13_2")?.zone.id).toBe("ogham-village");
    expect(findZone(guide, "Abyss_Intro")?.zone.id).toBe("lightless-passage");
    expect(findZone(guide, "G3_3")?.zone.id).toBe("jungle-ruins");
    expect(findZone(guide, "G4_11_1b")?.zone.id).toBe("ngakanu");
    expect(findZone(guide, "G4_8b")?.zone.id).toBe("arastas");
    expect(
      guide.acts
        .flatMap((act) => act.zones)
        .every((zone) => zone.aliases.length > 1),
    ).toBe(true);
    expect(findZone(guide, "G2_999")).toBeUndefined();
  });
});
