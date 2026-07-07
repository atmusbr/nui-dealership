<script setup>
import { ref, computed, watch, onMounted } from "vue";
import registerTheme from "@utils/registerTheme";
import fetchNui from "@utils/fetchNui";
import { theme } from "@stores/theme";
import { useNuiEvent } from "@composables/useNuiEvent";
import { useKeyHandler } from "@composables/useKeyHandler";
import Card from "@components/Card";
import Dialog from "@components/Dialog";
import Scribble from "@icons/Scribble";
import Search from "@icons/Search";
import Car from "@icons/Car";
import Gem from "@icons/Gem";
import ArrowLeft from "@icons/ArrowLeft";
import ArrowRight from "@icons/ArrowRight";


const display = ref(false);
const logo = ref("./images/logo.webp");
const search = ref("");
const sort = ref("name");
const classes = ref([]);
const vehicles = ref({});
const discounts = ref({});
const currentClass = ref("");
const currentVehicle = ref("");
const tax = ref(0);
const taxTime = ref("MENSAL");
const rentalMonths = ref(1);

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

const vehicle = computed(() => vehicles.value[currentVehicle.value]);

import { formatNumber as format } from "@utils/formatNumber";

const discount = (price, vehicleClass) =>
  Math.floor(
    price * (discounts.value[vehicleClass] ?? discounts.value.Default ?? 1),
  );

const mount = () => fetchNui("Mount", { Vehicle: currentVehicle.value });
const drive = () => fetchNui("Drive", { Vehicle: currentVehicle.value });

const changeClass = (direction) => {
  search.value = "";
  const index = classes.value.findIndex((c) => c == currentClass.value);
  if (direction == "left") {
    const i = index - 1 < 0 ? classes.value.length - 1 : index - 1;
    currentClass.value = classes.value[i] || "";
  } else {
    const i = index + 1 > classes.value.length - 1 ? 0 : index + 1;
    currentClass.value = classes.value[i] || "";
  }
  currentVehicle.value = Object.keys(filtered.value)[0] || "";
  mount();
};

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

const buying = ref(false);
const showDialog = ref(false);

const toggleDialog = (value) => {
  if (value) rentalMonths.value = 1;
  showDialog.value = value;
};

const buy = () => {
  if (buying.value) return;
  buying.value = true;
  fetchNui("Buy", { Vehicle: currentVehicle.value }).finally(() => {
    buying.value = false;
    toggleDialog(false);
  });
};

watch(display, () => toggleDialog(false));

useNuiEvent("Open", (payload) => {
  const { Logo, Vehicles, Discounts, Tax, TaxTime } = payload;
  search.value = "";
  vehicles.value = Vehicles;
  discounts.value = Discounts;
  tax.value = Tax || 0;
  taxTime.value = TaxTime;
  for (const v of Object.values(vehicles.value)) {
    if (v.Mode && v.Mode !== "Work" && !classes.value.includes(v.Class))
      classes.value.push(v.Class);
  }
  classes.value = classes.value.sort((a, b) => a.localeCompare(b));
  currentClass.value = classes.value[0] || "";
  currentVehicle.value = Object.keys(filtered.value)[0] || "";
  mount();
  logo.value = `./images/${Logo}`;
  display.value = true;
});

useNuiEvent("Close", () => {
  display.value = false;
});

useKeyHandler("Escape", () => {
  if (display.value) {
    fetchNui("Close");
    display.value = false;
  }
});
useKeyHandler("a", () => {
  if (display.value) fetchNui("Rotate", { Direction: "Left" });
});
useKeyHandler("d", () => {
  if (display.value) fetchNui("Rotate", { Direction: "Right" });
});

