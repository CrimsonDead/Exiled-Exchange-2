import type { ActsGuideItemState, ClientLogEvent } from "@ipc/types";
import type { AutoCompleteRule, RawGuide } from "./guide";

function sameZone(left: string, right: string): boolean {
  return left.toLowerCase() === right.toLowerCase();
}

export function guideZoneMatches(
  guide: RawGuide,
  expected: string,
  actual: string,
): boolean {
  return guide.zones.some(
    (zone) =>
      [zone.id, ...zone.aliases].some((alias) => sameZone(alias, expected)) &&
      [zone.id, ...zone.aliases].some((alias) => sameZone(alias, actual)),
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
