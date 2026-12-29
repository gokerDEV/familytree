/**
 * Embeddable surface for hosting FamilyTree inside next.goker.art (or any React 19 shell).
 */

export { FamilyTreeEditor } from "../components/family-tree-editor";
export * from "../core";

export type FamilyTreeExportFormat = "svg" | "ftmd" | "project-json" | "print";

export interface FamilyTreeStudioHostContract {
  /** Optional initial FTMD source (e.g. loaded from user's saved project or MCP handoff). */
  initialSource?: string;
  /** Host quota/auth gate invoked before high-value exports (SVG/Print). Return false to block. */
  onBeforeExport?: (
    format: FamilyTreeExportFormat,
  ) => Promise<boolean> | boolean;
  /** Telemetry/toast hook after export completes. */
  onExportComplete?: (format: FamilyTreeExportFormat) => void;
}

export const FAMILY_TREE_STUDIO_META = {
  id: "familytree",
  title: "Family Tree",
  route: "/familytree",
  mcpServer: "@goker/familytree-mcp",
  storage: "indexeddb",
  quotaActions: ["svg", "print"] as const,
} as const;
