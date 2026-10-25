<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import { onClickOutside } from "@vueuse/core";
import { theme } from "@stores/theme";
import ArrowRight from "@icons/ArrowRight";
import Search from "@icons/Search";

const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, required: true },
  modelValue: { type: String, default: "" },
  options: { type: Array, default: () => [] },
  searchable: { type: Boolean, default: false },
});
const emit = defineEmits(["update:modelValue"]);
const root = ref(null);
const trigger = ref(null);
const menu = ref(null);
const input = ref(null);
const list = ref(null);
const opened = ref(false);
const query = ref("");
const active = ref(0);
const position = ref({});
const items = computed(() =>
  props.options.filter((item) =>
    item.Label.toLocaleLowerCase("pt-BR").includes(
      query.value.trim().toLocaleLowerCase("pt-BR"),
    ),
  ),
);
const selected = computed(
  () =>
    props.options.find((item) => item.Value === props.modelValue)?.Label ||
    "Selecione",
);

function place() {
  if (!opened.value || !trigger.value) return;
  const rect = trigger.value.getBoundingClientRect();
  const above = rect.top - 16;
  const below = innerHeight - rect.bottom - 16;
  const up = above > below;
  const width = Math.min(rect.width, innerWidth - 32);
  position.value = {
    left: `${Math.min(Math.max(rect.left, 16), innerWidth - width - 16)}px`,
    width: `${width}px`,
    maxHeight: `${Math.min(320, Math.max(80, up ? above : below))}px`,
    ...(up
      ? { bottom: `${innerHeight - rect.top + 8}px` }
      : { top: `${rect.bottom + 8}px` }),
  };
}
function close(restore = false) {
  opened.value = false;
  if (restore) trigger.value?.focus();
}
async function reveal() {
  await nextTick();
  list.value
    ?.querySelector(`[data-index="${active.value}"]`)
    ?.scrollIntoView({ block: "nearest" });
}
async function open() {
  query.value = "";
  active.value = Math.max(
    0,
    props.options.findIndex((item) => item.Value === props.modelValue),
  );
  opened.value = true;
  place();
  await nextTick();
  (props.searchable ? input.value : list.value)?.focus();
  reveal();
}
function select(item) {
  emit("update:modelValue", item.Value);
  close(true);
}
function keydown(event) {
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    close(true);
  } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
    // Home/End keep their normal text-editing behavior in the search field.
    if (event.target === input.value && ["Home", "End"].includes(event.key))
      return;
    event.preventDefault();
    if (!items.value.length) return;
    if (event.key === "Home") active.value = 0;
    else if (event.key === "End") active.value = items.value.length - 1;
    else
      active.value =
        (active.value +
          (event.key === "ArrowDown" ? 1 : -1) +
          items.value.length) %
        items.value.length;
    reveal();
  } else if (event.key === "Enter" && items.value[active.value]) {
    event.preventDefault();
    select(items.value[active.value]);
  } else if (event.key === "Tab") close();
}
watch(query, () => {
  active.value = 0;
  reveal();
});
watch(
  () => props.modelValue,
  () => close(),
);
watch(opened, (value) => {
  const method = value ? "addEventListener" : "removeEventListener";
  window[method]("resize", place);
});
onClickOutside(root, () => close(), { ignore: [menu] });
onBeforeUnmount(() => window.removeEventListener("resize", place));
</script>

<template>
  <div ref="root" class="catalog-select">
    <button
      ref="trigger"
      type="button"
      class="catalog-select-trigger"
      :class="{ opened }"
      :aria-label="label"
      aria-haspopup="listbox"
      :aria-expanded="opened"
      :aria-controls="`${id}-list`"
      @click="opened ? close() : open()"
      @keydown.down.prevent="open"
      @keydown.up.prevent="open"
      @keydown.esc.stop="close()"
    >
      <span class="catalog-select-caption">{{
        label === "Ordenação" ? "Ordenar" : label
      }}</span>
      <span class="catalog-select-value">{{ selected }}</span>
      <ArrowRight class="catalog-select-chevron" />
    </button>
    <Teleport to="body">
      <div
        v-if="opened"
        ref="menu"
        class="catalog-select-menu"
        :class="{ 'showroom-grayscale': theme.grayscale }"
        :style="position"
        @keydown.stop="keydown"
      >
        <label v-if="searchable" class="catalog-select-search"
          ><Search class="size-4" /><input
            ref="input"
            v-model="query"
            placeholder="Buscar categoria"
            :aria-label="`Buscar ${label.toLowerCase()}`"
            :aria-controls="`${id}-list`"
            :aria-activedescendant="
              items[active] ? `${id}-option-${active}` : undefined
            "
        /></label>
        <div
          :id="`${id}-list`"
          ref="list"
          role="listbox"
          :aria-label="label"
          tabindex="0"
          :aria-activedescendant="
            items[active] ? `${id}-option-${active}` : undefined
          "
          class="catalog-select-options"
        >
          <div
            v-for="(item, index) in items"
            :id="`${id}-option-${index}`"
            :key="item.Value"
            role="option"
            :aria-selected="modelValue === item.Value"
            :data-index="index"
            :class="{
              selected: modelValue === item.Value,
              highlighted: active === index,
            }"
            @mousemove="active = index"
            @mousedown.prevent
            @click="select(item)"
            ><span>{{ item.Label }}</span
            ><span
              v-if="modelValue === item.Value"
              class="catalog-select-dot"
            ></span
          ></div>
          <p v-if="!items.length" class="catalog-select-empty"
            >Nenhuma categoria encontrada.</p
          >
        </div>
      </div>
    </Teleport>
  </div>
</template>
