<script setup>
import { ref, shallowRef, computed, watch, onMounted, nextTick } from "vue";
import { Swiper, SwiperSlide } from "swiper/vue";
import { FreeMode, A11y } from "swiper/modules";
import "swiper/css";
import "swiper/css/free-mode";
import registerTheme from "@utils/registerTheme";
import fetchNui from "@utils/fetchNui";
import { theme } from "@stores/theme";
import { useNuiEvent } from "@composables/useNuiEvent";
import { useKeyHandler } from "@composables/useKeyHandler";
import { useVehiclePreview } from "@composables/useVehiclePreview";
import VehicleImage from "@components/VehicleImage";
import CatalogSelect from "@components/CatalogSelect";
import Dialog from "@components/Dialog";
import TestDriveHud from "@components/TestDriveHud";
import Toasts from "@components/Toasts";
import { notify } from "@stores/notifications";
import Scribble from "@icons/Scribble";
import CloseIcon from "@icons/Close";
import Search from "@icons/Search";
import Car from "@icons/Car";
import Gem from "@icons/Gem";
import ArrowLeft from "@icons/ArrowLeft";
import ArrowRight from "@icons/ArrowRight";

let themeReady = Promise.resolve();
let openVersion = 0;
const display = ref(false);
const logo = ref("./images/logo.webp");
const search = ref("");
const sort = ref("name");
const sortOptions = [
  { Value: "name", Label: "Nome A–Z" },
  { Value: "price", Label: "Menor preço" },
];
const classes = ref([]);
const vehicles = ref({});
const classOptions = computed(() =>
  classes.value.map((value) => ({ Value: value, Label: value })),
);
const discounts = ref({});
const currentClass = ref("");
const currentVehicle = ref("");
const tax = ref(0);
const taxTime = ref("MENSAL");
const rentalMonths = ref(1);
const catalog = shallowRef(null);
const close = () => {
  if (buying.value) return;
  openVersion++;
  fetchNui("Close");
  display.value = false;
};
const setupCatalog = (swiper) => {
  catalog.value = swiper;
  const index = Object.keys(filtered.value).indexOf(currentVehicle.value);
  if (index >= 0) swiper.slideTo(index, 0);
};
const scrollCatalog = (direction) => {
  if (!catalog.value || catalog.value.destroyed) return;
  direction > 0 ? catalog.value.slideNext() : catalog.value.slidePrev();
};
const isTyping = () =>
  ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName);
watch(currentVehicle, async () => {
  await nextTick();
  const index = Object.keys(filtered.value).indexOf(currentVehicle.value);
  if (index >= 0 && catalog.value && !catalog.value.destroyed) {
    catalog.value.update();
    catalog.value.slideTo(index);
  }
});

const filtered = computed(() => {
  let entries = Object.entries(vehicles.value)
    .filter(([, v]) => v.Mode && v.Mode !== "Work")
    .sort(([, a], [, b]) => a.Name.localeCompare(b.Name));

  if (!search.value)
    entries = entries.filter(([, v]) => v.Class == currentClass.value);

  if (sort.value === "price")
    entries = entries.sort(([, a], [, b]) =>
      a.Gemstone !== b.Gemstone
        ? a.Gemstone - b.Gemstone
        : a.Price !== b.Price
          ? a.Price - b.Price
          : a.Name.localeCompare(b.Name),
    );

  if (search.value)
    entries = entries.filter(([, v]) =>
      v.Name.toLowerCase().includes(search.value.toLowerCase()),
    );

  return entries.reduce((acc, [id, v]) => ((acc[id] = v), acc), {});
});

watch(filtered, async () => {
  await nextTick();
  if (catalog.value && !catalog.value.destroyed) {
    catalog.value.update();
    catalog.value.slideTo(
      Math.max(0, Object.keys(filtered.value).indexOf(currentVehicle.value)),
      0,
    );
  }
});

const vehicle = computed(() => vehicles.value[currentVehicle.value]);
const previewLoading = ref(false);
let previewVersion = 0;

import { formatNumber as format } from "@utils/formatNumber";

const discount = (price, vehicleClass) =>
  Math.floor(
    price * (discounts.value[vehicleClass] ?? discounts.value.Default ?? 1),
  );

