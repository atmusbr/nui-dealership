<script setup>
import { ref, provide } from "vue";
import { onClickOutside } from "@vueuse/core";
import { theme } from "@stores/theme";
import Spinner from "@icons/Spinner";
import Close from "@icons/Close";

const props = defineProps({
  id: { type: String, required: false },
  show: { type: Boolean, required: true, default: false },
  confirmText: { type: String, required: false, default: "Ok" },
  title: { type: String, required: true, default: "Título" },
  icon: { type: Object, required: true },
  loading: { type: Boolean, required: false, default: false },
  confirmDisabled: { type: Boolean, default: false },
});
const emit = defineEmits(["close", "confirm"]);

const target = ref(null);
// Lista de elementos a ignorar no clique-fora (preenchida por filhos, ex.: Select).
const dialogIgnore = [];
provide("dialogIgnore", dialogIgnore);
onClickOutside(target, () => close(), { ignore: dialogIgnore });

const confirm = () => {
  if (!props.loading && !props.confirmDisabled) emit("confirm");
};
const close = () => {
  if (!props.loading) emit("close");
};
</script>

<template>
  <Teleport to="body">
    <Transition name="fade" appear>
      <div
        v-if="show"
        class="fixed top-0 left-0 w-full h-full flex items-center justify-center z-[9994] bg-card bg-opacity-80"
      ></div>
    </Transition>
    <Transition name="zoom" appear>
      <div
        v-if="show"
        class="fixed top-0 left-0 w-full h-full flex items-center justify-center p-8 z-[9995]"
      >
        <div
          ref="target"
          role="dialog"
          aria-modal="true"
          :aria-label="title"
          class="bg-from/95 border border-white/10 p-7 rounded-2xl shadow-sm flex flex-col w-[35rem]"
        >
          <div
            class="overflow-hidden rounded-lg bg-white/[0.025] border border-white/5 p-5 px-7 flex items-center justify-between mb-6"
          >
            <div class="flex items-center gap-4">
              <component
                :is="icon"
                class="w-5 h-5 min-w-max"
                :class="[theme.grayscale ? 'text-white/30' : 'text-main']"
              />
              <p class="font-extrabold text-lg">{{ title }}</p>
            </div>
            <Close
              class="w-4 h-4 text-white/20 min-w-max transition-colors hover:text-white/50 cursor-pointer"
              @click="close"
            />
          </div>
          <slot />
          <div class="w-full flex flex-col items-center text-center mt-6">
            <button
              class="rounded-lg py-3 px-10 flex items-center justify-center gap-2 transition-colors"
              :class="[
                theme.grayscale
                  ? 'bg-white text-black hover:bg-neutral-300 disabled:bg-white/50 disabled:hover:bg-white/50'
                  : 'bg-main hover:bg-mainHover text-mainText disabled:bg-main/50 disabled:hover:bg-main/50 disabled:text-mainText/50',
              ]"
              :disabled="loading || confirmDisabled"
              @click="confirm"
            >
              <Spinner v-if="loading" class="size-5 min-w-5" />
              <p>{{ confirmText }}</p>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
