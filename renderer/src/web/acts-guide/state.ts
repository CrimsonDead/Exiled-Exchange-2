import { createGlobalState } from "@vueuse/core";
import { computed, ref, shallowRef, watch } from "vue";
import { Host } from "@/web/background/IPC";
import { AppConfig } from "@/web/Config";
import { useClientLog } from "@/web/client-log/client-log";
import type { ActsGuideOperation, ActsGuideSnapshot } from "@ipc/types";
import { findVisit, RawGuide, selectText, validateGuide } from "./guide";

export const useActsGuide = createGlobalState(() => {
  const { guideZone, activeCharacter } = useClientLog();
  const guide = shallowRef<RawGuide | null>(null);
  const contentError = ref("");
  const selectedVisitId = ref("");
  const completedItemIds = ref<string[]>([]);
  const storageError = ref("");
  const pending = ref(false);
  let requestId = 0;
  let initialized = false;

  const selectedVisit = computed(() =>
    guide.value?.visits.find((visit) => visit.id === selectedVisitId.value),
  );
  const locale = computed(() => AppConfig().language);

  Host.onEvent(
    "MAIN->CLIENT::acts-guide-state",
    (snapshot: ActsGuideSnapshot) => {
      if (snapshot.requestId !== requestId) return;
      pending.value = false;
      completedItemIds.value = snapshot.completedItemIds;
      storageError.value = snapshot.message ?? "";
    },
  );

  function send(
    action: ActsGuideOperation["action"],
    itemId = "",
    completed = false,
  ) {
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
        ...(action === "set-item" ? { itemId, completed } : {}),
      } as ActsGuideOperation,
    });
  }

  async function init() {
    if (initialized) return;
    initialized = true;
    try {
      const response = await fetch(
        `${import.meta.env.BASE_URL}data/acts-guide/act-01.json`,
      );
      if (!response.ok)
        throw new Error(`Cannot load Act 1 guide (${response.status})`);
      guide.value = validateGuide(await response.json());
      selectedVisitId.value =
        (guideZone.value && findVisit(guide.value, guideZone.value.id)?.id) ||
        guide.value.visits[0].id;
      send("load");
    } catch (error) {
      contentError.value = String(error);
    }
  }

  watch(activeCharacter, () => {
    completedItemIds.value = [];
    if (initialized && guide.value) send("load");
  });

  watch(guideZone, (zone) => {
    if (!zone || !guide.value) return;
    const visit = findVisit(guide.value, zone.id);
    if (visit) selectedVisitId.value = visit.id;
  });

  return {
    guide,
    contentError,
    selectedVisit,
    selectedVisitId,
    completedItemIds,
    storageError,
    pending,
    guideZone,
    activeCharacter,
    locale,
    selectText,
    init,
    selectVisit(id: string) {
      selectedVisitId.value = id;
    },
    setItem(itemId: string, completed: boolean) {
      if (!activeCharacter.value || pending.value || storageError.value) return;
      send("set-item", itemId, completed);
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