const mount = async () => {
  const model = currentVehicle.value;
  const version = ++previewVersion;
  previewLoading.value = !!model;
  if (!model) return;
  try {
    await fetchNui("Mount", { Vehicle: model });
  } catch {
    // A ficha continua disponível pela configuração, mesmo sem a prévia 3D.
  } finally {
    if (version === previewVersion) previewLoading.value = false;
  }
};
const drive = () => fetchNui("Drive", { Vehicle: currentVehicle.value });

const changeVehicle = (direction) => {
  const keys = Object.keys(filtered.value);
  const index = keys.findIndex((k) => k == currentVehicle.value);
  if (keys.length <= 1) return;
  if (direction == "left") {
    const i = index - 1 < 0 ? keys.length - 1 : index - 1;
    currentVehicle.value = keys[i] || "";
  } else {
    const i = index + 1 > keys.length - 1 ? 0 : index + 1;
    currentVehicle.value = keys[i] || "";
  }
  mount();
};

const selectVehicle = (id) => {
  if (currentVehicle.value != id) {
    currentVehicle.value = id;
    mount();
  }
};

const selectClass = (value) => {
  currentClass.value = value;
  search.value = "";
  const first = Object.keys(filtered.value)[0] || "";
  if (currentVehicle.value !== first) {
    currentVehicle.value = first;
    mount();
  }
};

const isGift = ref(false);
const giftPassport = ref("");
const buying = ref(false);
const showDialog = ref(false);
const previewEnabled = computed(
  () =>
    display.value &&
    !!currentVehicle.value &&
    !showDialog.value &&
    !previewLoading.value,
);
const previewMouse = useVehiclePreview(previewEnabled, currentVehicle);
const draggingPreview = previewMouse.dragging;
const previewError = previewMouse.error;

const toggleDialog = (value) => {
  if (value) {
    rentalMonths.value = 1;
    isGift.value = false;
    giftPassport.value = "";
  }
  showDialog.value = value;
};

const buy = async () => {
  if (buying.value) return;
  const passport = Number(giftPassport.value);
  if (isGift.value && (!Number.isSafeInteger(passport) || passport <= 0)) {
    notify({
      type: "vermelho",
      title: "Erro",
      text: "Por favor, insira um passaporte válido para presentear.",
    });
    return;
  }
  buying.value = true;
  try {
    const result = await fetchNui("Buy", {
      Vehicle: currentVehicle.value,
      ...(isGift.value ? { Passport: passport } : {}),
    });
    if (result === true) toggleDialog(false);
    else if (result !== false)
      notify({
        type: "vermelho",
        title: "Compra não concluída",
        text:
          result?.Message ||
          "Não foi possível concluir a compra. Confira saldo e disponibilidade.",
      });
  } catch {
    notify({
      type: "vermelho",
      title: "Erro",
      text: "Falha de comunicação. Tente novamente.",
    });
  } finally {
    buying.value = false;
  }
};

watch(display, (visible) => {
  toggleDialog(false);
  if (!visible) {
    previewVersion++;
    previewLoading.value = false;
  }
});

useNuiEvent("Open", async (payload) => {
  const version = ++openVersion;
  await themeReady;
  if (version !== openVersion) return;
  const {
    Logo,
    Classes,
    Stock,
    Discounts,
    Tax,
    TaxTime,
    SelectedVehicle,
    Resume,
  } = payload;
  const allowed = Object.entries(Classes || {})
    .filter(([, enabled]) => enabled === true)
    .map(([name]) => name);
  const catalog = theme.value.vehicles || {};
  if (!Resume) search.value = "";
  classes.value = [];
  vehicles.value = Object.fromEntries(
    Object.entries(catalog)
      .filter(
        ([, item]) =>
          item &&
          typeof item.Name === "string" &&
          typeof item.Class === "string" &&
          item.Mode &&
          item.Mode !== "Work" &&
          (!allowed.length || allowed.includes(item.Class)),
      )
      .map(([model, item]) => [
        model,
        {
          ...item,
          ...(item.Stock ? { StockRemaining: Stock?.[model] ?? 0 } : {}),
        },
      ]),
  );
  discounts.value = Discounts || {};
  tax.value = Tax || 0;
  taxTime.value = TaxTime;
  for (const v of Object.values(vehicles.value)) {
    if (v.Mode && v.Mode !== "Work" && !classes.value.includes(v.Class))
      classes.value.push(v.Class);
  }
  classes.value = classes.value.sort((a, b) => a.localeCompare(b));
  const restored = vehicles.value[SelectedVehicle];
  if (!Resume || !classes.value.includes(currentClass.value)) {
    currentClass.value = restored?.Class || classes.value[0] || "";
  }
  currentVehicle.value = restored
    ? SelectedVehicle
    : Object.keys(filtered.value)[0] || "";
  mount();
  logo.value = `./images/${Logo}`;
  display.value = true;
});

