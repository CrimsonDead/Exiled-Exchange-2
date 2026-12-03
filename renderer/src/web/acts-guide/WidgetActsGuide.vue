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
        <template v-if="current.kind === 'visit'">
          <h2 class="font-semibold">{{ current.act.title }}</h2>
          <div class="text-xs text-gray-400">
            {{ selectText(current.zone.title, locale) }}
            <span v-if="current.visit.optional">{{
              t("acts_guide.optional")
            }}</span>
          </div>
        </template>
        <template v-else-if="current.kind === 'unmatched'">
          <h2 class="font-semibold">{{ t("acts_guide.name") }}</h2>
          <div class="text-xs text-gray-400">
            {{ t("acts_guide.zone", [current.zoneName]) }}
          </div>
        </template>
        <template v-else>
          <h2 class="font-semibold">{{ t("acts_guide.name") }}</h2>
          <div class="text-xs text-gray-400">
            {{ t("acts_guide.unknown_zone") }}
          </div>
        </template>
        <div
          v-if="current.kind === 'unmatched'"
          class="text-xs text-yellow-500"
        >
          {{ t("acts_guide.no_match", [current.zoneName]) }}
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
      <div
        v-if="current.kind === 'empty' && !contentLoading"
        class="p-3 text-sm text-gray-400"
      >
        {{ t("acts_guide.empty", [contentPath]) }}
      </div>

      <div v-if="current.kind === 'visit'" class="overflow-y-auto p-3">
        <h3 v-if="current.visit.title" class="font-semibold mb-2">
          {{ current.visit.title }}
        </h3>
        <p
          v-if="extended && !activeCharacter"
          class="mb-2 text-sm text-yellow-500"
        >
          {{ t("acts_guide.unknown_character") }}
        </p>
        <p v-if="extended && storageMessage" class="mb-2 text-sm text-red-500">
          {{ storageMessage }}
        </p>
        <p v-if="extended && pending" class="mb-2 text-sm text-gray-400">
          {{ t("acts_guide.saving") }}
        </p>
        <ul class="space-y-2">
          <li
            v-for="item in current.visit.items"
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
                >{{ item.text }}</label
              >
              <span v-else>{{ item.text }}</span>
              <span
                v-if="extended && itemState(item.id)?.source === 'automatic'"
                class="block text-xs text-blue-400"
                >{{ t("acts_guide.automatic") }}</span
              >
              <span
                v-if="
                  extended && itemState(item.id)?.source === 'manual-override'
                "
                class="block text-xs text-gray-400"
                >{{ t("acts_guide.manual_override") }}</span
              >
            </div>
          </li>
        </ul>
        <p v-if="current.visit.notes" class="mt-3 text-sm text-gray-400">
          {{ current.visit.notes }}
        </p>
      </div>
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
import { useActsGuide } from "./state";

defineProps<{ config: ActsGuideWidget }>();
const { t } = useI18n();
const {
  current,
  contentError,
  contentWarning,
  contentLoading,
  contentPath,
  activeCharacter,
  extended,
  storageError,
  storageMessage,
  pending,
  locale,
  selectText,
  init,
  itemState,
  isCompleted,
  setItem,
} = useActsGuide();

onMounted(init);

function onItemChange(itemId: string, event: Event) {
  setItem(itemId, (event.target as HTMLInputElement).checked);
}
</script>
