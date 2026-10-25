<script setup>
import { theme } from "@stores/theme";
</script>

<template>
  <div class="spec-card relative bg-card rounded-lg overflow-hidden">
    <div
      class="absolute top-0 left-0 w-full h-full z-0 pointer-events-none opacity-40"
    >
      <div
        class="absolute -top-28 -left-24 w-48 h-48 opacity-40"
        :class="
          theme.grayscale ? 'bg-shadow-circle-grayscale' : 'bg-shadow-circle'
        "
      ></div>
      <div
        class="absolute -top-14 -left-12 w-48 h-48 opacity-20"
        :class="
          theme.grayscale ? 'bg-shadow-circle-grayscale' : 'bg-shadow-circle'
        "
      ></div>
      <div
        class="absolute -bottom-12 -right-7 w-44 h-44 opacity-25"
        :class="
          theme.grayscale ? 'bg-shadow-circle-grayscale' : 'bg-shadow-circle'
        "
      ></div>
      <div
        class="absolute -bottom-16 -right-14 w-48 h-48 opacity-15"
        :class="
          theme.grayscale ? 'bg-shadow-circle-grayscale' : 'bg-shadow-circle'
        "
      ></div>
    </div>
    <div
      class="spec-card-content relative z-10 flex items-center justify-between h-14 min-h-14 px-4"
    >
      <slot />
    </div>
  </div>
</template>