useNuiEvent("Notify", (payload = {}) => {
  notify({
    type: payload.Type,
    title: payload.Title,
    text: payload.Message,
    timeout: payload.Timeout,
  });
});

useNuiEvent("Close", () => {
  openVersion++;
  display.value = false;
});

useKeyHandler("Escape", () => {
  if (display.value) {
    if (showDialog.value) {
      if (!buying.value) toggleDialog(false);
    } else close();
  }
});
useKeyHandler("a", () => {
  if (display.value && !showDialog.value && !isTyping())
    fetchNui("Rotate", { Direction: "Left" });
});
useKeyHandler("d", () => {
  if (display.value && !showDialog.value && !isTyping())
    fetchNui("Rotate", { Direction: "Right" });
});

onMounted(() => {
  themeReady = registerTheme({
    vehicles: { variable: "vehicles", default: {} },
    main: {
      rgb: true,
      fromTo: true,
      hover: true,
      grayscaleCheck: true,
      default: "#5865f2",
    },
    mainText: { rgb: true, default: "#ffffff" },
    currency: { variable: "currency", default: "$" },
    shadow: { variable: "shadow", default: true },
    "accept-letter": { rgb: true, default: "#dcffe9" },
    "accept-background": { rgb: true, hover: true, default: "#3fa466" },
    "reject-letter": { rgb: true, default: "#ffe8e8" },
    "reject-background": { rgb: true, hover: true, default: "#ad4443" },
  });
});
</script>

