<script setup>
import { computed, ref } from "vue";
import { useNuiEvent } from "@composables/useNuiEvent";

const active = ref(false);
const remaining = ref(60);
const duration = ref(60);
const number = (value, fallback) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;
// A contagem é sincronizada pelo Lua.
useNuiEvent("TestDrive", (payload = {}) => {
  active.value = !!(
    payload &&
    typeof payload.Remaining === "number" &&
    payload.Active !== false
  );
  if (!active.value) return;
  duration.value = Math.max(1, number(payload.Duration, 60));
  remaining.value = Math.max(
    0,
    Math.min(duration.value, number(payload.Remaining, duration.value)),
  );
});
useNuiEvent("Open", () => {
  active.value = false;
});
const clock = computed(() => {
  const seconds = Math.ceil(remaining.value);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
});
const nearEnd = computed(
  () => remaining.value <= Math.min(15, duration.value * 0.25),
);
</script>

<template>
  <Transition name="fade">
    <aside
      v-if="active"
      class="test-drive-hud"
      :class="{ warning: nearEnd }"
      aria-label="Tempo restante do test drive"
    >
      <span class="test-drive-label"
        ><strong>Test drive</strong><small>Tempo restante</small></span
      >
      <strong class="test-drive-clock">{{ clock }}</strong>
    </aside>
  </Transition>
</template>

<style scoped>
.test-drive-hud {
  position: fixed;
  z-index: 20;
  bottom: 2rem;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 1.5rem;
  padding: 0.7rem 1rem;
  border: 1px solid #ffffff12;
  border-radius: 0.55rem;
  background: linear-gradient(
    135deg,
    rgb(var(--from) / 0.9),
    rgb(var(--to) / 0.85)
  );
  color: #ffffffe0;
  pointer-events: none;
}
.test-drive-label {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}
.test-drive-label strong {
  font-size: 0.75rem;
  font-weight: 600;
}
.test-drive-label small {
  font-size: 0.6rem;
  color: #ffffff70;
}
.test-drive-clock {
  font-size: 1.3rem;
  font-weight: 650;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}
.warning .test-drive-clock {
  color: #f0bc77;
}
</style>
