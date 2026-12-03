import { describe, expect, it, vi } from "vitest";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { Host } from "@/web/background/IPC";
import { useClientLog } from "@/web/client-log/client-log";
import { useActsGuide } from "@/web/acts-guide/state";
import type { ActsGuideContentResponse } from "@ipc/types";

function handler(name: string): (payload: unknown) => void {
  const callback = vi
    .mocked(Host.onEvent)
    .mock.calls.find(([eventName]) => eventName === name)?.[1];
  if (!callback) throw new Error(`No handler registered for ${name}`);
  return callback as (payload: unknown) => void;
}

describe("Acts Guide default mode", () => {
  it("selects zone guidance without identity or checklist operations", async () => {
    setupTests();
    await init("en");
    vi.clearAllMocks();
    const clientLog = useClientLog();
    const actsGuide = useActsGuide();
    clientLog.testOnlyResetGameMillis();
    clientLog.handleLine(
      '2026/04/26 09:49:00 1786500000 2d8e9f5f [DEBUG Client 443804] Generating level 2 area "G1_2" with seed 1',
    );
    clientLog.handleLine(
      "2026/04/26 09:52:05 1786669562 3ef232c2 [INFO Client 443804] : Test Character has received +10% to [Resistances|Cold Resistance].",
    );

    actsGuide.init();
    const contentRequest = vi
      .mocked(Host.sendEvent)
      .mock.calls.map(([event]) => event)
      .find(
        (event) => event.name === "CLIENT->MAIN::acts-guide-content-request",
      );
    const contentResponse: ActsGuideContentResponse = {
      requestId: (contentRequest!.payload as { requestId: number }).requestId,
      content: null,
      path: "guide.json",
    };
    handler("MAIN->CLIENT::acts-guide-content-response")(contentResponse);
    await vi.waitFor(() => expect(actsGuide.guide.value).not.toBeNull());

    expect(actsGuide.current.value).toMatchObject({
      kind: "visit",
      visit: { id: "clearfell-initial" },
    });
    expect(actsGuide.extended.value).toBe(false);
    expect(clientLog.activeCharacter.value).toBeNull();
    actsGuide.setItem("clearfell-beira", true);
    actsGuide.resetAll();
    expect(
      vi
        .mocked(Host.sendEvent)
        .mock.calls.filter(
          ([event]) => event.name === "CLIENT->MAIN::acts-guide-operation",
        ),
    ).toHaveLength(0);
    expect(
      vi
        .mocked(Host.sendEvent)
        .mock.calls.filter(
          ([event]) =>
            event.name === "CLIENT->MAIN::user-action" &&
            event.payload.action === "identify-character",
        ),
    ).toHaveLength(0);
  });
});
