export type LocalizedText = Record<string, string> & { en: string };

export type AutoCompleteRule =
  | {
      event: "permanent-bonus";
      permanentBonus: string;
      zone?: string;
    }
  | {
      event: "load-zone";
      zone: string;
    };

export interface GuideZone {
  id: string;
  aliases: string[];
  title: LocalizedText;
}

export interface GuideItem {
  id: string;
  text: string;
  autoComplete?: AutoCompleteRule;
}

export interface GuideVisit {
  id: string;
  zoneId: string;
  title?: string;
  optional: boolean;
  items: GuideItem[];
  notes?: string;
}

export interface GuideAct {
  id: string;
  title: string;
  zones: GuideZone[];
  visits: GuideVisit[];
}

export interface RawGuide {
  schemaVersion: 3;
  acts: GuideAct[];
}

export interface ZoneMatch {
  act: GuideAct;
  zone: GuideZone;
}

export const emptyGuideTemplate = (): RawGuide => ({
  schemaVersion: 3,
  acts: [],
});

function record(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${path}: expected an object`);
  }
  return value as Record<string, unknown>;
}

function text(value: unknown, path: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${path}: expected a non-empty string`);
  }
  return value;
}

function displayText(value: unknown, path: string): string {
  if (typeof value !== "string") {
    throw new Error(`${path}: expected a string`);
  }
  return value;
}

function localized(value: unknown, path: string): LocalizedText {
  const translations = record(value, path);
  const result: Record<string, string> = {};
  for (const [locale, translation] of Object.entries(translations)) {
    result[locale] = text(translation, `${path}.${locale}`);
  }
  if (!("en" in result)) throw new Error(`${path}: English text is required`);
  return result as LocalizedText;
}

function list(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) {
    throw new Error(`${path}: expected an array`);
  }
  return value;
}

function nonEmptyList(value: unknown, path: string): unknown[] {
  const entries = list(value, path);
  if (entries.length === 0) {
    throw new Error(`${path}: expected a non-empty array`);
  }
  return entries;
}

function unique(value: string, ids: Set<string>, path: string): void {
  if (ids.has(value)) throw new Error(`${path}: duplicate ID "${value}"`);
  ids.add(value);
}

function automaticRule(
  value: unknown,
  path: string,
): AutoCompleteRule | undefined {
  if (value === undefined) return undefined;
  const rule = record(value, path);
  if (rule.event === "permanent-bonus") {
    return {
      event: rule.event,
      permanentBonus: text(rule.permanentBonus, `${path}.permanentBonus`),
      zone:
        rule.zone === undefined ? undefined : text(rule.zone, `${path}.zone`),
    };
  }
  if (rule.event === "load-zone") {
    return {
      event: rule.event,
      zone: text(rule.zone, `${path}.zone`),
    };
  }
  throw new Error(`${path}.event: unsupported automatic event`);
}

