import { SAMPLES } from "../lib/samples";

export type { SampleItem } from "../lib/samples";

export function useSamples() {
  const getSampleLabel = (value: string): string =>
    SAMPLES.find((s) => s.value === value)?.label || "Load a sample...";

  return {
    samples: SAMPLES,
    getSampleLabel,
  };
}
