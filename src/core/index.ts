export {
  DEFAULT_FAMILY_TREE_EXAMPLE,
  DEFAULT_FAMILY_TREE_THEME,
  DEFAULT_FAMILY_TREE_VISUAL_CONFIG,
  type FamilyTreeChildRelation,
  type FamilyTreeConnectorShape,
  type FamilyTreeDataMap,
  type FamilyTreeDocument,
  type FamilyTreeIssue,
  type FamilyTreeIssueSeverity,
  type FamilyTreeLineStyle,
  type FamilyTreeParseOptions,
  type FamilyTreeParseResult,
  type FamilyTreePerson,
  type FamilyTreePersonData,
  type FamilyTreePersonNode,
  type FamilyTreeRelationKind,
  type FamilyTreeRenderOptions,
  type FamilyTreeRootNode,
  type FamilyTreeTheme,
  type FamilyTreeUnion,
  type FamilyTreeUnionKind,
  type FamilyTreeUnionNode,
  type FamilyTreeVisualConfig,
  type FamilyTreeVisualRule,
  FTMD_VERSION,
  FTMD_VERSION_DIRECTIVE,
  type FtmdVersion,
  mergeFamilyTreeVisualConfig,
  parseAndRenderFamilyTreeSvg,
  parseFamilyTree,
  renderFamilyTreeSvg,
  withFtmdVersionDirective,
} from "../lib/familytree";

/** Compact FTMD v1 reference provided to AI assistants via MCP. */
export const FTMD_MCP_SPEC = `# FTMD v1 — Family Tree Markdown Notation

Header directive (optional, defaults to v1):
  <!-- ftmd v1 -->
  # Optional Tree Title

Indent with 2 spaces per level.

Line prefixes:
  - Name @id "Display Label" [tag] (birth-death) {note}   -> person (biological child when nested under a union/parent)
  - + Spouse Name @id (birth-death)                       -> current spouse / union
  - x+ Former Spouse @id (birth-death)                    -> former spouse / union
  - a: Adopted Child @id (birth-death)                    -> adopted child
  - s: Step Child @id (birth-death)                       -> step child

Rules:
- Give each person a stable snake_case @id.
- Nest spouses (+ or x+) directly under their partner.
- Nest children directly under the spouse/union line.
- Years use (YYYY-YYYY), (YYYY-), or (-YYYY).

Example:
\`\`\`markdown
<!-- ftmd v1 -->
# Tudor Dynasty

- Henry VII @henry7 "Henry VII" [v] (1457-1509)
  - + Elizabeth of York @elizabeth_york (1466-1503)
    - Henry VIII @henry8 "Henry VIII" [v] (1491-1547)
      - x+ Catherine of Aragon @catherine_aragon (1485-1536)
        - Mary I @mary1 (1516-1558)
      - x+ Anne Boleyn @anne_boleyn (1501-1536)
        - Elizabeth I @elizabeth1 "Elizabeth I" [v] (1533-1603)
\`\`\`
`;
