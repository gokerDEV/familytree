import { describe, expect, test } from "vitest";
import { handleMcpRequest } from "../mcp/server";
import { DEFAULT_FAMILY_TREE_EXAMPLE } from "../src/core";

describe("@goker/familytree-mcp", () => {
  test("initializes and advertises tools and ftmd://spec resource", async () => {
    const init = await handleMcpRequest({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
    });
    expect(init?.result).toBeDefined();

    const tools = await handleMcpRequest({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/list",
    });
    const toolNames = (
      tools?.result as { tools: Array<{ name: string }> }
    ).tools.map((t) => t.name);
    expect(toolNames).toContain("get_ftmd_spec");
    expect(toolNames).toContain("validate_family_tree");
    expect(toolNames).toContain("render_family_tree");

    const spec = await handleMcpRequest({
      jsonrpc: "2.0",
      id: 3,
      method: "resources/read",
      params: { uri: "ftmd://spec" },
    });
    const text = (spec?.result as { contents: Array<{ text: string }> })
      .contents[0].text;
    expect(text).toContain("FTMD v1");
  });

  test("validates and renders Tudor Dynasty FTMD into printable SVG", async () => {
    const res = await handleMcpRequest({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: {
        name: "render_family_tree",
        arguments: { ftmd: DEFAULT_FAMILY_TREE_EXAMPLE, title: "Test Family" },
      },
    });
    const text = (res?.result as { content: Array<{ text: string }> })
      .content[0].text;
    const payload = JSON.parse(text);
    expect(payload.ok).toBe(true);
    expect(payload.counts.persons).toBeGreaterThan(2);
    expect(payload.svg).toContain("<svg");
    expect(payload.svg).toContain("</svg>");
  });
});
