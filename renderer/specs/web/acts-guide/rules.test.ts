import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import type { LoadZoneEvent, PermanentBonusEvent } from "@ipc/types";
import { validateGuide } from "@/web/acts-guide/guide";
import {
  evaluateAutoComplete,
  guideZoneMatches,
  shouldApplyAutomatic,
} from "@/web/acts-guide/rules";

const guide = validateGuide(
  JSON.parse(
    fs.readFileSync(
      path.resolve(__dirname, "../../../public/data/acts-guide/guide.json"),
      "utf8",
    ) as string,
  ) as unknown,
);
const items = guide.acts.flatMap((act) =>
  act.visits.flatMap((visit) => visit.items),
);
const beira = items.find((item) => item.id === "clearfell-beira")!;
const travel = items.find(
  (item) => item.id === "the-grelwood-grim-tangle-travel",
)!;

function bonus(
  overrides: Partial<PermanentBonusEvent> = {},
): PermanentBonusEvent {
  return {
    type: "permanent-bonus",
    ts: 1,
    ms: 1,
    charName: "Test Character",
    permanentBonus: "+10% to [Resistances|Cold Resistance].",
    ...overrides,
  };
}

function loadZone(zone: string): LoadZoneEvent {
  return { type: "load-zone", ts: 1, ms: 1, zone, areaLevel: 7, seed: 1 };
}

describe("Acts Guide automatic rules", () => {
  it("completes Beira only for the exact character, bonus, and zone", () => {
    expect(
      evaluateAutoComplete(
        guide,
        beira.autoComplete!,
        bonus(),
        "Test Character",
        "g1_2",
      ),
    ).toBe(true);
    expect(
      evaluateAutoComplete(
        guide,
        beira.autoComplete!,
        bonus({ permanentBonus: "+10% to [Resistances|Fire Resistance]" }),
        "Test Character",
        "g1_2",
      ),
    ).toBe(false);
    expect(
      evaluateAutoComplete(
        guide,
        beira.autoComplete!,
        bonus({ charName: "Other Character" }),
        "Test Character",
        "g1_2",
      ),
    ).toBe(false);
    expect(
      evaluateAutoComplete(
        guide,
        beira.autoComplete!,
        bonus(),
        "Test Character",
        "g1_4",
      ),
    ).toBe(false);
    expect(
      evaluateAutoComplete(guide, beira.autoComplete!, bonus(), null, "g1_2"),
    ).toBe(false);
  });

  it("completes travel only on arrival in The Grim Tangle", () => {
    expect(
      evaluateAutoComplete(
        guide,
        travel.autoComplete!,
        loadZone("G1_6"),
        "Test Character",
        "g1_4",
      ),
    ).toBe(true);
    expect(
      evaluateAutoComplete(
        guide,
        travel.autoComplete!,
        loadZone("g1_4"),
        "Test Character",
        "g1_4",
      ),
    ).toBe(false);
  });

  it("matches configured zone IDs and aliases in either position", () => {
    expect(guideZoneMatches(guide, "clearfell", "G1_2")).toBe(true);
    expect(guideZoneMatches(guide, "The Grim Tangle", "g1_6")).toBe(true);
    expect(guideZoneMatches(guide, "g1_5", "g1_6")).toBe(false);
  });

  it("is idempotent and preserves manual completion and manual override", () => {
    expect(shouldApplyAutomatic([], "custom-item")).toBe(true);
    expect(
      shouldApplyAutomatic(
        [{ id: "custom-item", source: "automatic" }],
        "custom-item",
      ),
    ).toBe(false);
    expect(
      shouldApplyAutomatic(
        [{ id: "custom-item", source: "manual" }],
        "custom-item",
      ),
    ).toBe(false);
    expect(
      shouldApplyAutomatic(
        [{ id: "custom-item", source: "manual-override" }],
        "custom-item",
      ),
    ).toBe(false);
  });
});
