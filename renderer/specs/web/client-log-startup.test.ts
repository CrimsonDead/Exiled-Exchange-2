import { describe, expect, it, vi } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import { Host } from "@/web/background/IPC";
import { init } from "@/assets/data";
import { useClientLog } from "@/web/client-log/client-log";

function actions(action: "identify-character" | "cancel-identify-character") {
  return vi
    .mocked(Host.sendEvent)
    .mock.calls.filter(
      (call) =>
        call[0].name === "CLIENT->MAIN::user-action" &&
        call[0].payload.action === action,
    );
}

describe("client-log startup identity", () => {
  it("requests at initialization and cancels stale pending tokens", async () => {
    setupTests({ readClientLog: true, actsGuideExtended: true });
    await init("en");
    vi.clearAllMocks();
    const log = useClientLog();
    const startup = actions("identify-character");
    expect(startup).toHaveLength(1);
    const token = (startup[0]![0].payload as { text: string }).text;

    const loadingComplete =
      "2026/11/27 21:49:37 5168906 4cba6a95 [INFO Client 10504] [LOADING SCREEN] (The Riverbank) Duration = 1.66392 seconds";
    log.handleLine(loadingComplete);
    const retries = actions("identify-character");
    expect(retries).toHaveLength(2);
    expect((retries[1]![0].payload as { text: string }).text).toBe(token);

    log.handleLine(
      "2026/11/27 21:49:38 5169000 3ef23348 [INFO Client 10504] : Startup_Character has received +10% to [Resistances|Cold Resistance].",
    );
    expect(log.activeCharacter.value).toBe("Startup_Character");
    expect(actions("cancel-identify-character")).toHaveLength(1);
    expect(
      (actions("cancel-identify-character")[0]![0].payload as { text: string })
        .text,
    ).toBe(token);

    log.handleLine(loadingComplete);
    expect(actions("identify-character")).toHaveLength(2);

    log.handleLine(
      "2026/11/27 21:59:17 2149375 7fbd1225 [INFO Client 6376] [SCENE] Set Source [(unknown)]",
    );
    log.handleLine(loadingComplete);
    expect(actions("identify-character")).toHaveLength(3);
    const nextToken = (
      actions("identify-character")[2]![0].payload as { text: string }
    ).text;
    expect(nextToken).not.toBe(token);

    log.handleLine(
      "2026/11/27 21:59:22 2149375 7fbd1225 [INFO Client 6376] [SCENE] Set Source [(unknown)]",
    );
    const cancellations = actions("cancel-identify-character");
    expect(cancellations).toHaveLength(2);
    expect((cancellations[1]![0].payload as { text: string }).text).toBe(
      nextToken,
    );
  });
});
