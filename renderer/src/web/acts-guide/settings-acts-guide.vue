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
    <p v-if="extended && storageError" class="mb-2 text-red-500">
      {{ storageError }}
    </p>
    <p v-if="extended" class="mb-4 text-gray-400">
      {{ t("acts_guide.settings_help") }}
    </p>
    <button
      v-if="extended"
      class="px-2 py-1 bg-gray-700 rounded"
      :disabled="pending"
      @click="confirmResetAll"
    >
      {{ t("acts_guide.reset_all") }}
    </button>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export default defineComponent({ name: "acts_guide.name" });
</script>

<script setup lang="ts">
import { onMounted } from "vue";
import { useI18n } from "vue-i18n";
import { useActsGuide } from "./state";

const { t } = useI18n();
const {
  activeCharacter,
  guideZone,
  extended,
  storageError,
  pending,
  init,
  resetAll,
} = useActsGuide();
onMounted(init);

function confirmResetAll() {
  if (window.confirm(t("acts_guide.confirm_reset_all"))) resetAll();
}
</script>
