<template>
  <Widget
    :config="config"
    :removable="false"
    :inline-edit="false"
    move-handles="top-bottom"
  >
    <section
      class="w-96 max-h-[32rem] flex flex-col bg-gray-900 text-gray-100 border border-gray-700 rounded"
    >
      <header class="p-2 border-b border-gray-700">
        <h2 class="font-semibold">
          {{ guide ? selectText(guide.title, locale) : t("acts_guide.name") }}
        </h2>
        <div class="text-xs text-gray-400">
          <span v-if="guideZone">{{
            t("acts_guide.zone", [guideZone.id])
          }}</span>
          <span v-else>{{ t("acts_guide.unknown_zone") }}</span>
        </div>
        <div
          v-if="guideZone && guide && !findVisit(guide, guideZone.id)"
          class="text-xs text-yellow-500"
        >
          {{ t("acts_guide.no_match") }}
        </div>
      </header>

      <div v-if="contentError" class="p-2 text-red-500">{{ contentError }}</div>
      <div
        v-if="contentWarning"
        class="p-2 text-xs text-yellow-500 whitespace-pre-line border-b border-gray-700"
      >
        {{ contentWarning }}
      </div>
      <div v-if="contentLoading" class="p-2 text-sm text-gray-400">
        {{ t("acts_guide.loading") }}
      </div>
      <template v-if="guide">
        <nav
          class="flex gap-1 overflow-x-auto p-2 border-b border-gray-700"
          :aria-label="t('acts_guide.visits')"
        >
          <button
            v-for="(visit, index) in guide.visits"
            :key="visit.id"
            class="px-2 py-1 rounded shrink-0"
            :class="
              visit.id === selectedVisitId ? 'bg-blue-700' : 'bg-gray-800'
            "
            @click="selectVisit(visit.id)"
          >
            {{ index + 1 }}
          </button>
        </nav>

        <div class="overflow-y-auto p-3">
          <template v-if="selectedVisit">
            <h3 class="font-semibold mb-2">
              {{
                selectedVisit.title
                  ? selectText(selectedVisit.title, locale)
                  : selectText(zoneTitle(selectedVisit.zoneId)!, locale)
              }}
            </h3>
            <p
              v-if="extended && !activeCharacter"
              class="mb-2 text-sm text-yellow-500"
            >
              {{ t("acts_guide.unknown_character") }}
            </p>
            <p
              v-if="extended && storageError"
              class="mb-2 text-sm text-red-500"
            >
              {{ storageError }}
            </p>
            <p v-if="extended && pending" class="mb-2 text-sm text-gray-400">
              {{ t("acts_guide.saving") }}
            </p>
            <ul class="space-y-2">
              <li
                v-for="item in selectedVisit.items"
                :key="item.id"
                class="flex gap-2 items-start"
              >
                <input
                  v-if="extended && item.autoComplete"
                  :id="`acts-guide-${item.id}`"
                  type="checkbox"
                  class="mt-1"
                  :checked="isCompleted(item.id)"
                  :disabled="!activeCharacter || pending || !!storageError"
                  @change="onItemChange(item.id, $event)"
                />
                <div>
                  <label
                    v-if="extended && item.autoComplete"
                    :for="`acts-guide-${item.id}`"
                    >{{ selectText(item.text, locale) }}</label
                  >
                  <span v-else>{{ selectText(item.text, locale) }}</span>
                  <span
                    v-if="
                      extended && itemState(item.id)?.source === 'automatic'
                    "
                    class="block text-xs text-blue-400"
                    >{{ t("acts_guide.automatic") }}</span
                  >
                  <span
                    v-if="
                      extended &&
                      itemState(item.id)?.source === 'manual-override'
                    "
                    class="block text-xs text-gray-400"
                    >{{ t("acts_guide.manual_override") }}</span
                  >
                </div>
              </li>
            </ul>
            <p v-if="selectedVisit.notes" class="mt-3 text-sm text-gray-400">
              {{ selectText(selectedVisit.notes, locale) }}
            </p>
          </template>
        </div>

        <footer class="flex gap-2 p-2 border-t border-gray-700 text-sm">
          <button
            class="px-2 py-1 bg-gray-800 rounded"
            :disabled="contentLoading"
            @click="reload"
          >
            {{ t("acts_guide.reload") }}
          </button>
          <button
            v-if="extended"
            class="px-2 py-1 bg-gray-800 rounded"
            :disabled="!activeCharacter || pending || !!storageError"
            @click="confirmResetGuide"
          >
            {{ t("acts_guide.reset_guide") }}
          </button>
          <button
            v-if="extended"
            class="px-2 py-1 bg-gray-800 rounded"
            :disabled="!activeCharacter || pending || !!storageError"
            @click="confirmResetCharacter"
          >
            {{ t("acts_guide.reset_character") }}
          </button>
        </footer>
      </template>
    </section>
  </Widget>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import type { WidgetSpec } from "../overlay/interfaces";

export default defineComponent({
  widget: {
    type: "acts-guide",
    instances: "single",
    initInstance: (): ActsGuideWidget => ({
      wmId: 0,
      wmType: "acts-guide",
      wmTitle: "Guide",
      wmWants: "hide",
      wmZorder: null,
      wmFlags: [],
      anchor: { pos: "cr", x: 96, y: 55 },
    }),
  } satisfies WidgetSpec,
});
</script>

<script setup lang="ts">
import { onMounted } from "vue";
import { useI18n } from "vue-i18n";
import Widget from "../overlay/Widget.vue";
import type { ActsGuideWidget } from "../overlay/widgets";
import { findVisit } from "./guide";
import { useActsGuide } from "./state";

defineProps<{ config: ActsGuideWidget }>();
const { t } = useI18n();
const {
  guide,
  guideZone,
  activeCharacter,
  extended,
  contentError,
  contentWarning,
  contentLoading,
  selectedVisit,
  selectedVisitId,
  itemState,
  isCompleted,
  storageError,
  pending,
  locale,
  selectText,
  init,
  reload,
  selectVisit,
  setItem,
  resetGuide,
  resetCharacter,
} = useActsGuide();

onMounted(init);

function zoneTitle(zoneId: string) {
  return guide.value?.zones.find((zone) => zone.id === zoneId)?.title;
}

function onItemChange(itemId: string, event: Event) {
  setItem(itemId, (event.target as HTMLInputElement).checked);
}

function confirmResetGuide() {
  if (window.confirm(t("acts_guide.confirm_reset_guide"))) resetGuide();
}

function confirmResetCharacter() {
  if (window.confirm(t("acts_guide.confirm_reset_character"))) resetCharacter();
}
</script>
