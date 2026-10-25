// Imported only by the development mock, never by the production entry.
const vehicle = (Name, Class, Price, extra = {}) => ({
  Name,
  Class,
  Price,
  Mode: "Buy",
  Gemstone: 0,
  Glove: 5,
  Weight: 80,
  Speed: 190,
  Brake: 0.75,
  Gears: 6,
  Acceleration: 0.32,
  ...extra,
});

const showroom = {
  adder: vehicle("Adder", "Esportivo", 1000000, {
    Stock: 5,
    Weight: 150,
    Speed: 240,
  }),
  comet2: vehicle("Comet", "Esportivo", 380000),
  elegy: vehicle("Elegy RH8", "Esportivo", 290000),
  jester: vehicle("Jester", "Esportivo", 520000),
  sultanrs: vehicle("Sultan RS", "Esportivo", 450000, {
    Stock: 3,
    Traction: "Integral",
  }),
  zentorno: vehicle("Zentorno", "Esportivo", 725000, {
    Gemstone: 350,
    Speed: 260,
    Performance: "A",
  }),
  baller: vehicle("Baller", "SUV", 90000, {
    Weight: 600,
    Speed: 180,
    Traction: "Integral",
  }),
  cavalcade: vehicle("Cavalcade", "SUV", 60000, { Weight: 700, Speed: 170 }),
  dubsta: vehicle("Dubsta", "SUV", 180000, { Weight: 300 }),
  bati: vehicle("Bati 801", "Motocicletas", 85000, {
    Glove: 0,
    Weight: 15,
    Speed: 220,
  }),
  akuma: vehicle("Akuma", "Motocicletas", 95000, {
    Glove: 0,
    Weight: 10,
    Speed: 230,
  }),
  sanchez: vehicle("Sanchez", "Motocicletas", 45000, {
    Glove: 0,
    Weight: 15,
    Gears: 5,
  }),
  benson: vehicle("Benson", "Comercial", 150000, {
    Gemstone: 500,
    Weight: 1200,
    Speed: 130,
  }),
  mule: vehicle("Mule", "Comercial", 110000, {
    Gemstone: 300,
    Weight: 1500,
    Speed: 110,
  }),
  pounder: vehicle("Pounder", "Comercial", 250000, {
    Gemstone: 700,
    Weight: 2000,
    Speed: 120,
  }),
  t20: vehicle("T20", "Aluguel", 1500000, {
    Mode: "Rental",
    Gemstone: 200,
    Speed: 250,
  }),
  osiris: vehicle("Osiris", "Aluguel", 1700000, {
    Mode: "Rental",
    Gemstone: 250,
    Speed: 255,
  }),
  police: vehicle("Viatura de serviço", "Serviço", 0, { Mode: "Work" }),
};

export const presets = [
  "default",
  "long",
  "empty",
  "sold-out",
  "rental",
  "bikes",
  "missing-image",
  "edge",
];

export function createFixture(preset = "default") {
  if (!presets.includes(preset))
    throw new Error(`Preset inválido: ${preset}. Use ${presets.join(", ")}.`);
  let catalog = structuredClone(showroom);
  if (preset === "empty") catalog = {};
  if (preset === "rental")
    catalog = Object.fromEntries(
      Object.entries(catalog).filter(([, v]) => v.Mode === "Rental"),
    );
  if (preset === "bikes")
    catalog = Object.fromEntries(
      Object.entries(catalog).filter(([, v]) => v.Class === "Motocicletas"),
    );
  if (preset === "sold-out")
    catalog = Object.fromEntries(
      Object.entries(catalog).filter(([, v]) => v.Stock),
    );
  if (preset === "missing-image")
    catalog = {
      mock_missing_vehicle: vehicle(
        "Veículo sem imagem",
        "Customizados",
        35000,
      ),
    };
  if (preset === "edge")
    catalog = {
      adder: vehicle(
        "Adder · Edição especial de aniversário com nome extenso",
        "Esportivo",
        987654321,
        { Stock: 1 },
      ),
      mock_missing_vehicle: {
        Name: "Modelo com ficha parcial",
        Class: "Esportivo",
        Mode: "Buy",
        Price: 0,
        Gemstone: 0,
        Glove: 0,
        Weight: 0,
      },
      zentorno: vehicle("Zentorno Premium", "Esportivo", 0, {
        Gemstone: 999999,
      }),
    };
  if (preset === "long") {
    const models =
      "alpha autarch banshee banshee2 bestiagts blista2 buffalo buffalo2 bullet carbonizzare cheetah coquette cyclone deveste elegy2 entityxf feltzer2 fmj furoregt infernus italigtb jester2 kuruma lynx massacro massacro2 nero ninef ninef2 omnis prototipo rapidgt reaper schafter3 sentinel3 seven70 specter surano tempesta tropos turismor vacca verlierer2 voltic".split(
        " ",
      );
    models.forEach((model, i) => {
      catalog[model] = vehicle(
        model.charAt(0).toUpperCase() + model.slice(1),
        "Esportivo",
        150000 + i * 23000,
      );
    });
  }
  const stock = Object.fromEntries(
    Object.entries(catalog)
      .filter(([, v]) => v.Stock)
      .map(([model, v]) => [model, preset === "sold-out" ? 0 : v.Stock]),
  );
  return { catalog, stock };
}
