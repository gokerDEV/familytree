import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseFamilyTree, renderFamilyTreeSvg } from "@/lib/familytree";

const samplesDir = join(process.cwd(), "public", "samples");
const samples = readdirSync(samplesDir).filter((f) => f.endsWith(".ftmd"));

describe("bundled samples", () => {
  it.each(samples)("%s parses without issues", (file) => {
    const result = parseFamilyTree(
      readFileSync(join(samplesDir, file), "utf8"),
    );
    expect(result.issues).toEqual([]);
  });

  it.each(samples)("%s parse output is stable (v1 lock)", async (file) => {
    const result = parseFamilyTree(
      readFileSync(join(samplesDir, file), "utf8"),
    );
    await expect(JSON.stringify(result.document, null, 2)).toMatchFileSnapshot(
      `./__golden__/${file.replace(/\.ftmd$/, "")}.json`,
    );
  });

  it.each(samples)("%s renders to SVG", async (file) => {
    const result = parseFamilyTree(
      readFileSync(join(samplesDir, file), "utf8"),
    );
    const svg = renderFamilyTreeSvg(result, { showLegend: true });
    expect(svg.startsWith("<svg")).toBe(true);
    // Layout regression snapshot — update with `bun run test -u` when the
    // layout is intentionally changed (layout is NOT part of the v1 lock).
    await expect(svg).toMatchFileSnapshot(
      `./__render__/${file.replace(/\.ftmd$/, "")}.svg`,
    );
  });
});