<template>
  <div class="size-full flex items-center justify-center">
    <Transition name="fade">
      <main
        v-if="display"
        class="showroom"
        :class="{ 'showroom-grayscale': theme.grayscale }"
      >
        <div class="showroom-backdrop" aria-hidden="true">
          <div
            v-if="theme.shadow"
            class="absolute inset-0 pointer-events-none opacity-50"
          >
            <Scribble
              class="absolute -top-[25rem] -left-[17.5rem] w-[50rem] h-[50rem] opacity-5"
              :class="theme.grayscale ? 'text-white' : 'text-main'"
            />
            <div
              class="absolute -top-[34.5rem] -left-[30rem] w-[60rem] h-[60rem] opacity-40"
              :class="
                theme.grayscale
                  ? 'bg-shadow-circle-grayscale'
                  : 'bg-shadow-circle'
              "
            ></div>
            <Scribble
              class="absolute -top-[29.5rem] -left-[25rem] w-[50rem] h-[50rem]"
              :class="theme.grayscale ? 'text-white opacity-50' : 'text-main'"
            />
            <div
              class="absolute -top-[17.5rem] -left-[15.5rem] w-[60rem] h-[60rem] opacity-20"
              :class="
                theme.grayscale
                  ? 'bg-shadow-circle-grayscale'
                  : 'bg-shadow-circle'
              "
            ></div>
          </div>
        </div>
        <header class="showroom-topbar">
          <div class="showroom-brand"
            ><img :src="logo" alt="Concessionária"
          /></div>
          <div class="showroom-top-actions"
            ><span class="showroom-preview-hint"
              ><kbd>A</kbd><kbd>D</kbd> Girar
              <span class="showroom-hint-separator">·</span> Arraste para girar </span
            ><button
              class="showroom-close"
              aria-label="Fechar concessionária"
              @click="close"
              ><span>SAIR</span><kbd>ESC</kbd
              ><CloseIcon class="size-4" /></button
          ></div>
        </header>

        <div class="showroom-stage">
          <section
            v-if="vehicle"
            class="showroom-information"
            aria-label="Ficha técnica"
          >
            <div class="showroom-model">
              <span class="showroom-model-icon"><Car class="size-6" /></span>
              <div class="showroom-model-copy">
                <span class="showroom-eyebrow">{{ vehicle.Class }}</span>
                <h2>{{ vehicle.Name }}</h2>
              </div>
            </div>
            <div class="showroom-section-title"
              ><h3>Ficha técnica</h3><span></span
            ></div>
            <dl class="showroom-metrics">
              <div v-if="vehicle.Speed != null" class="showroom-speed"
                ><dt>Velocidade</dt
                ><dd>{{ vehicle.Speed }} <small>KM/H</small></dd></div
              >
              <div v-if="vehicle.Acceleration != null"
                ><dt>Aceleração</dt><dd>{{ vehicle.Acceleration }}</dd></div
              >
              <div v-if="vehicle.Brake != null"
                ><dt>Frenagem</dt><dd>{{ vehicle.Brake }}</dd></div
              >
              <div v-if="vehicle.Gears > 0"
                ><dt>Marchas</dt><dd>{{ vehicle.Gears }}</dd></div
              >
              <div v-if="vehicle.Traction"
                ><dt>Tração</dt><dd>{{ vehicle.Traction }}</dd></div
              >
              <div v-if="vehicle.Performance"
                ><dt>Performance</dt><dd>{{ vehicle.Performance }}</dd></div
              >
              <div
                ><dt>Porta-luvas</dt
                ><dd>{{ format(vehicle.Glove) }} <small>KG</small></dd></div
              >
              <div
                ><dt>Porta-malas</dt
                ><dd>{{ format(vehicle.Weight) }} <small>KG</small></dd></div
              >
            </dl>
          </section>

          <div
            class="showroom-center"
            :class="{
              'preview-enabled': previewEnabled,
              'preview-dragging': draggingPreview,
            }"
            aria-label="Prévia do veículo: arraste para girar"
            @pointerdown="previewMouse.start"
            @pointermove="previewMouse.move"
            @pointerup="previewMouse.stop"
            @pointercancel="previewMouse.stop"
            @lostpointercapture="previewMouse.stop"
          >
            <p v-if="previewError" class="showroom-preview-error" role="status"
              >Não foi possível atualizar a prévia. Tente novamente.</p
            >
          </div>

          <section
            v-if="vehicle"
            class="showroom-purchase"
            aria-label="Comprar veículo"
          >
            <span class="showroom-purchase-label">{{
              vehicle.Mode === "Rental"
                ? "VALOR DO ALUGUEL"
                : "VALOR DO VEÍCULO"
            }}</span>
            <div class="showroom-price"
              ><template v-if="vehicle.Gemstone > 0"
                ><Gem class="size-6" />{{
                  format(discount(vehicle.Gemstone, vehicle.Class))
                }}</template
              ><template v-else
                ><span>{{ theme.currency }}</span
                ><strong>{{
                  format(discount(vehicle.Price, vehicle.Class))
                }}</strong></template
              ></div
            >
            <div class="showroom-purchase-details"
              ><div
                ><span>Taxa {{ (taxTime || "MENSAL").toLowerCase() }}</span
                ><strong
                  >{{ theme.currency
                  }}{{ format(Math.round(vehicle.Price * tax)) }}</strong
                ></div
              ><div v-if="vehicle.Stock"
                ><span>Disponibilidade</span
                ><strong
                  :class="{ 'showroom-sold': !(vehicle.StockRemaining > 0) }"
                  >{{
                    vehicle.StockRemaining > 0
                      ? `${format(vehicle.StockRemaining)} em estoque`
                      : "Esgotado"
                  }}</strong
                ></div
              ><div v-if="vehicle.Mode === 'Rental'"
                ><span>Modalidade</span><strong>Aluguel</strong></div
              ></div
            >
            <div class="showroom-purchase-actions"
              ><button
                class="showroom-buy"
                :disabled="!!vehicle.Stock && !(vehicle.StockRemaining > 0)"
                @click="toggleDialog(true)"
                >{{
                  vehicle.Mode === "Rental"
                    ? "Alugar veículo"
                    : "Comprar veículo"
                }}<ArrowRight class="size-4" /></button
              ><button class="showroom-drive" @click="drive"
                >Fazer test drive <Car class="size-4" /></button
            ></div>
            <p class="showroom-purchase-note"
              >Conheça o veículo antes de escolher.</p
            >
          </section>
          <div v-if="!vehicle" class="showroom-stage-empty"
            ><Car class="size-10" /><p
              >Encontre seu próximo veículo no catálogo.</p
            ></div
          >
        </div>

        <section class="showroom-catalog" aria-label="Catálogo de veículos">
          <div class="showroom-catalog-toolbar">
            <div class="showroom-catalog-title"
              ><h3>Explore o catálogo</h3
              ><span>{{ Object.keys(filtered).length }} veículos</span
              ><span
                v-if="vehicle && filtered[currentVehicle]"
                class="showroom-catalog-position"
                >{{
                  String(
                    Object.keys(filtered).indexOf(currentVehicle) + 1,
                  ).padStart(2, "0")
                }}
                /
                {{
                  String(Object.keys(filtered).length).padStart(2, "0")
                }}</span
              ></div
            ><div class="showroom-catalog-filters"
              ><CatalogSelect
                id="catalog-category"
                v-model="currentClass"
                label="Categoria"
                :options="classOptions"
                searchable
                class="showroom-category-filter"
                @update:model-value="selectClass" /><CatalogSelect
                id="catalog-sort"
                v-model="sort"
                label="Ordenação"
                :options="sortOptions"
                class="showroom-sort-filter" /><label class="showroom-search"
                ><Search class="size-4" /><input
                  v-model="search"
                  placeholder="Pesquisar veículo"
                  aria-label="Pesquisar veículo" /><button
                  v-if="search"
                  aria-label="Limpar pesquisa"
                  @click="search = ''"
                  ><CloseIcon class="size-3" /></button></label
              ><div class="showroom-scroll-actions"
                ><button
                  aria-label="Rolar catálogo para esquerda"
                  @click="scrollCatalog(-1)"
                  ><ArrowLeft class="size-4" /></button
                ><button
                  aria-label="Rolar catálogo para direita"
                  @click="scrollCatalog(1)"
                  ><ArrowRight class="size-4" /></button></div></div
          ></div>
          <Swiper
            v-if="Object.keys(filtered).length"
            class="showroom-vehicles"
            :modules="[FreeMode, A11y]"
            slides-per-view="auto"
            :space-between="10"
            :slides-per-group-auto="true"
            :free-mode="{ enabled: true, momentumRatio: 0.5 }"
            :grab-cursor="true"
            :threshold="6"
            :prevent-clicks="true"
            :prevent-clicks-propagation="true"
            :watch-overflow="true"
            @swiper="setupCatalog"
            @before-destroy="catalog = null"
          >
            <SwiperSlide
              v-for="(item, id) in filtered"
              :key="id"
              class="showroom-vehicle-slide"
            >
              <button
                class="showroom-vehicle"
                :class="{ selected: currentVehicle === id }"
                :aria-pressed="currentVehicle === id"
                @click="selectVehicle(id)"
              >
                <span class="showroom-vehicle-art"
                  ><VehicleImage :model="id" :name="item.Name" /><span
                    v-if="currentVehicle === id"
                    class="showroom-vehicle-selected"
                    aria-hidden="true"
                  ></span
                ></span>
                <span class="showroom-vehicle-info">
                  <strong :title="item.Name">{{ item.Name }}</strong>
                  <span v-if="search" class="showroom-vehicle-category">{{
                    item.Class
                  }}</span>
                  <span class="showroom-vehicle-price">
                    <template v-if="item.Gemstone > 0">
                      <Gem class="showroom-vehicle-currency" />
                      <strong>{{
                        format(discount(item.Gemstone, item.Class))
                      }}</strong>
                    </template>
                    <template v-else>
                      <span class="showroom-vehicle-currency">{{
                        theme.currency
                      }}</span>
                      <strong>{{
                        format(discount(item.Price, item.Class))
                      }}</strong>
                    </template>
                  </span>
                </span>
              </button>
            </SwiperSlide>
          </Swiper>
          <div
            v-if="!Object.keys(filtered).length"
            class="showroom-catalog-empty"
            ><Search class="size-6" /><p>Nenhum veículo encontrado.</p
            ><button v-if="search" @click="search = ''"
              >Limpar pesquisa</button
            ></div
          >
          <div class="showroom-catalog-footer"
            ><span>Selecione um veículo para conhecer os detalhes.</span
            ><span>IMAGENS ILUSTRATIVAS</span></div
          >
        </section>
      </main>
    </Transition>

    <TestDriveHud />
    <Toasts />

    <!-- Confirmação de compra/aluguel -->
    <Dialog
      :show="!!(showDialog && vehicle)"
      :title="
        (vehicle && vehicle.Mode == 'Rental' ? 'Aluguel' : 'Compra') +
        ' de veículo'
      "
      :icon="Car"
      :confirm-text="
        isGift
          ? 'Presentear'
          : vehicle?.Mode === 'Rental'
            ? 'Alugar'
            : 'Comprar'
      "
      :loading="buying"
      @confirm="buy"
      @close="toggleDialog(false)"
    >
      <div v-if="vehicle" class="space-y-2">
        <div
          class="rounded-lg bg-white/[0.025] border border-white/5 p-5 flex items-center justify-between gap-4"
        >
          <p class="text-white/50">Modelo</p>
          <p class="font-extrabold">{{ vehicle.Name }}</p>
        </div>
        <div
          class="rounded-lg bg-white/[0.025] border border-white/5 p-5 flex items-center justify-between gap-4"
        >
          <p class="text-white/50"
            >Preço{{ vehicle.Mode === "Rental" ? " total" : "" }}</p
          >
          <p class="font-extrabold text-white whitespace-nowrap">
            <template v-if="vehicle.Gemstone > 0">
              <Gem class="w-3 h-3 min-w-3 min-h-3 inline-flex -mt-1" />
              {{
                format(
                  discount(vehicle.Gemstone, vehicle.Class) *
                    (vehicle.Mode === "Rental" ? rentalMonths : 1),
                )
              }}
            </template>
            <template v-else>
              {{ theme.currency
              }}{{
                format(
                  discount(vehicle.Price, vehicle.Class) *
                    (vehicle.Mode === "Rental" ? rentalMonths : 1),
                )
              }}
            </template>
          </p>
        </div>
        <div
          class="mt-8 w-full flex items-center gap-4 p-2 bg-white/[0.025] ring-1 ring-white/5 rounded-md"
        >
          <p class="flex-1 text-left truncate pl-4">É um presente?</p>
          <button
            type="button"
            role="switch"
            :aria-checked="isGift"
            aria-label="Comprar como presente"
            :disabled="buying"
            class="relative bg-white/[0.025] w-40 h-10 rounded-md p-1 cursor-pointer"
            @click="isGift = !isGift"
          >
            <span class="relative block size-full"
              ><span
                class="absolute top-1/2 left-0 -translate-y-1/2 w-1/2 h-full rounded flex items-center justify-center font-semibold transition-all"
                :class="
                  isGift
                    ? 'translate-x-full ' +
                      (theme.grayscale
                        ? 'bg-white text-from'
                        : 'bg-main text-mainText')
                    : 'bg-white/15'
                "
                >{{ isGift ? "SIM" : "NÃO" }}</span
              ></span
            >
          </button>
        </div>
        <div
          v-if="isGift"
          class="mt-2 w-full flex items-center gap-4 p-2 bg-white/[0.025] ring-1 ring-white/5 rounded-md"
        >
          <label for="gift-passport" class="flex-1 text-left truncate pl-4"
            >Passaporte</label
          >
          <input
            id="gift-passport"
            v-model="giftPassport"
            type="text"
            inputmode="numeric"
            maxlength="12"
            :disabled="buying"
            class="w-40 rounded-md bg-white/[0.025] text-center py-2 px-4"
            @input="giftPassport = giftPassport.replace(/[^0-9]/g, '')"
          />
        </div>
      </div>
    </Dialog>
  </div>
</template>
