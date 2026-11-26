export interface StatusMeta {
  value: string;
  bgVar: string;
  textVar: string;
}

export const STATUS_ORDER: StatusMeta[] = [
  { value: "Created", bgVar: "--color-chip-created-bg", textVar: "--color-chip-created-text" },
  { value: "Working", bgVar: "--color-chip-working-bg", textVar: "--color-chip-working-text" },
  { value: "Development Done", bgVar: "--color-chip-devdone-bg", textVar: "--color-chip-devdone-text" },
  { value: "PR Raised", bgVar: "--color-chip-prraised-bg", textVar: "--color-chip-prraised-text" },
  { value: "Merged", bgVar: "--color-chip-merged-bg", textVar: "--color-chip-merged-text" },
  { value: "Testing", bgVar: "--color-chip-testing-bg", textVar: "--color-chip-testing-text" },
  { value: "Prod PR Raised", bgVar: "--color-chip-prodpr-bg", textVar: "--color-chip-prodpr-text" },
  { value: "Released", bgVar: "--color-chip-released-bg", textVar: "--color-chip-released-text" },
];

export const ALL_STATUS_VALUES = STATUS_ORDER.map((s) => s.value);

export function statusMeta(status: string): StatusMeta {
  return STATUS_ORDER.find((s) => s.value === status) ?? STATUS_ORDER[0];
}

export function statusRank(status: string): number {
  const idx = STATUS_ORDER.findIndex((s) => s.value === status);
  return idx === -1 ? STATUS_ORDER.length : idx;
}
