import { app } from "electron";
import fs from "fs/promises";
import path from "path";
import type { ServerEvents } from "../server";
import type { ActsGuideContentRequest } from "../../../ipc/types";

export class ActsGuideContent {
  private readonly filePath: string;

  constructor(
    private readonly server: ServerEvents,
    userData = app.getPath("userData"),
  ) {
    this.filePath = path.join(
      userData,
      "apt-data",
      "acts-guide",
      "act-01.json",
    );
    server.onEventAnyClient(
      "CLIENT->MAIN::acts-guide-content-request",
      (request) => {
        void this.handle(request);
      },
    );
  }

  private async handle(request: ActsGuideContentRequest): Promise<void> {
    let content: unknown | null = null;
    let message: string | undefined;
    try {
      content = JSON.parse(await fs.readFile(this.filePath, "utf8")) as unknown;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        message = `Cannot read custom Acts Guide ${this.filePath}: ${String(error)}`;
      }
    }
    this.server.sendEventTo("broadcast", {
      name: "MAIN->CLIENT::acts-guide-content-response",
      payload: { requestId: request.requestId, content, message },
    });
  }
}
