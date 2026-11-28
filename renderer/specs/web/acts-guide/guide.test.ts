import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  findVisit,
  selectText,
  validateGuide,
  validateGuideDetailed,
} from "@/web/acts-guide/guide";

const source = JSON.parse(
  fs.readFileSync(
    path.resolve(__dirname, "../../../public/data/acts-guide/act-01.json"),
    "utf8",
  ),
) as unknown;

function validGuide() {
  return JSON.parse(JSON.stringify(source)) as Record<string, any>;
}

describe("Acts Guide content", () => {
  it("preserves nine visits, thirteen items, aliases, and localization fallback", () => {
    const guide = validateGuide(source);
    expect(guide.visits).toHaveLength(9);
    expect(guide.visits.flatMap((visit) => visit.items)).toHaveLength(13);
    expect(findVisit(guide, "G1_TOWN")?.id).toBe("clearfell-encampment-first");
    expect(findVisit(guide, "the-grelwood")?.id).toBe("the-grelwood-initial");
    expect(findVisit(guide, "G1_999")).toBeUndefined();
    expect(selectText(guide.title, "ru")).toBe("Акт 1");
    expect(selectText(guide.title, "de")).toBe("Act 1");
  });

  it("configures exactly two automatic items and eleven plain guidance items", () => {
    const guide = validateGuide(source);
    const items = guide.visits.flatMap((visit) => visit.items);
    const automatic = items.filter((item) => item.autoComplete);
    expect(automatic.map((item) => item.id)).toEqual([
      "clearfell-beira",
      "the-grelwood-grim-tangle-travel",
    ]);
    expect(items).toHaveLength(13);
    expect(automatic[0].autoComplete).toEqual({
      event: "permanent-bonus",
      zone: "g1_2",
      permanentBonus: "+10% to [Resistances|Cold Resistance].",
    });
  });

  it("keeps an item readable but disables its invalid automatic rule", () => {
    const custom = validGuide();
    custom.visits[2].items[1].autoComplete.permanentBonus = "";
    const { guide, errors } = validateGuideDetailed(custom);
    const item = guide.visits[2].items[1];
    expect(item.text.en).toContain("Beira");
    expect(item.autoComplete).toBeUndefined();
    expect(errors[0]).toContain("visits[2].items[1].autoComplete");
  });

  it("accepts supported rules on custom item IDs", () => {
    const custom = validGuide();
    custom.visits[0].items[0] = {
      id: "my-custom-step",
      text: { en: "My custom step" },
      autoComplete: { event: "load-zone", zone: "g1_1" },
    };
    const { guide, errors } = validateGuideDetailed(custom);
    expect(errors).toEqual([]);
    expect(guide.visits[0].items[0].autoComplete).toEqual({
      event: "load-zone",
      zone: "g1_1",
    });
  });

  it.each([
    [
      "schema version",
      (guide: any) => (guide.schemaVersion = 3),
      "unsupported schemaVersion",
    ],
    [
      "missing English",
      (guide: any) => delete guide.title.en,
      "English text is required",
    ],
    [
      "empty visits",
      (guide: any) => (guide.visits = []),
      "expected a non-empty array",
    ],
    [
      "duplicate zones",
      (guide: any) => (guide.zones[1].id = guide.zones[0].id),
      "duplicate ID",
    ],
    [
      "unknown zone",
      (guide: any) => (guide.visits[0].zoneId = "missing"),
      "unknown zone ID",
    ],
  ])("rejects %s with context", (_name, change, message) => {
    const guide = validGuide();
    change(guide);
    expect(() => validateGuide(guide)).toThrow(message);
  });
});