onMounted(() => {
  registerTheme({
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
    <!-- Fundo (gradiente + decoração) -->
    <Transition name="slide-left">
      <div
        v-if="display"
        class="absolute -z-[1] top-0 left-0 size-full bg-gradient-to-r from-from to-50%"
      >
        <div
          v-if="theme.shadow"
          class="absolute top-0 left-0 w-full h-full z-0 pointer-events-none opacity-50"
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
    </Transition>

    <!-- Painel esquerdo: logo, classes, busca, ordenação, lista -->
    <Transition name="slide-left">
      <div
        v-if="display"
        class="absolute top-0 left-16 py-16 w-96 h-full flex flex-col items-stretch gap-12"
      >
        <img :src="logo" class="h-16 w-full object-center object-contain" />
        <div
          class="flex-1 w-full flex flex-col items-stretch gap-2 overflow-hidden"
        >
          <div class="flex items-center gap-2">
            <ArrowLeft
              class="w-6 h-6 min-w-6 min-h-6 cursor-pointer text-white/60 hover:text-white transition-colors"
              @click="changeClass('left')"
            />
            <p class="flex-1 text-center text-2xl font-extrabold truncate">
              {{ currentClass }}
            </p>
            <ArrowRight
              class="w-6 h-6 min-w-6 min-h-6 cursor-pointer text-white/60 hover:text-white transition-colors"
              @click="changeClass('right')"
            />
          </div>
          <div class="relative h-14">
            <Search
              class="size-6 absolute z-10 top-1/2 right-6 -translate-y-1/2 pointer-events-none text-white/50"
            />
            <input
              v-model="search"
              type="text"
              placeholder="Pesquisar"
              class="relative z-0 rounded-lg w-full h-full bg-from/40 pl-6 pr-16 placeholder:text-white/50 focus:bg-from/70 transition-colors"
            />
          </div>
          <div class="flex items-stretch w-full h-9 text-sm">
            <button
              class="flex-1 transition-colors rounded-l-lg"
              :class="
                sort == 'name'
                  ? theme.grayscale
                    ? 'bg-white text-black'
                    : 'bg-main text-mainText'
                  : 'bg-from/40 hover:bg-from/70'
              "
              :disabled="sort == 'name'"
              @click="sort = 'name'"
            >
              A-Z
            </button>
            <button
              class="flex-1 transition-colors rounded-r-lg"
              :class="
                sort == 'price'
                  ? theme.grayscale
                    ? 'bg-white text-black'
                    : 'bg-main text-mainText'
                  : 'bg-from/40 hover:bg-from/70'
              "
              :disabled="sort == 'price'"
              @click="sort = 'price'"
            >
              PREÇO
            </button>
          </div>
          <div
            class="flex-1 flex flex-col items-stretch gap-2 overflow-hidden overflow-y-auto scrollbar-hide pr-1"
          >
            <div
              v-for="(item, id) in filtered"
              :key="id"
              class="flex items-center justify-between gap-2 rounded-lg h-16 min-h-16 px-6 transition-colors"
              :class="
                currentVehicle == id
                  ? theme.grayscale
                    ? 'bg-white text-black'
                    : 'bg-main text-mainText'
                  : 'cursor-pointer bg-from/40 text-white/50 hover:bg-from/70'
              "
              @click="selectVehicle(id)"
            >
              <div class="flex items-center gap-2 overflow-hidden">
                <Car class="w-4 h-4 min-w-4 min-h-4" />
                <p class="truncate">{{ item.Name }}</p>
              </div>
              <div
                class="flex items-center gap-1 text-sm py-1.5 px-2.5 rounded-md tracking-widest"
                :class="
                  currentVehicle == id
                    ? theme.grayscale
                      ? 'bg-from/20'
                      : 'bg-from/10'
                    : 'bg-white/5'
                "
              >
                <template v-if="item.Gemstone > 0">
                  <Gem class="w-3 h-3 min-w-3 min-h-3 -mt-0.5" />
                  <p>{{ format(discount(item.Gemstone, item.Class)) }}</p>
                </template>
                <p v-else>
                  {{ theme.currency
                  }}{{ format(discount(item.Price, item.Class)) }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Navegador de veículo (rodapé central) -->
    <Transition name="slide-down">
      <div
        v-if="display && vehicle"
        class="absolute bottom-16 left-1/2 -translate-x-1/2 w-96 flex items-center gap-2"
      >
        <ArrowLeft
          class="w-8 h-8 min-w-8 min-h-8 cursor-pointer text-white/60 hover:text-white transition-colors"
          @click="changeVehicle('left')"
        />
        <p class="flex-1 text-center text-2xl font-extrabold truncate">
          {{ vehicle.Name }}
        </p>
        <ArrowRight
          class="w-8 h-8 min-w-8 min-h-8 cursor-pointer text-white/60 hover:text-white transition-colors"
          @click="changeVehicle('right')"
        />
      </div>
    </Transition>

    <!-- Painel direito: specs, preço e ações -->
    <Transition name="slide-right">
      <div
        v-if="display && vehicle"
        class="absolute bottom-16 right-16 w-80 flex flex-col"
      >
        <div class="flex flex-col gap-2">
          <Card v-if="vehicle.Speed">
            <p class="text-white/50">Velocidade</p>
            <p
              >{{ vehicle.Speed }}
              <span class="text-white/50 text-xs">KM/H</span></p
            >
          </Card>
          <Card v-if="vehicle.Brake">
            <p class="text-white/50">Freio</p>
            <p>{{ vehicle.Brake }}</p>
          </Card>
          <Card v-if="vehicle.Gears">
            <p class="text-white/50">Marchas</p>
            <p>{{ vehicle.Gears }}</p>
          </Card>
          <Card v-if="vehicle.Acceleration">
            <p class="text-white/50">Aceleração</p>
            <p>{{ vehicle.Acceleration }}</p>
          </Card>
          <Card v-if="vehicle.Performance">
            <p class="text-white/50">Performance</p>
            <p>{{ vehicle.Performance }}</p>
          </Card>
          <Card>
            <p class="text-white/50">Porta Malas</p>
            <p>{{ format(vehicle.Weight) }}kg</p>
          </Card>
          <Card>
            <p class="text-white/50">Taxa</p>
            <p>
              {{ theme.currency }}{{ format(Math.round(vehicle.Price * tax)) }}
              <span class="text-white/50 text-xs">{{ taxTime }}</span>
            </p>
          </Card>
          <Card v-if="vehicle.Stock">
            <p class="text-white/50">Estoque</p>
            <p>
              {{ vehicle.StockRemaining > 0 ? format(vehicle.StockRemaining) : "Esgotado" }}
              <span v-if="vehicle.StockRemaining > 0" class="text-white/50 text-xs">UNIDADES</span>
            </p>
          </Card>
        </div>
        <div
          class="flex items-center justify-center gap-2 text-center text-4xl font-extrabold mt-12 mb-2 drop-shadow-light"
        >
          <template v-if="vehicle.Gemstone > 0">
            <Gem class="w-7 h-7 min-w-3 min-h-3" />
            <p>{{ format(discount(vehicle.Gemstone, vehicle.Class)) }}</p>
          </template>
          <p v-else>
            {{ theme.currency
            }}{{ format(discount(vehicle.Price, vehicle.Class)) }}
          </p>
        </div>
        <button
          class="mt-2 rounded-lg px-6 h-14 text-lg font-medium text-reject-letter bg-reject-background transition-colors hover:bg-reject-backgroundHover tracking-widest"
          @click="drive"
        >
          Testar
        </button>
        <button
          class="mt-2 rounded-lg px-6 h-14 text-lg font-medium text-accept-letter bg-accept-background transition-colors hover:bg-accept-backgroundHover tracking-widest"
          @click="toggleDialog(true)"
        >
          {{ vehicle.Mode == "Rental" ? "Alugar" : "Comprar" }}
        </button>
      </div>
    </Transition>

    <!-- Confirmação de compra/aluguel -->
    <Dialog
      :show="!!(showDialog && vehicle)"
      :title="
        (vehicle && vehicle.Mode == 'Rental' ? 'Aluguel' : 'Compra') +
        ' de veículo'
      "
      :icon="Car"
      confirm-text="Confirmar"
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
        <p class="pt-4 text-center text-white/50">
          Deseja confirmar
          {{ vehicle.Mode == "Rental" ? "o aluguel" : "a compra" }}?
        </p>
      </div>
    </Dialog>
  </div>
</template>
