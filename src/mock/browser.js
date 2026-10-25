/** Browser-only simulator for the dealership NUI contract. */
import isBrowser from "@utils/isBrowser";
import registerTheme from "@utils/registerTheme";
import { theme as appTheme } from "@stores/theme";
import { createFixture, presets } from "./fixtures";

if (import.meta.env.DEV && isBrowser()) {
  window.__dealershipMock?.dispose();
  const RESOURCE = "dealership";
  const THEME_URL = "https://cdn.atmus.dev.br/theme.json";
  const BACKGROUND_URL = "https://cdn.atmus.dev.br/background-vehicle.jpg";
  const FAVICON_URL = "https://cdn.atmus.dev.br/favicon.png";
  const originalFetch = window.fetch;
  const realFetch = originalFetch.bind(window);
  const originalResource = window.GetParentResourceName;
  const resourceStub = () => RESOURCE;
  if (typeof originalResource !== "function")
    window.GetParentResourceName = resourceStub;

  const clone = (value) => JSON.parse(JSON.stringify(value));
  const defaults = () => ({
    latency: 160,
    duration: 60,
    timeScale: 1,
    cash: 5000000,
    gems: 1000,
    allowBuy: true,
    allowDrive: true,
  });
  let settings = defaults();
  let fixture = createFixture();
  let preset = "default";
  let shop = {
    Logo: "logo.webp",
    Classes: {},
    Discounts: { Default: 1, Esportivo: 0.9 },
    Tax: 0.15,
    TaxTime: "MENSAL",
  };
  let visible = false;
  let drive = null;
  let driveTimer = null;
  let mountVersion = 0;
  let alive = true;
  let themeRequest = null;
  let themeOverrides = {};
  let lastResult = null;
  let lastSelection = "";
  const failures = new Set();
  const calls = [];
  const purchases = [];
  const recipients = {
    101: { Passport: 101, Name: "Ana Souza", Online: true, Slots: 4 },
    202: { Passport: 202, Name: "Bruno Lima", Online: false, Slots: 3 },
    303: { Passport: 303, Name: "Carla Santos", Online: true, Slots: 0 },
  };

  const preview = { Vehicle: "", Rotation: 0 };
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const record = (type, name, data) => {
    calls.push({ at: Date.now(), type, name, data: clone(data ?? null) });
    if (calls.length > 100) calls.shift();
  };
  const emit = (Action, Payload) => {
    if (!alive) return;
    record("event", Action, Payload);
    window.postMessage({ Action, Payload }, "*");
  };
  const stopDrive = () => {
    clearInterval(driveTimer);
    driveTimer = null;
    drive = null;
  };
  const hideDrive = () => {
    stopDrive();
    emit("TestDrive", { Active: false });
  };
  const clearPreview = () => {
    mountVersion++;
    Object.assign(preview, { Vehicle: "", Rotation: 0 });
  };
  const allowed = (model) => {
    const item = fixture.catalog[model];
    const classes = Object.entries(shop.Classes || {})
      .filter(([, enabled]) => enabled === true)
      .map(([name]) => name);
    return !!(
      item &&
      item.Mode &&
      item.Mode !== "Work" &&
      (!classes.length || classes.includes(item.Class))
    );
  };
  const firstModel = () =>
    allowed("adder")
      ? "adder"
      : Object.keys(fixture.catalog)
          .filter(allowed)
          .sort((a, b) =>
            fixture.catalog[a].Name.localeCompare(fixture.catalog[b].Name),
          )[0] || "";
  function open(options = {}) {
    hideDrive();
    clearPreview();
    const { SelectedVehicle, Resume = false, Stock, ...context } = options;
    shop = { ...shop, ...context };
    if (Stock) fixture.stock = { ...fixture.stock, ...Stock };
    visible = true;
    emit("Open", {
      ...clone(shop),
      Stock: clone(fixture.stock),
      SelectedVehicle: allowed(SelectedVehicle)
        ? SelectedVehicle
        : firstModel(),
      Resume,
    });
  }
  function close() {
    hideDrive();
    clearPreview();
    visible = false;
    emit("Close");
  }
  function resume(model = lastSelection || preview.Vehicle) {
    open({ SelectedVehicle: model, Resume: true });
  }
  function finishDrive() {
    if (!drive) return false;
    const model = drive.Vehicle;
    hideDrive();
    resume(model);
    return true;
  }
  function startDrive(model) {
    hideDrive();
    clearPreview();
    visible = false;
    emit("Close");
    drive = {
      Vehicle: model,
      Duration: settings.duration,
      Remaining: settings.duration,
      Started: performance.now(),
      TimeScale: settings.timeScale,
    };
    const tick = () => {
      if (!drive || !alive) return;
      drive.Remaining = Math.max(
        0,
        drive.Duration -
          ((performance.now() - drive.Started) / 1000) * drive.TimeScale,
      );
      if (drive.Remaining <= 0) return finishDrive();
      emit("TestDrive", {
        Active: true,
        Remaining: Math.ceil(drive.Remaining),
        Duration: drive.Duration,
      });
    };
    tick();
    driveTimer = setInterval(tick, 250);
  }
  function result(ok, message) {
    lastResult = { ok, message };
    console[ok ? "info" : "warn"](`[mock] ${message}`);
    emit("Notify", {
      Type: ok ? "verde" : "amarelo",
      Title: ok ? "Sucesso" : "Aviso",
      Message: message,
    });
    return ok;
  }
  const getTheme = () => {
    if (!themeRequest)
      themeRequest = (async () => {
        try {
          const response = await realFetch(THEME_URL);
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return await response.json();
        } catch (error) {
          console.warn("[mock] Tema indisponível; usando cores padrão.", error);
          return {
            main: "#5865f2",
            mainText: "#ffffff",
            currency: "R$",
            shadow: true,
          };
        }
      })();
    return themeRequest;
  };
  const callbacks = {
    Theme: async () => ({
      ...(await getTheme()),
      ...themeOverrides,
      vehicles: clone(fixture.catalog),
    }),
    Mount: ({ Vehicle }) => {
      if (!visible || drive || !allowed(Vehicle)) return false;
      if (preview.Vehicle !== Vehicle)
        Object.assign(preview, { Vehicle, Rotation: 0 });
      lastSelection = Vehicle;
      return "Ok";
    },
    Rotate: ({ Vehicle, Delta, Direction }) => {
      if (
        !visible ||
        !preview.Vehicle ||
        (Vehicle && Vehicle !== preview.Vehicle)
      )
        return "Ok";
      const offset = Number.isFinite(Delta)
        ? Math.max(-25, Math.min(25, Delta))
        : Direction === "Left"
          ? -5
          : 5;
      preview.Rotation = (preview.Rotation + offset) % 360;
      return "Ok";
    },
    Buy: ({ Vehicle, Passport }) => {
      if (!visible || !allowed(Vehicle))
        return result(
          false,
          "Compra recusada: veículo indisponível nesta loja.",
        );
      if (!settings.allowBuy)
        return result(false, "Compra recusada pelo cenário configurado.");
      const person = Passport !== undefined ? recipients[Passport] : null;
      if (
        Passport !== undefined &&
        (!Number.isSafeInteger(Passport) || !person)
      )
        return result(false, "Passaporte inválido para presentear.");
      const item = fixture.catalog[Vehicle];
      const owner = person?.Passport || 1;
      const existing =
        item.Mode === "Rental" &&
        purchases.find(
          (p) =>
            p.Vehicle === Vehicle &&
            p.Passport === owner &&
            p.Mode === "Rental",
        );
      if (person && person.Slots <= 0 && !existing)
        return result(false, "A garagem do destinatário está cheia.");
      if (item.Stock && !existing && !(fixture.stock[Vehicle] > 0))
        return result(false, "Estoque esgotado.");
      const gemstone = item.Gemstone > 0;
      const rate = shop.Discounts?.[item.Class] ?? shop.Discounts?.Default ?? 1;
      const price = Math.floor((gemstone ? item.Gemstone : item.Price) * rate);
      const wallet = gemstone ? "gems" : "cash";
      if (settings[wallet] < price)
        return result(false, "Saldo insuficiente para esta compra.");
      settings[wallet] -= price;
      if (item.Stock && !existing) fixture.stock[Vehicle]--;
      const Plate =
        existing?.Plate ||
        `MOCK${String(purchases.length + 1).padStart(4, "0")}`;
      purchases.push({
        Vehicle,
        Price: price,
        Currency: wallet,
        Mode: item.Mode,
        Passport: person?.Passport || 1,
        Plate,
      });
      if (person && !existing) person.Slots--;
      result(
        true,
        `${item.Mode === "Rental" ? "Aluguel" : "Compra"} concluído: ${item.Name}.`,
      );
      close();
      return true;
    },
    Drive: ({ Vehicle }) => {
      if (drive || !visible || !allowed(Vehicle) || !settings.allowDrive)
        return result(false, "Test drive indisponível.");
      startDrive(Vehicle);
      return "Ok";
    },
    Close: () => {
      close();
      return "Ok";
    },
  };
  const json = (data, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  const mockFetch = async (input, init) => {
    let url;
    try {
      url = new URL(
        typeof input === "string" || input instanceof URL
          ? String(input)
          : input.url,
      );
    } catch {
      return realFetch(input, init);
    }
    if (
      ![RESOURCE, "vrp", "nui-fallback"].includes(url.hostname) ||
      !["https:", "http:"].includes(url.protocol)
    )
      return realFetch(input, init);
    const method = url.pathname.slice(1);
    const signal = init?.signal || input?.signal;
    if (signal?.aborted)
      throw new DOMException("Request aborted", "AbortError");
    let data = {};
    try {
      const body =
        init?.body ??
        (input instanceof Request ? await input.clone().text() : null);
      if (body) data = JSON.parse(body);
      if (!data || typeof data !== "object" || Array.isArray(data))
        return json({ error: "Corpo inválido" }, 400);
    } catch {
      return json({ error: "JSON inválido" }, 400);
    }
    record("callback", method, data);
    if (!callbacks[method]) {
      console.warn(`[mock] Callback desconhecido: ${method}`);
      return json({ error: "Callback desconhecido" }, 404);
    }
    const version = method === "Mount" ? ++mountVersion : null;
    const failed = failures.delete(method);
    await wait(settings.latency);
    if (signal?.aborted)
      throw new DOMException("Request aborted", "AbortError");
    if (failed) result(false, `Falha simulada no callback ${method}.`);
    if (!alive || failed || (method === "Mount" && version !== mountVersion))
      return json(false);
    return json(await callbacks[method](data));
  };
  window.fetch = mockFetch;

  // These assets are owned only by this development session.
  const background = {};
  let icon = null;
  let createdIcon = false;
  let originalIcon = null;
  const applyAssets = () => {
    icon = document.querySelector("link[rel~='icon']");
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
      createdIcon = true;
    }
    originalIcon = icon.getAttribute("href");
    icon.href = FAVICON_URL;
    for (const key of [
      "backgroundImage",
      "backgroundSize",
      "backgroundPosition",
      "backgroundRepeat",
    ])
      background[key] = document.body.style[key];
    Object.assign(document.body.style, {
      backgroundImage: `url("${BACKGROUND_URL}")`,
      backgroundSize: "cover",
      backgroundPosition: "center",
      backgroundRepeat: "no-repeat",
    });
  };
  if (document.body) applyAssets();
  else
    document.addEventListener("DOMContentLoaded", applyAssets, { once: true });

  function configure(options = {}) {
    const next = { ...settings };
    for (const key of ["latency", "cash", "gems"])
      if (key in options) {
        if (
          !Number.isFinite(options[key]) ||
          options[key] < 0 ||
          (key === "latency" && options[key] > 10000)
        )
          throw new Error(`Valor inválido para ${key}.`);
        next[key] = options[key];
      }
    for (const key of ["duration", "timeScale"])
      if (key in options) {
        if (
          !Number.isFinite(options[key]) ||
          options[key] <= 0 ||
          options[key] > 3600
        )
          throw new Error(`Valor inválido para ${key}.`);
        next[key] = options[key];
      }
    for (const key of ["allowBuy", "allowDrive"])
      if (key in options) next[key] = !!options[key];
    settings = next;
    return clone(settings);
  }
  function load(name = "default") {
    const next = createFixture(name);
    hideDrive();
    fixture = next;
    preset = name;
    lastSelection = "";
    shop = {
      Logo: "logo.webp",
      Classes: {},
      Discounts: { Default: 1, Esportivo: 0.9 },
      Tax: 0.15,
      TaxTime: "MENSAL",
    };
    // Theme JSON is serialized by fetch: sync the new fixture with the already-mounted store.
    appTheme.value.vehicles = clone(fixture.catalog);
    open();
    return Object.keys(fixture.catalog).length;
  }
  async function setTheme(mode = "default") {
    if (mode !== "default" && mode !== "grayscale")
      throw new Error("Use default ou grayscale.");
    themeOverrides =
      mode === "grayscale"
        ? { main: "#ededed", mainText: "#121212", scripts: {} }
        : {};
    appTheme.value.grayscale = false;
    await registerTheme({
      main: {
        rgb: true,
        fromTo: true,
        hover: true,
        grayscaleCheck: true,
        default: "#5865f2",
      },
      mainText: { rgb: true, default: "#ffffff" },
    });
  }
  const api = {
    preview,
    notify: (
      type = "amarelo",
      title = "Aviso",
      text = "Notificação de teste",
      timeout = 5000,
    ) =>
      emit("Notify", {
        Type: type,
        Title: title,
        Message: text,
        Timeout: timeout,
      }),
    open,
    close,
    resume,
    load,
    reset: () => {
      settings = defaults();
      failures.clear();
      calls.length = 0;
      purchases.length = 0;
      lastResult = null;

      recipients[101].Slots = 4;
      recipients[202].Slots = 3;
      recipients[303].Slots = 0;
      load();
      return setTheme();
    },
    stock: (model, remaining) => {
      if (
        !fixture.catalog[model]?.Stock ||
        !Number.isInteger(remaining) ||
        remaining < 0
      )
        throw new Error(
          "Informe um modelo com estoque e uma quantidade inteira não negativa.",
        );
      fixture.stock[model] = remaining;
      resume(preview.Vehicle);
    },
    configure,
    failNext: (method = "Buy") => {
      if (!callbacks[method]) throw new Error(`Callback inválido: ${method}`);
      failures.add(method);
    },
    drive: async (options = {}) => {
      configure(options);
      const response = await mockFetch(`https://${RESOURCE}/Drive`, {
        method: "POST",
        body: JSON.stringify({
          Vehicle: options.Vehicle || preview.Vehicle || firstModel(),
        }),
      });
      return response.json();
    },
    endDrive: finishDrive,
    driveStatus: (payload = {}) => {
      const model = preview.Vehicle || firstModel();
      close();
      drive = {
        Vehicle: model,
        Duration: payload.Duration || 60,
        Remaining: payload.Remaining ?? 42,
      };
      emit("TestDrive", {
        Active: true,
        Duration: 60,
        Remaining: 42,
        ...payload,
      });
    },
    theme: setTheme,
    state: () =>
      clone({
        preset,
        settings,
        shop,
        stock: fixture.stock,
        preview,
        drive,
        lastResult,
        purchases,

        recipients,
        calls,
        visible,
      }),
    empty: () => load("empty"),
    missingImage: () => load("missing-image"),
    send: (Action, Payload) => {
      if (Action === "Open" || Action === "Close") {
        hideDrive();
        clearPreview();
        visible = Action === "Open";
      }
      if (Action === "Open") {
        const { Stock, SelectedVehicle, Resume, ...context } = Payload || {};
        shop = { ...shop, ...context };
        if (Stock) fixture.stock = { ...fixture.stock, ...Stock };
      }
      emit(Action, Payload);
    },
    help: () =>
      console.log(
        [
          "%c[mock] dealership — helpers disponíveis em window.nui:",
          "  nui.open({ Classes: { SUV: true } })   // abre a loja atual; opções são opcionais",
          "  nui.close()                           // fecha e interrompe timers",
          "  nui.resume('adder')                    // reabre preservando seleção e busca",
          "  nui.load('long')                       // troca o cenário de dados",
          `  Presets: ${presets.join(", ")}`,
          "  nui.reset()                           // restaura dados, saldo e configuração",
          "  nui.stock('adder', 0)                  // altera estoque e atualiza a loja",
          "  nui.configure({ latency: 800, cash: 0 }) // latência, saldo, gems, allowBuy/allowDrive",
          "  Presentes: passaportes 101 (online), 202 (offline), 303 (garagem cheia).",
          "  nui.failNext('Buy')                    // próxima chamada devolve false",
          "  nui.drive({ duration: 60, timeScale: 5 }) // inicia teste; relógio acelerado opcional",
          "  nui.endDrive()                        // encerra teste e retorna ao catálogo",
          "  nui.driveStatus({ Remaining: 10 })     // prévia estática do indicador de tempo",
          "  nui.theme('grayscale')                 // tema grayscale ou default",
          "  nui.state()                           // estado, histórico de chamadas e compras",
          "  nui.empty()                           // atalho para cenário vazio",
          "  nui.missingImage()                    // atalho para imagem ausente",
          "  nui.send('TestDrive', { Active: false }) // evento NUI manual",
          "  nui.notify('vermelho', 'Erro', 'Mensagem') // toast no padrão do pause",
          "  nui.help()                            // exibe esta ajuda",
          "  nui.preview                           // modelo e rotação simulados; sem render 3D",
        ].join("\n"),
        "font-weight:bold",
      ),
  };
  window.nui = api;
  const seedTimer = setTimeout(() => {
    open();
    api.help();
  }, 50);
  function dispose() {
    alive = false;
    clearTimeout(seedTimer);
    stopDrive();
    document.removeEventListener("DOMContentLoaded", applyAssets);
    if (window.fetch === mockFetch) window.fetch = originalFetch;
    if (window.GetParentResourceName === resourceStub) {
      if (originalResource === undefined) delete window.GetParentResourceName;
      else window.GetParentResourceName = originalResource;
    }
    if (document.body) Object.assign(document.body.style, background);
    if (icon) {
      if (createdIcon) icon.remove();
      else if (originalIcon === null) icon.removeAttribute("href");
      else icon.setAttribute("href", originalIcon);
    }
    if (window.nui === api) delete window.nui;
    if (window.__dealershipMock?.dispose === dispose)
      delete window.__dealershipMock;
  }
  window.__dealershipMock = { dispose };
  if (import.meta.hot) {
    import.meta.hot.dispose(dispose);
    import.meta.hot.accept(() => window.location.reload());
  }
}
