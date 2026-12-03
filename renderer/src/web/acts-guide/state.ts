import { createGlobalState } from "@vueuse/core";
import { computed, ref, shallowRef, watch } from "vue";
import { Host } from "@/web/background/IPC";
import { AppConfig } from "@/web/Config";
import { useClientLog } from "@/web/client-log/client-log";
import type {
  ActsGuideCompletionSource,
  ActsGuideContentResponse,
  ActsGuideItemState,
  ActsGuideOperation,
  ActsGuideSnapshot,
  ActsGuideVisitOperation,
  ActsGuideVisitSnapshot,
} from "@ipc/types";
import {
  findZone,
  GuideAct,
  GuideItem,
  GuideVisit,
  RawGuide,
  selectText,
  selectVisitByCounter,
  validateGuide,
  type GuideZone,
} from "./guide";
import { evaluateAutoComplete, shouldApplyAutomatic } from "./rules";

type Counters = Record<string, number>;

export type ActsGuideView =
  | { kind: "empty" }
  | { kind: "unmatched"; zoneName: string }
  | {
      kind: "visit";
      act: GuideAct;
      zone: GuideZone;
      visit: GuideVisit;
    };

const bundledPath = "data/acts-guide/guide.json";

function increment(counters: Counters, zoneId: string): Counters {
  return { ...counters, [zoneId]: (counters[zoneId] ?? 0) + 1 };
}

