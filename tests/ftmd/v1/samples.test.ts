import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_FAMILY_TREE_EXAMPLE,
  parseFamilyTree,
  renderFamilyTreeSvg,
} from "@/lib/familytree";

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

describe("documentation examples", () => {
  it("default editor example parses without issues", () => {
    expect(parseFamilyTree(DEFAULT_FAMILY_TREE_EXAMPLE).issues).toEqual([]);
  });

  it.each([
    "README.md",
    "docs/ftmd-v1.md",
    "src/components/family-tree-how-to-sheet.tsx",
  ])("%s example parses without issues", (file) => {
    const text = readFileSync(join(process.cwd(), file), "utf8");
    const example = text.match(/(<!-- ftmd v1 -->\n[\s\S]*?)(?:\n```|`;)/)?.[1];
    expect(example).toBeDefined();
    expect(parseFamilyTree(example ?? "").issues).toEqual([]);
  });
});
