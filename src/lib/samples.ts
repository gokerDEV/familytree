export type SampleItem = {
  value: string;
  label: string;
};

export const CUSTOM_SAMPLE_ID = "custom";

export const SAMPLES: readonly SampleItem[] = [
  { value: CUSTOM_SAMPLE_ID, label: "Custom" },
  { value: "targaryen", label: "House Targaryen" },
  { value: "stark", label: "House Stark" },
  { value: "lannister", label: "House Lannister" },
  { value: "addams", label: "Addams Family" },
  { value: "skywalker", label: "Skywalker" },
  { value: "carleone", label: "Corleone" },
  { value: "dutton", label: "Dutton" },
  { value: "simpsons", label: "Simpsons" },
  { value: "duck", label: "Duck Family" },
  { value: "tudors", label: "Tudors" },
  { value: "romanov", label: "Romanovs" },
  { value: "ottoman", label: "Ottoman Dynasty" },
];

export function isKnownSample(id: string): boolean {
  return SAMPLES.some((sample) => sample.value === id);
}

function normalizeBase(assetBasePath = ""): string {
  return assetBasePath.replace(/\/+$/, "");
}

export async function fetchSample(
  id: string,
  assetBasePath = "",
): Promise<string> {
  if (id === CUSTOM_SAMPLE_ID || !isKnownSample(id)) {
    throw new Error(`Unknown sample "${id}"`);
  }
  const res = await fetch(`${normalizeBase(assetBasePath)}/samples/${id}.ftmd`);
  if (!res.ok) throw new Error(`Failed to load sample "${id}" (${res.status})`);
  return res.text();
}

export const CARD_TEMPLATES: readonly SampleItem[] = [
  { value: "default", label: "Default Rectangle" },
  { value: "person-00", label: "Template 00" },
  { value: "person-01", label: "Template 01" },
];

export const CARD_TEMPLATE_IDS = CARD_TEMPLATES.map((t) => t.value);

export function getCardTemplateLabel(id: string): string {
  return CARD_TEMPLATES.find((t) => t.value === id)?.label ?? "Card Template";
}

export async function fetchCardTemplate(
  id: string,
  assetBasePath = "",
): Promise<string | null> {
  if (id === "default") return null;
  if (!CARD_TEMPLATE_IDS.includes(id)) {
    throw new Error(`Unknown card template "${id}"`);
  }
  const res = await fetch(
    `${normalizeBase(assetBasePath)}/templates/${id}.svg`,
  );
  if (!res.ok) {
    throw new Error(`Failed to load card template "${id}" (${res.status})`);
  }
  return res.text();
}
