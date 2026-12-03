import { app, shell } from "electron";
import fs from "fs/promises";
import path from "path";
import type { ServerEvents } from "../server";
import type {
  ActsGuideContentRequest,
  ActsGuideOpenFolder,
} from "../../../ipc/types";

const emptyTemplate = { schemaVersion: 3, acts: [] };

export class ActsGuideContent {
  private readonly defaultPath: string;

  constructor(
    private readonly server: ServerEvents,
    userData = app.getPath("userData"),
  ) {
    this.defaultPath = path.join(
      userData,
      "apt-data",
      "acts-guide",
      "guide.json",
    );
    server.onEventAnyClient(
      "CLIENT->MAIN::acts-guide-content-request",
      (request) => {
        void this.handle(request);
      },
    );
    server.onEventAnyClient(
      "CLIENT->MAIN::acts-guide-open-folder",
      (request) => {
        void this.openFolder(request);
      },
    );
  }

  private resolvePath(requested: string | null): {
    filePath: string;
    isDefault: boolean;
  } {
    if (requested === null || requested.trim() === "") {
      return { filePath: this.defaultPath, isDefault: true };
    }
    if (!path.isAbsolute(requested) || path.extname(requested) !== ".json") {
      throw new Error(
        `Content file must be an absolute .json path: ${requested}`,
      );
    }
    return { filePath: path.normalize(requested), isDefault: false };
  }

  private async ensureFile(
    filePath: string,
    isDefault: boolean,
  ): Promise<void> {
    if (isDefault) {
      await fs.mkdir(path.dirname(filePath), { recursive: true });
    }
    try {
      await fs.access(filePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      await fs.writeFile(
        filePath,
        JSON.stringify(emptyTemplate, null, 2),
        "utf8",
      );
    }
  }

  private async handle(request: ActsGuideContentRequest): Promise<void> {
    let content: unknown | null = null;
    let message: string | undefined;
    let filePath = this.defaultPath;
    try {
      const resolved = this.resolvePath(request.path);
      filePath = resolved.filePath;
      if (!resolved.isDefault) {
        await fs.access(path.dirname(filePath)).catch(() => {
          throw new Error(
            `Folder of the content file does not exist: ${path.dirname(filePath)}`,
          );
        });
      }
      await this.ensureFile(filePath, resolved.isDefault);
      content = JSON.parse(await fs.readFile(filePath, "utf8")) as unknown;
    } catch (error) {
      content = null;
      message = `Cannot read Acts Guide content ${filePath}: ${String(error)}`;
    }
    this.server.sendEventTo("broadcast", {
      name: "MAIN->CLIENT::acts-guide-content-response",
      payload: {
        requestId: request.requestId,
        content,
        path: filePath,
        message,
      },
    });
  }

  private async openFolder(request: ActsGuideOpenFolder): Promise<void> {
    try {
      const { filePath } = this.resolvePath(request.path);
      await shell.openPath(path.dirname(filePath));
    } catch {
      // The renderer shows the content warning for invalid paths.
    }
  }
}
