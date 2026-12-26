// Category definitions drive the admin form, product cards, detail overlay, search,
// filters and WhatsApp messages. To add a new product line later (monitors, printers…),
// add a category here — no other code needs to change.

export type FieldType = "text" | "number" | "select";

export interface SpecField {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  /** Suggested values (datalist for text, options for select/number). */
  options?: (string | number)[];
  /** Allow values other than `options` (text with suggestions). */
  freeText?: boolean;
  placeholder?: string;
  help?: string;
  /** Format a stored value for display. */
  format?: (v: string | number) => string;
  /** Show as a filter group in the public catalogue. */
  filter?: boolean;
  /** Show on the compact product card. */
  onCard?: boolean;
}

export interface Category {
  id: string;
  /** Plural, used in navigation and page titles. */
  name: string;
  singular: string;
  /** Badge shown on cards, e.g. REFURBISHED / NEW. */
  badge: string;
  badgeStyle: "new" | "refurbished";
  enabled: boolean;
  intro: string;
  fields: SpecField[];
  /** Fields (by key) shown as a one-line "processor" style summary. */
  whatsappFields: { label: string; value: (p: { brand: string; model: string; specs: Record<string, unknown> }) => string }[];
}

export const formatGb = (v: string | number) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return String(v);
  return n >= 1024 && n % 1024 === 0 ? `${n / 1024} TB` : `${n} GB`;
};

const s = (v: unknown) => (v === undefined || v === null ? "" : String(v)).trim();

export const laptopProcessor = (specs: Record<string, unknown>) =>
  [s(specs.processorFamily), s(specs.processorModel)].filter(Boolean).join(" ");

export const laptopProcessorWithGen = (specs: Record<string, unknown>) => {
  const proc = laptopProcessor(specs);
  const gen = s(specs.generation);
  return gen ? `${proc} (${gen})` : proc;
};

export const laptopStorage = (specs: Record<string, unknown>) =>
  [specs.storageGb ? formatGb(specs.storageGb as number) : "", s(specs.storageType)].filter(Boolean).join(" ");

const laptopFields: SpecField[] = [
  {
    key: "processorFamily",
    label: "Processor",
    type: "text",
    required: true,
    freeText: true,
    options: [
      "Intel Core i3", "Intel Core i5", "Intel Core i7", "Intel Core i9",
      "Intel Core Ultra 5", "Intel Core Ultra 7", "Intel Celeron", "Intel Pentium",
      "AMD Ryzen 3", "AMD Ryzen 5", "AMD Ryzen 7", "AMD Ryzen 9",
      "Apple M1", "Apple M2", "Apple M3",
    ],
    placeholder: "e.g. Intel Core i5",
    filter: true,
  },
  {
    key: "processorModel",
    label: "Processor model",
    type: "text",
    placeholder: "e.g. 1145G7",
    help: "Optional exact CPU model number.",
  },
  {
    key: "generation",
    label: "Generation",
    type: "text",
    freeText: true,
    options: ["6th Gen", "7th Gen", "8th Gen", "10th Gen", "11th Gen", "12th Gen", "13th Gen", "Ryzen 3000", "Ryzen 4000", "Ryzen 5000", "Ryzen 7000"],
    placeholder: "e.g. 11th Gen",
    filter: true,
  },
  {
    key: "ramGb",
    label: "RAM",
    type: "number",
    required: true,
    options: [4, 8, 12, 16, 24, 32, 64],
    format: (v) => formatGb(v),
    filter: true,
    onCard: true,
  },
  {
    key: "storageGb",
    label: "Storage capacity",
    type: "number",
    required: true,
    options: [128, 256, 512, 1024, 2048],
    format: (v) => formatGb(v),
    filter: true,
  },
  {
    key: "storageType",
    label: "Storage type",
    type: "select",
    required: true,
    options: ["SSD", "NVMe SSD", "HDD", "SSD + HDD", "eMMC"],
  },
  {
    key: "displaySize",
    label: "Display size",
    type: "text",
    freeText: true,
    options: ['11.6"', '12.5"', '13.3"', '14"', '15.6"', '16"', '17.3"'],
    placeholder: 'e.g. 14"',
    help: "Optionally add resolution, e.g. 14\" Full HD",
  },
  {
    key: "graphics",
    label: "Graphics",
    type: "text",
    freeText: true,
    options: ["Integrated Intel UHD", "Integrated Intel Iris Xe", "Integrated AMD Radeon", "NVIDIA GeForce MX450", "NVIDIA GeForce GTX 1650", "NVIDIA GeForce RTX 3050"],
    placeholder: "e.g. Integrated Intel Iris Xe",
  },
  {
    key: "os",
    label: "Operating system",
    type: "text",
    freeText: true,
    options: ["Windows 11 Pro", "Windows 11 Home", "Windows 10 Pro", "macOS", "Ubuntu Linux", "No OS"],
    placeholder: "e.g. Windows 11 Pro",
  },
];

export const categories: Category[] = [
  {
    id: "refurbished-laptops",
    name: "Refurbished Laptops",
    singular: "Refurbished Laptop",
    badge: "Refurbished",
    badgeStyle: "refurbished",
    enabled: true,
    intro:
      "Our current stock of refurbished laptops. Open any listing for full specifications, then message us on WhatsApp for price, availability and warranty details.",
    fields: laptopFields,
    whatsappFields: [
      { label: "Brand", value: (p) => p.brand },
      { label: "Model", value: (p) => p.model },
      { label: "Processor", value: (p) => laptopProcessorWithGen(p.specs) },
      { label: "RAM", value: (p) => (p.specs.ramGb ? formatGb(p.specs.ramGb as number) : "") },
      { label: "Storage", value: (p) => laptopStorage(p.specs) },
    ],
  },
  // Future categories — set enabled: true and adjust fields when ready, e.g.:
  // { id: "new-laptops", name: "New Laptops", singular: "New Laptop", badge: "Brand New", badgeStyle: "new", enabled: false, ... }
  // { id: "monitors", name: "Monitors", ... fields: [screen size, resolution, panel type, ports] }
];

export const enabledCategories = categories.filter((c) => c.enabled);

export function getCategory(id: string | undefined): Category {
  return categories.find((c) => c.id === id) ?? categories[0];
}

export const CONDITIONS = ["Like New", "Excellent", "Very Good", "Good", "Fair"] as const;

export const BRAND_SUGGESTIONS = ["Dell", "HP", "Lenovo", "Apple", "Asus", "Acer", "Microsoft", "Samsung", "MSI", "Toshiba", "Fujitsu"];
