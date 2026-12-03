import type { ActsGuideItemState, ClientLogEvent } from "@ipc/types";
import { findZone, type AutoCompleteRule, type RawGuide } from "./guide";

export function guideZoneMatches(
  guide: RawGuide,
  expected: string,
  actual: string,
): boolean {
  const expectedZone = findZone(guide, expected);
  return (
    expectedZone !== undefined &&
    findZone(guide, actual)?.zone.id === expectedZone.zone.id
  );
}

export function shouldApplyAutomatic(
  items: ActsGuideItemState[],
  itemId: string,
): boolean {
  return !items.some((item) => item.id === itemId);
}

export function evaluateAutoComplete(
  guide: RawGuide,
  rule: AutoCompleteRule,
  event: ClientLogEvent,
  characterName: string | null,
  currentZone: string | null,
): boolean {
  if (!characterName) return false;
  if (rule.event === "load-zone") {
    return (
      event.type === "load-zone" &&
      guideZoneMatches(guide, rule.zone, event.zone)
    );
  }
  if (event.type !== "permanent-bonus") return false;
  const eventCharacter = event.charName.trim().replace(/^:\s*/, "");
  return (
    eventCharacter === characterName &&
    event.permanentBonus === rule.permanentBonus &&
    (!rule.zone ||
      (currentZone !== null && guideZoneMatches(guide, rule.zone, currentZone)))
  );
}
