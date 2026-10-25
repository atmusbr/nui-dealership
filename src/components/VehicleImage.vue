<script setup>
import { ref, computed, watch } from "vue";

const props = defineProps({ model: String, name: String });
const stage = ref(0);
watch(
  () => props.model,
  () => {
    stage.value = 0;
  },
);
const source = computed(() => {
  const filename = `${encodeURIComponent(props.model || "unknown")}.webp`;
  return [
    `https://docs.fivem.net/vehicles/${filename}`,
    `nui://vrp/config/vehicles/${filename}`,
    "./images/vehicle-unknown.webp",
  ][stage.value];
});
</script>

<template>
  <img
    :src="source"
    :class="{ 'vehicle-image-placeholder': stage === 2 }"
    :alt="name || model || 'Veículo'"
    draggable="false"
    loading="lazy"
    @error="stage < 2 && stage++"
  />
</template>
