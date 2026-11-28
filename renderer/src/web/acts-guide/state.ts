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
} from "@ipc/types";
import {
  findVisit,
  RawGuide,
  selectText,
  validateGuideDetailed,
} from "./guide";
import { evaluateAutoComplete, shouldApplyAutomatic } from "./rules";

export const useActsGuide = createGlobalState(() => {
  const { guideZone, activeCharacter, lastEvent } = useClientLog();
  const guide = shallowRef<RawGuide | null>(null);
  const contentError = ref("");
  const contentWarning = ref("");
  const contentLoading = ref(false);
  const selectedVisitId = ref("");
  const items = ref<ActsGuideItemState[]>([]);
  const storageError = ref("");
  const stateStatus = ref<ActsGuideSnapshot["status"]>("waiting");
  const pending = ref(false);
  let requestId = 0;
  let contentRequestId = 0;
  let initialized = false;

  const selectedVisit = shallowRef<RawGuide["visits"][number] | null>(null);
  const locale = computed(() => AppConfig().language);
  const extended = computed(() => AppConfig().actsGuideExtended);

  function selectVisit(id: string) {
    selectedVisitId.value = id;
    selectedVisit.value =
      guide.value?.visits.find((visit) => visit.id === id) ?? null;
  }

  function send(
    action: ActsGuideOperation["action"],
    itemId = "",
    source: ActsGuideCompletionSource = "manual",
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
        guideId: guide.value?.id ?? "act-01",
        ...(action === "set-item" ? { itemId, source } : {}),
      } as ActsGuideOperation,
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

  async function bundledContent(): Promise<unknown> {
    const response = await fetch(
      `${import.meta.env.BASE_URL}data/acts-guide/act-01.json`,
    );
    if (!response.ok) {
      throw new Error(`Cannot load Act 1 guide (${response.status})`);
    }
    return (await response.json()) as unknown;
  }

  async function applyContent(response: ActsGuideContentResponse) {
    let content = response.content;
    let warning = response.message ?? "";
    if (content === null) content = await bundledContent();
    let validated;
    try {
      validated = validateGuideDetailed(content);
    } catch (error) {
      if (response.content === null) throw error;
      warning = `${warning}${warning ? "\n" : ""}Invalid custom Acts Guide: ${String(error)}; using the bundled guide.`;
      validated = validateGuideDetailed(await bundledContent());
    }
    if (contentRequestId !== response.requestId) return;
    guide.value = validated.guide;
    contentWarning.value = [warning, ...validated.errors]
      .filter(Boolean)
      .join("\n");
    const matchingVisit =
      (guideZone.value && findVisit(guide.value, guideZone.value.id)) ||
      guide.value.visits.find((visit) => visit.id === selectedVisitId.value) ||
      guide.value.visits[0];
    selectVisit(matchingVisit.id);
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
      payload: { requestId: id },
    });
  }

  function init() {
    if (initialized) return;
    initialized = true;
    reload();
  }

  watch(activeCharacter, () => {
    if (!extended.value) return;
    items.value = [];
    stateStatus.value = "waiting";
    if (initialized && guide.value) send("load");
  });

  watch(extended, (enabled) => {
    requestId++;
    pending.value = false;
    items.value = [];
    storageError.value = "";
    stateStatus.value = "waiting";
    if (enabled && initialized && guide.value) send("load");
  });

  watch(guideZone, (zone) => {
    if (!zone || !guide.value) return;
    const visit = findVisit(guide.value, zone.id);
    if (visit) selectVisit(visit.id);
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
    for (const visit of guide.value.visits) {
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
          send("set-item", item.id, "automatic");
          return;
        }
      }
    }
  });

  return {
    guide,
    contentError,
    contentWarning,
    contentLoading,
    selectedVisit,
    selectedVisitId,
    items,
    storageError,
    pending,
    guideZone,
    activeCharacter,
    extended,
    locale,
    selectText,
    init,
    reload,
    selectVisit,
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
      const automatic = guide.value?.visits.some((visit) =>
        visit.items.some(
          (item) => item.id === itemId && item.autoComplete !== undefined,
        ),
      );
      if (!automatic) return;
      send("set-item", itemId, completed ? "manual" : "manual-override");
    },
    resetGuide() {
      if (activeCharacter.value) send("reset-guide");
    },
    resetCharacter() {
      if (activeCharacter.value) send("reset-character");
    },
    resetAll() {
      send("reset-all");
    },
  };
});
