export type LocalizedText = Record<string, string> & { en: string };

export interface RawGuide {
  schemaVersion: 1;
  id: string;
  title: LocalizedText;
  zones: Array<{ id: string; aliases: string[]; title: LocalizedText }>;
  visits: Array<{
    id: string;
    zoneId: string;
    title?: LocalizedText;
    items: Array<{ id: string; text: LocalizedText }>;
    notes?: LocalizedText;
  }>;
}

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

function localized(value: unknown, path: string): LocalizedText {
  const translations = record(value, path);
  const result: Record<string, string> = {};
  for (const [locale, translation] of Object.entries(translations)) {
    result[locale] = text(translation, `${path}.${locale}`);
  }
  if (!("en" in result)) throw new Error(`${path}: English text is required`);
  return result as LocalizedText;
}

function array(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(`${path}: expected a non-empty array`);
  }
  return value;
}

function unique(id: string, ids: Set<string>, path: string): void {
  if (ids.has(id)) throw new Error(`${path}: duplicate ID "${id}"`);
  ids.add(id);
}

export function validateGuide(value: unknown): RawGuide {
  const input = record(value, "act-01.json");
  const id = text(input.id, "act-01.json.id");
  const context = `act-01.json (guide "${id}")`;
  if (input.schemaVersion !== 1) {
    throw new Error(`${context}: unsupported schemaVersion`);
  }

  const zoneIds = new Set<string>();
  const zones = array(input.zones, `${context}.zones`).map((entry, index) => {
    const path = `${context}.zones[${index}]`;
    const zone = record(entry, path);
    const zoneId = text(zone.id, `${path}.id`);
    unique(zoneId, zoneIds, path);
    return {
      id: zoneId,
      aliases: array(zone.aliases, `${path}.aliases`).map((alias, i) =>
        text(alias, `${path}.aliases[${i}]`),
      ),
      title: localized(zone.title, `${path}.title`),
    };
  });

  const visitIds = new Set<string>();
  const itemIds = new Set<string>();
  const visits = array(input.visits, `${context}.visits`).map(
    (entry, index) => {
      const path = `${context}.visits[${index}]`;
      const visit = record(entry, path);
      const visitId = text(visit.id, `${path}.id`);
      unique(visitId, visitIds, path);
      const zoneId = text(visit.zoneId, `${path}.zoneId`);
      if (!zoneIds.has(zoneId))
        throw new Error(`${path}: unknown zone ID "${zoneId}"`);
      const items = array(visit.items, `${path}.items`).map((itemEntry, i) => {
        const itemPath = `${path}.items[${i}]`;
        const item = record(itemEntry, itemPath);
        const itemId = text(item.id, `${itemPath}.id`);
        unique(itemId, itemIds, itemPath);
        return { id: itemId, text: localized(item.text, `${itemPath}.text`) };
      });
      return {
        id: visitId,
        zoneId,
        title:
          visit.title === undefined
            ? undefined
            : localized(visit.title, `${path}.title`),
        items,
        notes:
          visit.notes === undefined
            ? undefined
            : localized(visit.notes, `${path}.notes`),
      };
    },
  );

  return {
    schemaVersion: 1,
    id,
    title: localized(input.title, `${context}.title`),
    zones,
    visits,
  };
}

export function selectText(
  translations: LocalizedText,
  locale: string,
): string {
  return translations[locale] ?? translations.en;
}

export function findVisit(guide: RawGuide, zone: string) {
  const normalized = zone.toLowerCase();
  return guide.visits.find((visit) => {
    const guideZone = guide.zones.find(
      (candidate) => candidate.id === visit.zoneId,
    )!;
    return (
      guideZone.id.toLowerCase() === normalized ||
      guideZone.aliases.some((alias) => alias.toLowerCase() === normalized)
    );
  });
}
