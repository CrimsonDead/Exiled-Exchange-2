import type { ServerEvents } from "../server";
import type {
  ActsGuideCompletionSource,
  ActsGuideOperation,
  ActsGuideSnapshot,
} from "../../../ipc/types";
import { app } from "electron";
import fs from "fs/promises";
import path from "path";

interface GuideProgress {
  items: Record<string, { source: ActsGuideCompletionSource }>;
}

interface CharacterProgress {
  guides: Record<string, GuideProgress>;
}

interface ChecklistData {
  schemaVersion: 2;
  characters: Record<string, CharacterProgress>;
}

const emptyData = (): ChecklistData => ({
  schemaVersion: 2,
  characters: Object.create(null) as Record<string, CharacterProgress>,
});

function object(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Checklist progress must contain JSON objects.");
  }
  return value as Record<string, unknown>;
}

function id(value: unknown, kind: string): string {
  if (typeof value !== "string" || !value || value.trim() !== value) {
    throw new Error(`Checklist progress contains an invalid ${kind} ID.`);
  }
  return value;
}

function source(value: unknown): ActsGuideCompletionSource {
  if (
    value !== "manual" &&
    value !== "automatic" &&
    value !== "manual-override"
  ) {
    throw new Error(
      "Checklist progress contains an invalid completion source.",
    );
  }
  return value;
}

function emptyGuides(): CharacterProgress["guides"] {
  return Object.create(null) as CharacterProgress["guides"];
}

function emptyItems(): GuideProgress["items"] {
  return Object.create(null) as GuideProgress["items"];
}

function parseData(input: unknown): ChecklistData {
  const root = object(input);
  if (root.schemaVersion !== 1 && root.schemaVersion !== 2) {
    throw new Error("Checklist progress has an unsupported schema version.");
  }
  const data = emptyData();
  for (const [characterName, characterValue] of Object.entries(
    object(root.characters),
  )) {
    id(characterName, "character");
    const character = object(characterValue);
    const guides = emptyGuides();
    for (const [guideId, guideValue] of Object.entries(
      object(character.guides),
    )) {
      id(guideId, "guide");
      const guide = object(guideValue);
      const items = emptyItems();
      if (root.schemaVersion === 1) {
        if (!Array.isArray(guide.completedItemIds)) {
          throw new Error(
            `Checklist progress for guide ${guideId} is invalid.`,
          );
        }
        const completedItemIds = guide.completedItemIds.map((itemId) =>
          id(itemId, "item"),
        );
        if (new Set(completedItemIds).size !== completedItemIds.length) {
          throw new Error(
            `Checklist progress for guide ${guideId} has duplicates.`,
          );
        }
        for (const itemId of completedItemIds) {
          items[itemId] = { source: "manual" };
        }
      } else {
        for (const [itemId, itemValue] of Object.entries(object(guide.items))) {
          id(itemId, "item");
          items[itemId] = { source: source(object(itemValue).source) };
        }
      }
      guides[guideId] = { items };
    }
    data.characters[characterName] = { guides };
  }
  return data;
}

export class ActsGuideStore {
  private readonly filePath: string;
  private data: ChecklistData | undefined;
  private error: string | undefined;
  private queue: Promise<void> = Promise.resolve();
  private readonly ready: Promise<void>;

  constructor(
    private readonly server: ServerEvents,
    userData = app.getPath("userData"),
  ) {
    this.filePath = path.join(userData, "apt-data", "acts-guide.json");
    this.ready = this.load();
    server.onEventAnyClient(
      "CLIENT->MAIN::acts-guide-operation",
      (operation) => {
        void this.handle(operation);
      },
    );
  }

  private async load(): Promise<void> {
    try {
      const text = await fs.readFile(this.filePath, "utf8");
      this.data = parseData(JSON.parse(text) as unknown);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        this.data = emptyData();
      } else {
        this.error = `Cannot read checklist progress: ${String(error)}`;
      }
    }
  }

  private snapshot(
    operation: ActsGuideOperation,
    operationError?: string,
  ): ActsGuideSnapshot {
    const base = {
      requestId: operation.requestId,
      characterName: operation.characterName,
      guideId: operation.guideId,
      items: [],
    };
    const error = operationError ?? this.error;
    if (error) return { ...base, status: "error", message: error };
    if (!operation.characterName || !this.data) {
      return { ...base, status: "waiting" };
    }
    const character = Object.prototype.hasOwnProperty.call(
      this.data.characters,
      operation.characterName,
    )
      ? this.data.characters[operation.characterName]
      : undefined;
    const guide =
      character &&
      Object.prototype.hasOwnProperty.call(character.guides, operation.guideId)
        ? character.guides[operation.guideId]
        : undefined;
    return {
      ...base,
      status: "ready",
      items: Object.entries(guide?.items ?? {}).map(([itemId, item]) => ({
        id: itemId,
        source: item.source,
      })),
    };
  }

  private async handle(operation: ActsGuideOperation): Promise<void> {
    await this.ready;
    let operationError: string | undefined;
    try {
      if (operation.guideId !== "act-01") throw new Error("Unknown guide.");
      if (operation.characterName !== null)
        id(operation.characterName, "character");
      if (operation.action === "set-item") {
        if (!operation.characterName) {
          throw new Error("Invalid checklist mutation.");
        }
        id(operation.itemId, "item");
        source(operation.source);
        await this.mutate((data) => {
          const character = (data.characters[operation.characterName!] ??= {
            guides: emptyGuides(),
          });
          const guide = (character.guides[operation.guideId] ??= {
            items: emptyItems(),
          });
          guide.items[operation.itemId] = { source: operation.source };
        });
      } else if (operation.action === "reset-guide") {
        if (!operation.characterName) throw new Error("Character is unknown.");
        await this.mutate((data) => {
          const character = data.characters[operation.characterName!];
          if (character)
            Reflect.deleteProperty(character.guides, operation.guideId);
        });
      } else if (operation.action === "reset-character") {
        if (!operation.characterName) throw new Error("Character is unknown.");
        await this.mutate((data) => {
          Reflect.deleteProperty(data.characters, operation.characterName!);
        });
      } else if (operation.action === "reset-all") {
        const task = this.queue.then(async () => {
          await this.write(emptyData());
        });
        this.queue = task.catch(() => undefined);
        await task;
        this.data = emptyData();
        this.error = undefined;
      }
    } catch (error) {
      operationError = `Cannot save checklist progress: ${String(error)}`;
    }
    this.server.sendEventTo("broadcast", {
      name: "MAIN->CLIENT::acts-guide-state",
      payload: this.snapshot(operation, operationError),
    });
  }

  private async mutate(change: (data: ChecklistData) => void): Promise<void> {
    const task = this.queue.then(async () => {
      if (!this.data) throw new Error(this.error ?? "Progress is unavailable.");
      const next = parseData(JSON.parse(JSON.stringify(this.data)) as unknown);
      change(next);
      await this.write(next);
      this.data = next;
      this.error = undefined;
    });
    this.queue = task.catch(() => undefined);
    try {
      await task;
    } catch (error) {
      this.error = `Cannot save checklist progress: ${String(error)}`;
      throw error;
    }
  }

  private async write(data: ChecklistData): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    const temporary = `${this.filePath}.tmp`;
    await fs.writeFile(temporary, JSON.stringify(data, null, 2), "utf8");
    await fs.rename(temporary, this.filePath);
  }
}
