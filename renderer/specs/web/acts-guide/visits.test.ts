import { describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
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

function zoneLine(area: string): string {
  return `2026/04/26 09:49:00 1786500000 2d8e9f5f [DEBUG Client 443804] Generating level 2 area "${area}" with seed 1`;
}

describe("Acts Guide visit sequencing", () => {
  it("selects visits by zone entries in session mode", async () => {
    setupTests();
    await init("en");
    vi.clearAllMocks();
    const clientLog = useClientLog();
    const actsGuide = useActsGuide();
    clientLog.testOnlyResetGameMillis();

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

    const visitId = () =>
      actsGuide.current.value.kind === "visit"
        ? actsGuide.current.value.visit.id
        : actsGuide.current.value.kind;
    const enter = async (area: string) => {
      clientLog.handleLine(zoneLine(area));
      await nextTick();
    };

    expect(visitId()).toBe("riverbank-initial");

    await enter("G1_town");
    expect(visitId()).toBe("clearfell-encampment-first");

    await enter("G1_town");
    expect(visitId()).toBe("clearfell-encampment-first");

    await enter("G1_999");
    expect(actsGuide.current.value).toMatchObject({
      kind: "unmatched",
      zoneName: "g1_999",
    });

    await enter("G1_town");
    expect(visitId()).toBe("clearfell-encampment-second");

    await enter("G1_999");
    await enter("G1_town");
    expect(visitId()).toBe("clearfell-encampment-third");

    await enter("G1_999");
    await enter("G1_town");
    expect(visitId()).toBe("clearfell-encampment-third");

    expect(
      vi
        .mocked(Host.sendEvent)
        .mock.calls.filter(
          ([event]) =>
            event.name === "CLIENT->MAIN::acts-guide-visit-operation",
        ),
    ).toHaveLength(0);
  });
});