export function validateGuide(value: unknown): RawGuide {
  const input = record(value, "guide.json");
  if (input.schemaVersion !== 3) {
    throw new Error("guide.json: unsupported schemaVersion");
  }
  if (!Array.isArray(input.acts)) {
    throw new Error("guide.json.acts: expected an array");
  }

  const actIds = new Set<string>();
  const zoneIds = new Set<string>();
  const nameOwners = new Map<string, string>();
  const claimName = (name: string, zoneId: string, path: string) => {
    const key = name.toLowerCase();
    const owner = nameOwners.get(key);
    if (owner !== undefined && owner !== zoneId) {
      throw new Error(`${path}: duplicate ID "${name}"`);
    }
    nameOwners.set(key, zoneId);
  };
  const visitIds = new Set<string>();
  const itemIds = new Set<string>();

  const acts = input.acts.map((entry, actIndex) => {
    const actPath = `guide.json.acts[${actIndex}]`;
    const act = record(entry, actPath);
    const actId = text(act.id, `${actPath}.id`);
    unique(actId, actIds, actPath);
    const actZoneIds = new Set<string>();
    const zones = nonEmptyList(act.zones, `${actPath}.zones`).map(
      (zoneEntry, zoneIndex) => {
        const zonePath = `${actPath}.zones[${zoneIndex}]`;
        const zone = record(zoneEntry, zonePath);
        const zoneId = text(zone.id, `${zonePath}.id`);
        unique(zoneId, zoneIds, zonePath);
        claimName(zoneId, zoneId, zonePath);
        const aliases = list(zone.aliases, `${zonePath}.aliases`).map(
          (alias, aliasIndex) => {
            const aliasText = text(alias, `${zonePath}.aliases[${aliasIndex}]`);
            claimName(aliasText, zoneId, zonePath);
            return aliasText;
          },
        );
        actZoneIds.add(zoneId);
        return {
          id: zoneId,
          aliases,
          title: localized(zone.title, `${zonePath}.title`),
        };
      },
    );

    const zoneVisitCounts = new Map<string, number>(
      zones.map((zone) => [zone.id, 0]),
    );
    const visits = nonEmptyList(act.visits, `${actPath}.visits`).map(
      (visitEntry, visitIndex) => {
        const visitPath = `${actPath}.visits[${visitIndex}]`;
        const visit = record(visitEntry, visitPath);
        const visitId = text(visit.id, `${visitPath}.id`);
        unique(visitId, visitIds, visitPath);
        const zoneId = text(visit.zoneId, `${visitPath}.zoneId`);
        if (!actZoneIds.has(zoneId)) {
          throw new Error(
            `${visitPath}: unknown zone ID "${zoneId}" in act "${actId}"`,
          );
        }
        zoneVisitCounts.set(zoneId, zoneVisitCounts.get(zoneId)! + 1);
        const items = nonEmptyList(visit.items, `${visitPath}.items`).map(
          (itemEntry, itemIndex) => {
            const itemPath = `${visitPath}.items[${itemIndex}]`;
            const item = record(itemEntry, itemPath);
            const itemId = text(item.id, `${itemPath}.id`);
            unique(itemId, itemIds, itemPath);
            return {
              id: itemId,
              text: displayText(item.text, `${itemPath}.text`),
              autoComplete: automaticRule(
                item.autoComplete,
                `${itemPath}.autoComplete`,
              ),
            };
          },
        );
        if (
          visit.optional !== undefined &&
          typeof visit.optional !== "boolean"
        ) {
          throw new Error(`${visitPath}.optional: expected a boolean`);
        }
        return {
          id: visitId,
          zoneId,
          title:
            visit.title === undefined
              ? undefined
              : displayText(visit.title, `${visitPath}.title`),
          optional: visit.optional === true,
          items,
          notes:
            visit.notes === undefined
              ? undefined
              : displayText(visit.notes, `${visitPath}.notes`),
        };
      },
    );

    for (const zone of zones) {
      if (zoneVisitCounts.get(zone.id) === 0) {
        throw new Error(`${actPath}: zone "${zone.id}" has no visits`);
      }
    }

    return {
      id: actId,
      title: displayText(act.title, `${actPath}.title`),
      zones,
      visits,
    };
  });

  return { schemaVersion: 3, acts };
}

export function selectText(
  translations: LocalizedText,
  locale: string,
): string {
  return translations[locale] ?? translations.en;
}

export function findZone(guide: RawGuide, zone: string): ZoneMatch | undefined {
  const normalized = zone.toLowerCase();
  for (const act of guide.acts) {
    for (const candidate of act.zones) {
      if (
        candidate.id.toLowerCase() === normalized ||
        candidate.aliases.some((alias) => alias.toLowerCase() === normalized)
      ) {
        return { act, zone: candidate };
      }
    }
  }
  return undefined;
}

export function visitsOfZone(act: GuideAct, zoneId: string): GuideVisit[] {
  return act.visits.filter((visit) => visit.zoneId === zoneId);
}

/**
 * Selects the visit for a zone by its entry counter. Counter 0 means the zone
 * has not been entered yet (the startup display); it resolves to the first visit.
 */
export function selectVisitByCounter(
  act: GuideAct,
  zoneId: string,
  counter: number,
): GuideVisit | undefined {
  const visits = visitsOfZone(act, zoneId);
  if (visits.length === 0) return undefined;
  const position = Math.min(Math.max(counter, 1), visits.length);
  return visits[position - 1];
}
