import type { ServerEvents } from "../server";
import type {
  ActsGuideVisitOperation,
  ActsGuideVisitSnapshot,
} from "../../../ipc/types";
import { app } from "electron";
import fs from "fs/promises";
import path from "path";

interface VisitData {
  schemaVersion: 1;
  characters: Record<string, Record<string, number>>;
}

const emptyData = (): VisitData => ({
  schemaVersion: 1,
  characters: Object.create(null) as VisitData["characters"],
});

function object(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Visit counters must contain JSON objects.");
  }
  return value as Record<string, unknown>;
}

function id(value: unknown, kind: string): string {
  if (typeof value !== "string" || !value || value.trim() !== value) {
    throw new Error(`Visit counters contain an invalid ${kind} ID.`);
  }
  return value;
}

function count(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new Error("Visit counters contain an invalid entry count.");
  }
  return value;
}

function parseData(input: unknown): VisitData {
  const root = object(input);
  if (root.schemaVersion !== 1) {
    throw new Error("Visit counters have an unsupported schema version.");
  }
  const data = emptyData();
  for (const [characterName, characterValue] of Object.entries(
    object(root.characters),
  )) {
    id(characterName, "character");
    const counters = Object.create(null) as Record<string, number>;
    for (const [zoneId, value] of Object.entries(object(characterValue))) {
      counters[id(zoneId, "zone")] = count(value);
    }
    data.characters[characterName] = counters;
  }
  return data;
}

export class ActsGuideVisits {
  private readonly filePath: string;
  private data: VisitData | undefined;
  private error: string | undefined;
  private queue: Promise<void> = Promise.resolve();
  private readonly ready: Promise<void>;

  constructor(
    private readonly server: ServerEvents,
    userData = app.getPath("userData"),
  ) {
    this.filePath = path.join(userData, "apt-data", "acts-guide-visits.json");
    this.ready = this.load();
    server.onEventAnyClient(
      "CLIENT->MAIN::acts-guide-visit-operation",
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
        this.error = `Cannot read visit counters: ${String(error)}`;
      }
    }
  }

  private snapshot(
    operation: ActsGuideVisitOperation,
    operationError?: string,
  ): ActsGuideVisitSnapshot {
    const base = {
      requestId: operation.requestId,
      characterName: operation.characterName,
    };
    const error = operationError ?? this.error;
    const counters =
      operation.characterName && this.data
        ? { ...(this.data.characters[operation.characterName] ?? {}) }
        : {};
    if (error) return { ...base, counters, message: error };
    return { ...base, counters };
  }

  private async handle(operation: ActsGuideVisitOperation): Promise<void> {
    await this.ready;
    let operationError: string | undefined;
    try {
      if (operation.characterName !== null) {
        id(operation.characterName, "character");
      }
      if (operation.action === "enter") {
        if (!operation.characterName) throw new Error("Character is unknown.");
        const zoneId = id(operation.zoneId, "zone");
        await this.mutate((data) => {
          const counters = (data.characters[operation.characterName!] ??=
            Object.create(null) as Record<string, number>);
          counters[zoneId] = (counters[zoneId] ?? 0) + 1;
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
      operationError = `Cannot save visit counters: ${String(error)}`;
    }
    this.server.sendEventTo("broadcast", {
      name: "MAIN->CLIENT::acts-guide-visit-state",
      payload: this.snapshot(operation, operationError),
    });
  }

  private async mutate(change: (data: VisitData) => void): Promise<void> {
    const task = this.queue.then(async () => {
      if (!this.data)
        throw new Error(this.error ?? "Counters are unavailable.");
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
      this.error = `Cannot save visit counters: ${String(error)}`;
      throw error;
    }
  }

  private async write(data: VisitData): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    const temporary = `${this.filePath}.tmp`;
    await fs.writeFile(temporary, JSON.stringify(data, null, 2), "utf8");
    await fs.rename(temporary, this.filePath);
  }
}
