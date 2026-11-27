import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { findVisit, selectText, validateGuide } from "@/web/acts-guide/guide";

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

  it.each([
    [
      "schema version",
      (guide: any) => (guide.schemaVersion = 2),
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