export const useActsGuide = createGlobalState(() => {
  const { guideZone, activeCharacter, lastEvent } = useClientLog();
  const guide = shallowRef<RawGuide | null>(null);
  const contentError = ref("");
  const contentWarning = ref("");
  const contentLoading = ref(false);
  const contentPath = ref("");
  const items = ref<ActsGuideItemState[]>([]);
  const storageError = ref("");
  const visitError = ref("");
  const stateStatus = ref<ActsGuideSnapshot["status"]>("waiting");
  const pending = ref(false);
  const sessionCounters = ref<Counters>({});
  const unknownCounters = ref<Counters>({});
  const characterCounters = ref<Counters>({});
  let previousZone: string | null = null;
  let requestId = 0;
  let visitRequestId = 0;
  let contentRequestId = 0;
  let initialized = false;

  const locale = computed(() => AppConfig().language);
  const extended = computed(() => AppConfig().actsGuideExtended);
  const counters = computed<Counters>(() => {
    if (!extended.value) return sessionCounters.value;
    return activeCharacter.value
      ? characterCounters.value
      : unknownCounters.value;
  });
  const storageMessage = computed(() => storageError.value || visitError.value);

  const current = computed<ActsGuideView>(() => {
    const value = guide.value;
    if (!value || value.acts.length === 0) return { kind: "empty" };
    if (!guideZone.value) {
      const act = value.acts[0];
      const zone = act.zones[0];
      return {
        kind: "visit",
        act,
        zone,
        visit: selectVisitByCounter(act, zone.id, 0)!,
      };
    }
    const match = findZone(value, guideZone.value.id);
    if (!match) return { kind: "unmatched", zoneName: guideZone.value.id };
    return {
      kind: "visit",
      act: match.act,
      zone: match.zone,
      visit: selectVisitByCounter(
        match.act,
        match.zone.id,
        counters.value[match.zone.id] ?? 0,
      )!,
    };
  });

  function itemLocation(
    itemId: string,
  ): { act: GuideAct; item: GuideItem } | undefined {
    for (const act of guide.value?.acts ?? []) {
      for (const visit of act.visits) {
        const item = visit.items.find((candidate) => candidate.id === itemId);
        if (item) return { act, item };
      }
    }
    return undefined;
  }

  function send(
    action: ActsGuideOperation["action"],
    itemId = "",
    source: ActsGuideCompletionSource = "manual",
    guideId = guide.value?.acts[0]?.id ?? "guide",
  ) {
    if (!extended.value) return;
    const id = ++requestId;
    pending.value = true;
    storageError.value = "";
    Host.sendEvent({
      name: "CLIENT->MAIN::acts-guide-operation",
      payload: {
        requestId: id,
        action,
        characterName: activeCharacter.value,
        guideId,
        ...(action === "set-item" ? { itemId, source } : {}),
      } as ActsGuideOperation,
    });
  }

  function sendVisit(
    action: ActsGuideVisitOperation["action"],
    zoneId?: string,
  ) {
    if (!extended.value) return;
    Host.sendEvent({
      name: "CLIENT->MAIN::acts-guide-visit-operation",
      payload: {
        requestId: ++visitRequestId,
        characterName: activeCharacter.value,
        action,
        ...(zoneId === undefined ? {} : { zoneId }),
      } as ActsGuideVisitOperation,
    });
  }

  Host.onEvent(
    "MAIN->CLIENT::acts-guide-state",
    (snapshot: ActsGuideSnapshot) => {
      if (snapshot.requestId !== requestId) return;
      pending.value = false;
      stateStatus.value = snapshot.status;
      items.value = snapshot.items;
      storageError.value = snapshot.message ?? "";
    },
  );

  Host.onEvent(
    "MAIN->CLIENT::acts-guide-visit-state",
    (snapshot: ActsGuideVisitSnapshot) => {
      if (!extended.value || snapshot.characterName !== activeCharacter.value) {
        return;
      }
      if (snapshot.message) {
        visitError.value = snapshot.message;
        return;
      }
      visitError.value = "";
      characterCounters.value = snapshot.counters;
    },
  );

  async function bundledContent(): Promise<unknown> {
    const response = await fetch(`${import.meta.env.BASE_URL}${bundledPath}`);
    if (!response.ok) {
      throw new Error(
        `Cannot load the bundled Acts Guide (${response.status})`,
      );
    }
    return (await response.json()) as unknown;
  }

  async function applyContent(response: ActsGuideContentResponse) {
    let warning = response.message ?? "";
    let validated: RawGuide;
    if (response.content === null) {
      validated = validateGuide(await bundledContent());
    } else {
      try {
        validated = validateGuide(response.content);
      } catch (error) {
        warning = `${warning}${warning ? "\n" : ""}Invalid Acts Guide: ${String(error)}; using the bundled guide.`;
        validated = validateGuide(await bundledContent());
      }
    }
    if (contentRequestId !== response.requestId) return;
    guide.value = validated;
    contentPath.value = response.path;
    contentWarning.value = warning;
    send("load");
  }

  Host.onEvent(
    "MAIN->CLIENT::acts-guide-content-response",
    (response: ActsGuideContentResponse) => {
      if (response.requestId !== contentRequestId) return;
      applyContent(response)
        .catch((error) => {
          if (response.requestId !== contentRequestId) return;
          contentError.value = String(error);
        })
        .finally(() => {
          if (response.requestId === contentRequestId) {
            contentLoading.value = false;
          }
        });
    },
  );

  function reload() {
    const id = ++contentRequestId;
    contentLoading.value = true;
    contentError.value = "";
    contentWarning.value = "";
    Host.sendEvent({
      name: "CLIENT->MAIN::acts-guide-content-request",
      payload: {
        requestId: id,
        path: AppConfig().actsGuideFilePath || null,
      },
    });
  }

  function openFolder() {
    Host.sendEvent({
      name: "CLIENT->MAIN::acts-guide-open-folder",
      payload: { path: AppConfig().actsGuideFilePath || null },
    });
  }

  function init() {
    if (initialized) return;
    initialized = true;
    reload();
  }

  function countEntry(zoneId: string) {
    if (!extended.value) {
      sessionCounters.value = increment(sessionCounters.value, zoneId);
    } else if (!activeCharacter.value) {
      unknownCounters.value = increment(unknownCounters.value, zoneId);
    } else {
      characterCounters.value = increment(characterCounters.value, zoneId);
      sendVisit("enter", zoneId);
    }
  }

  watch(guideZone, (zone) => {
    if (!zone) return;
    const previous = previousZone;
    previousZone = zone.id;
    const isEntry =
      previous === null || previous.toLowerCase() !== zone.id.toLowerCase();
    if (!isEntry || !guide.value) return;
    const match = findZone(guide.value, zone.id);
    if (match) countEntry(match.zone.id);
  });

  watch(activeCharacter, (character) => {
    if (!extended.value || !character) return;
    unknownCounters.value = {};
    characterCounters.value = {};
    if (initialized) {
      sendVisit("load");
      if (guide.value) send("load");
    }
  });

  watch(
    () => AppConfig().actsGuideFilePath,
    () => {
      if (initialized) reload();
    },
  );

  watch(extended, (enabled) => {
    requestId++;
    pending.value = false;
    items.value = [];
    storageError.value = "";
    visitError.value = "";
    stateStatus.value = "waiting";
    characterCounters.value = {};
    if (enabled && initialized && activeCharacter.value) {
      sendVisit("load");
      if (guide.value) send("load");
    }
  });

  watch(lastEvent, (event) => {
    if (
      !extended.value ||
      !event ||
      !guide.value ||
      !activeCharacter.value ||
      stateStatus.value !== "ready" ||
      pending.value ||
      storageError.value
    ) {
      return;
    }
    for (const act of guide.value.acts) {
      for (const visit of act.visits) {
        for (const item of visit.items) {
          if (
            item.autoComplete &&
            shouldApplyAutomatic(items.value, item.id) &&
            evaluateAutoComplete(
              guide.value,
              item.autoComplete,
              event,
              activeCharacter.value,
              guideZone.value?.id ?? null,
            )
          ) {
            send("set-item", item.id, "automatic", act.id);
            return;
          }
        }
      }
    }
  });

  return {
    guide,
    current,
    contentError,
    contentWarning,
    contentLoading,
    contentPath,
    items,
    storageError,
    storageMessage,
    pending,
    guideZone,
    activeCharacter,
    extended,
    locale,
    selectText,
    init,
    reload,
    openFolder,
    itemState(itemId: string) {
      return items.value.find((item) => item.id === itemId);
    },
    isCompleted(itemId: string) {
      return items.value.some(
        (item) => item.id === itemId && item.source !== "manual-override",
      );
    },
    setItem(itemId: string, completed: boolean) {
      if (!activeCharacter.value || pending.value || storageError.value) return;
      const location = itemLocation(itemId);
      if (!location?.item.autoComplete) return;
      send(
        "set-item",
        itemId,
        completed ? "manual" : "manual-override",
        location.act.id,
      );
    },
    resetGuide() {
      if (!activeCharacter.value) return;
      send("reset-guide");
      sendVisit("reset-character");
      characterCounters.value = {};
      reload();
    },
    resetAll() {
      send("reset-all");
      sendVisit("reset-all");
      characterCounters.value = {};
    },
  };
});
