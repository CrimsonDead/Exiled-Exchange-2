<template>
  <div class="max-w-md p-2">
    <p v-if="extended" class="mb-2">
      {{
        activeCharacter
          ? t("acts_guide.character", [activeCharacter])
          : t("acts_guide.unknown_character")
      }}
    </p>
    <p class="mb-2">
      {{
        guideZone
          ? t("acts_guide.zone", [guideZone.id])
          : t("acts_guide.unknown_zone")
      }}
    </p>
    <label class="block mb-1" for="acts-guide-file">{{
      t("acts_guide.content_file")
    }}</label>
    <div class="flex gap-2 mb-1">
      <input
        id="acts-guide-file"
        v-model="contentFile"
        class="flex-1 p-1 rounded bg-gray-700 text-sm"
        :placeholder="t('acts_guide.content_file_placeholder')"
      />
      <button class="px-2 py-1 bg-gray-700 rounded" @click="openFolder">
        {{ t("acts_guide.open_folder") }}
      </button>
    </div>
    <p class="mb-4 text-xs text-gray-400">
      {{ t("acts_guide.content_file_help") }}
    </p>
    <template v-if="extended">
      <p v-if="storageMessage" class="mb-2 text-red-500">
        {{ storageMessage }}
      </p>
      <p class="mb-4 text-gray-400">
        {{ t("acts_guide.settings_help") }}
      </p>
      <div class="flex gap-2">
        <button
          class="px-2 py-1 bg-gray-700 rounded"
          :disabled="!activeCharacter || pending"
          @click="confirmResetGuide"
        >
          {{ t("acts_guide.reset_guide") }}
        </button>
        <button
          class="px-2 py-1 bg-gray-700 rounded"
          :disabled="pending"
          @click="confirmResetAll"
        >
          {{ t("acts_guide.reset_all") }}
        </button>
      </div>
    </template>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export default defineComponent({ name: "acts_guide.name" });
</script>

<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useI18n } from "vue-i18n";
import { configProp } from "../settings/utils";
import { useActsGuide } from "./state";

const props = defineProps(configProp());
const { t } = useI18n();
const {
  activeCharacter,
  guideZone,
  extended,
  storageMessage,
  pending,
  contentPath,
  init,
  openFolder,
  resetGuide,
  resetAll,
} = useActsGuide();
onMounted(init);

const contentFile = computed<string>({
  get() {
    return props.config.actsGuideFilePath ?? contentPath.value;
  },
  set(value) {
    props.config.actsGuideFilePath = value.trim() || null;
  },
});

function confirmResetGuide() {
  if (window.confirm(t("acts_guide.confirm_reset_guide"))) resetGuide();
}

function confirmResetAll() {
  if (window.confirm(t("acts_guide.confirm_reset_all"))) resetAll();
}
</script>
