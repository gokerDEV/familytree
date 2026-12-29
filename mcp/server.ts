#!/usr/bin/env bun
/**
 * Zero-dependency MCP Server for FamilyTree (FTMD v1 -> Printable SVG).
 * Supports both stdio transport (run directly) and reusable JSON-RPC handling
 * via `handleMcpRequest` (for Streamable HTTP routes in next.goker.art).
 */

import {
  type FamilyTreeConnectorShape,
  FTMD_MCP_SPEC,
  mergeFamilyTreeVisualConfig,
  parseAndRenderFamilyTreeSvg,
  parseFamilyTree,
  withFtmdVersionDirective,
} from "../src/core";

export interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

export const MCP_SERVER_INFO = {
  name: "@goker/familytree-mcp",
  version: "1.0.0",
} as const;

export const MCP_TOOLS = [
  {
    name: "get_ftmd_spec",
    description:
      "Return the FTMD v1 Family Tree Markdown notation grammar and Tudor Dynasty example so you can author valid family trees.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "validate_family_tree",
    description:
      "Parse and validate FTMD v1 notation, returning person/union/relation counts and any line-level warnings or errors.",
    inputSchema: {
      type: "object",
      required: ["ftmd"],
      properties: {
        ftmd: {
          type: "string",
          description: "FTMD v1 family tree source text.",
        },
        indentSize: {
          type: "number",
          description: "Spaces per indentation level (default 2).",
        },
      },
    },
  },
  {
    name: "render_family_tree",
    description:
      "Parse FTMD v1 notation and render a deterministic, printable SVG family tree diagram.",
    inputSchema: {
      type: "object",
      required: ["ftmd"],
      properties: {
        ftmd: {
          type: "string",
          description: "FTMD v1 family tree source text.",
        },
        title: {
          type: "string",
          description: "Optional chart title override.",
        },
        connectorShape: {
          type: "string",
          enum: ["curved", "elbow"],
          description: "Connector path style (default curved).",
        },
      },
    },
  },
] as const;

export const MCP_RESOURCES = [
  {
    uri: "ftmd://spec",
    name: "FTMD v1 Notation Specification",
    description:
      "Concise grammar and examples for authoring FTMD family trees.",
    mimeType: "text/markdown",
  },
] as const;

export async function handleMcpRequest(
  req: JsonRpcRequest,
): Promise<JsonRpcResponse | null> {
  const id = req.id ?? null;

  if (req.method === "notifications/initialized") return null;

  if (req.method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        serverInfo: MCP_SERVER_INFO,
        capabilities: { tools: {}, resources: {} },
      },
    };
  }

  if (req.method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }

  if (req.method === "resources/list") {
    return { jsonrpc: "2.0", id, result: { resources: MCP_RESOURCES } };
  }

  if (req.method === "resources/read") {
    const uri = String(req.params?.uri ?? "");
    if (uri === "ftmd://spec") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          contents: [{ uri, mimeType: "text/markdown", text: FTMD_MCP_SPEC }],
        },
      };
    }
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32602, message: `Unknown resource URI: ${uri}` },
    };
  }

  if (req.method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } };
  }

  if (req.method === "tools/call") {
    const name = String(req.params?.name ?? "");
    const args = (req.params?.arguments ?? {}) as Record<string, unknown>;

    if (name === "get_ftmd_spec") {
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: FTMD_MCP_SPEC }] },
      };
    }

    if (name === "validate_family_tree") {
      const ftmd = String(args.ftmd ?? "");
      const indentSize =
        typeof args.indentSize === "number" ? args.indentSize : undefined;
      const parsed = parseFamilyTree(ftmd, { indentSize });
      const summary = {
        ok: parsed.ok,
        version: parsed.document.version,
        title: parsed.document.title ?? null,
        counts: {
          persons: parsed.document.persons.length,
          unions: parsed.document.unions.length,
          childRelations: parsed.document.childRelations.length,
          roots: parsed.document.roots.length,
        },
        issues: parsed.issues,
      };
      return {
        jsonrpc: "2.0",
        id,
        result: {
          isError: !parsed.ok,
          content: [{ type: "text", text: JSON.stringify(summary, null, 2) }],
        },
      };
    }

    if (name === "render_family_tree") {
      const ftmd = withFtmdVersionDirective(String(args.ftmd ?? ""));
      const title = typeof args.title === "string" ? args.title : undefined;
      const connectorShape =
        args.connectorShape === "elbow" || args.connectorShape === "curved"
          ? (args.connectorShape as FamilyTreeConnectorShape)
          : undefined;

      const { result: parsed, svg } = parseAndRenderFamilyTreeSvg(ftmd, {
        title,
        visualConfig: connectorShape
          ? mergeFamilyTreeVisualConfig({
              connectors: { shape: connectorShape },
            })
          : undefined,
      });

      const payload = {
        ok: parsed.ok,
        counts: {
          persons: parsed.document.persons.length,
          unions: parsed.document.unions.length,
          childRelations: parsed.document.childRelations.length,
        },
        issues: parsed.issues,
        ftmd,
        svg,
      };

      return {
        jsonrpc: "2.0",
        id,
        result: {
          isError: !parsed.ok,
          content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
        },
      };
    }

    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Unknown tool: ${name}` },
    };
  }

  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: ${req.method}` },
  };
}

/* Stdio transport when executed directly via `bun run mcp/server.ts` */
const isDirectEntry =
  typeof process !== "undefined" &&
  typeof process.argv[1] === "string" &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"));

if (isDirectEntry) {
  let buffer = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", async (chunk: string) => {
    buffer += chunk;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const req = JSON.parse(trimmed) as JsonRpcRequest;
        const res = await handleMcpRequest(req);
        if (res) process.stdout.write(`${JSON.stringify(res)}\n`);
      } catch (err) {
        const errRes: JsonRpcResponse = {
          jsonrpc: "2.0",
          id: null,
          error: {
            code: -32700,
            message: err instanceof Error ? err.message : "Parse error",
          },
        };
        process.stdout.write(`${JSON.stringify(errRes)}\n`);
      }
    }
  });
}
