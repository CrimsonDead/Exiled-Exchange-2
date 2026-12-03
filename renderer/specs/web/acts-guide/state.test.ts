import { describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { setupTests } from "@specs/vitest.setup";
import { init } from "@/assets/data";
import { Host } from "@/web/background/IPC";
import { useClientLog } from "@/web/client-log/client-log";
import { useActsGuide } from "@/web/acts-guide/state";
import type {
  ActsGuideContentResponse,
  ActsGuideOperation,
  ActsGuideSnapshot,
} from "@ipc/types";

function handler(name: string): (payload: unknown) => void {
  const callback = vi
    .mocked(Host.onEvent)
    .mock.calls.find(([eventName]) => eventName === name)?.[1];
  if (!callback) throw new Error(`No handler registered for ${name}`);
  return callback as (payload: unknown) => void;
}

function operations(): ActsGuideOperation[] {
  return vi
    .mocked(Host.sendEvent)
    .mock.calls.map(([event]) => event)
    .filter((event) => event.name === "CLIENT->MAIN::acts-guide-operation")
    .map((event) => event.payload as ActsGuideOperation);
}

const zoneLine =
  '2026/04/26 09:49:00 1786500000 2d8e9f5f [DEBUG Client 443804] Generating level 2 area "G1_2" with seed 1';
const bonusLine =
  "2026/04/26 09:52:05 1786669562 3ef232c2 [INFO Client 443804] : Test Character has received +10% to [Resistances|Cold Resistance].";

describe("Acts Guide state", () => {
  it("routes extended evidence through IPC and preserves manual override on replay", async () => {
    setupTests({ actsGuideExtended: true });
    await init("en");
    vi.clearAllMocks();
    const clientLog = useClientLog();
    const actsGuide = useActsGuide();
    clientLog.testOnlyResetGameMillis();
    clientLog.handleLine(zoneLine);
    clientLog.handleLine(bonusLine);
    await nextTick();
    expect(clientLog.activeCharacter.value).toBe("Test Character");

    actsGuide.init();
    const contentRequest = vi
      .mocked(Host.sendEvent)
      .mock.calls.map(([event]) => event)
      .find(
        (event) => event.name === "CLIENT->MAIN::acts-guide-content-request",
      );
    expect(contentRequest).toBeDefined();
    const contentResponse: ActsGuideContentResponse = {
      requestId: (contentRequest!.payload as { requestId: number }).requestId,
      content: null,
      path: "guide.json",
    };
    handler("MAIN->CLIENT::acts-guide-content-response")(contentResponse);
    await vi.waitFor(() => expect(operations()).toHaveLength(1));

    const load = operations().at(-1)!;
    expect(load.action).toBe("load");
    const ready: ActsGuideSnapshot = {
      requestId: load.requestId,
      status: "ready",
      characterName: "Test Character",
      guideId: "act-01",
      items: [],
    };
    handler("MAIN->CLIENT::acts-guide-state")(ready);
    await nextTick();
    expect(actsGuide.pending.value).toBe(false);
    expect(actsGuide.items.value).toEqual([]);
    expect(actsGuide.guideZone.value?.id).toBe("g1_2");
    expect(
      actsGuide.guide.value?.acts[0].visits[2].items[1].autoComplete,
    ).toBeDefined();

    clientLog.handleLine(bonusLine);
    await nextTick();
    await vi.waitFor(() => {
      const automatic = operations().at(-1);
      expect(automatic).toMatchObject({
        action: "set-item",
        itemId: "clearfell-beira",
        source: "automatic",
      });
    });

    const automatic = operations().at(-1)!;
    handler("MAIN->CLIENT::acts-guide-state")({
      ...ready,
      requestId: automatic.requestId,
      items: [{ id: "clearfell-beira", source: "automatic" }],
    } satisfies ActsGuideSnapshot);
    await nextTick();
    actsGuide.setItem("clearfell-beira", false);
    expect(operations().at(-1)).toMatchObject({
      action: "set-item",
      itemId: "clearfell-beira",
      source: "manual-override",
    });

    const override = operations().at(-1)!;
    handler("MAIN->CLIENT::acts-guide-state")({
      ...ready,
      requestId: override.requestId,
      items: [{ id: "clearfell-beira", source: "manual-override" }],
    } satisfies ActsGuideSnapshot);
    await nextTick();
    const count = operations().length;
    clientLog.handleLine(bonusLine);
    await nextTick();
    expect(operations()).toHaveLength(count);
  });
});
