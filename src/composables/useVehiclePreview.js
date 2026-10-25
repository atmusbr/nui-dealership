import { onBeforeUnmount, ref, watch } from "vue";
import fetchNui from "@utils/fetchNui";

/** Mouse controls are restricted to the preview; at most one request is in flight. */
export function useVehiclePreview(enabled, model) {
  const dragging = ref(false);
  const error = ref(false);
  let pointer = null;
  let target = null;
  let lastX = 0;
  let rotation = 0;
  let timer = null;
  let busy = false;
  let disposed = false;
  let version = 0;

  function stop() {
    dragging.value = false;
    if (target && pointer !== null && target.hasPointerCapture(pointer))
      target.releasePointerCapture(pointer);
    target = null;
    pointer = null;
  }
  function reset() {
    version++;
    stop();
    rotation = 0;
    error.value = false;
    clearTimeout(timer);
    timer = null;
  }
  function schedule() {
    if (
      !disposed &&
      enabled.value &&
      !busy &&
      timer === null &&
      rotation
    )
      timer = setTimeout(flush, 32);
  }
  async function flush() {
    timer = null;
    if (!enabled.value || busy || disposed) return;
    busy = true;
    const current = version;
    const Vehicle = model.value;
    try {
      if (rotation) {
        const Delta = Math.max(-25, Math.min(25, rotation));
        rotation -= Delta;
        await fetchNui("Rotate", { Vehicle, Delta });
      }
    } catch {
      if (current === version) {
        rotation = 0;
            error.value = true;
      }
    } finally {
      busy = false;
      schedule();
    }
  }
  function start(event) {
    if (!enabled.value || event.button !== 0) return;
    event.preventDefault();
    target = event.currentTarget;
    pointer = event.pointerId;
    lastX = event.clientX;
    target.setPointerCapture(pointer);
    dragging.value = true;
    error.value = false;
  }
  function move(event) {
    if (!dragging.value || !enabled.value || event.pointerId !== pointer)
      return;
    rotation = Math.max(
      -180,
      Math.min(180, rotation + (event.clientX - lastX) * 0.35),
    );
    lastX = event.clientX;
    schedule();
  }
  watch([enabled, model], reset, { flush: "sync" });
  window.addEventListener("blur", reset);
  onBeforeUnmount(() => {
    disposed = true;
    reset();
    window.removeEventListener("blur", reset);
  });
  return { dragging, error, start, move, stop };
}
