import { useMemo } from "react";

export type SampleItem = {
  value: string;
  label: string;
};

export function useSamples() {
  const samples = useMemo<SampleItem[]>(
    () => [
      { value: "custom", label: "Custom" },
      { value: "targaryen", label: "House Targaryen" },
      { value: "stark", label: "House Stark" },
      { value: "lannister", label: "House Lannister" },
      { value: "addams", label: "Addams Family" },
      { value: "skywalker", label: " Skywalker" },
      { value: "carleone", label: "Corleone" },
      { value: "dutton", label: "Dutton" },
      { value: "simpsons", label: "Simpsons" },
      { value: "duck", label: "Duck Family" },
      { value: "tudors", label: "Tudors" },
      { value: "romanov", label: "Romanovs" },
      { value: "ottoman", label: "Ottoman Dynasty" },
    ],
    [],
  );

  const getSampleLabel = (value: string): string => {
    return (
      samples.find((s) => s.value === value)?.label || "Load a sample..."
    );
  };

  return {
    samples,
    getSampleLabel,
  };
}
