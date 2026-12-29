#!/usr/bin/env node
/**
 * Zero-dependency Node.js 18+ MCP server (stdio JSON-RPC 2.0) for Renderzy.
 * Docs: https://renderzy.com/docs/
 */

import readline from "node:readline";

const SERVER_NAME = "renderzy-mcp-server";
const SERVER_VERSION = "1.0.0";
const DEFAULT_BASE_URL = "https://renderzy.com";
const SUPPORTED_PROTOCOL_VERSION = "2024-11-05";

const MODEL_META = [
  {
    slug: "minimax-h3",
    name: "MiniMax H3 Video",
    modality: "video",
    nativeAudio: false,
    supportsFirstFrameI2V: true,
    allowFreeBonusCredits: false,
    resolutions: ["768P-lite (5 cr / 5s)", "768P (9 cr / 5s)", "2K (15 cr / 5s)"],
    durationsSec: [5, 8],
    url: "https://renderzy.com/minimax-h3/"
  },
  {
    slug: "happywan",
    name: "HappyWan Video",
    modality: "video",
    nativeAudio: true,
    nativeAudioRate: "48kHz",
    supportsFirstFrameI2V: true,
    allowFreeBonusCredits: false,
    resolutions: ["480P (6 cr / 5s)", "720P (11 cr / 5s)", "1080P (22 cr / 5s)"],
    durationsSec: [5, 10, 15],
    url: "https://renderzy.com/happywan/"
  },
  {
    slug: "wan-3-0",
    name: "Wan 3.0 Video",
    modality: "video",
    nativeAudio: true,
    supportsFirstFrameI2V: true,
    allowFreeBonusCredits: false,
    resolutions: ["480P (6 cr / 5s)", "720P (11 cr / 5s)", "1080P (22 cr / 5s)"],
    durationsSec: [5, 10],
    url: "https://renderzy.com/wan-3-0/"
  },
  {
    slug: "qwen-image-2-1",
    name: "Qwen Image 2.1 & 3.0",
    modality: "image",
    nativeAudio: false,
    supportsFirstFrameI2V: false,
    allowFreeBonusCredits: true,
    resolutions: ["21-1280*720 (1 cr)", "30std-1920*1080 (1 cr)", "30pro-2048*1152 (2 cr)", "30pro-2048*2048 (2 cr)"],
    url: "https://renderzy.com/qwen-image-2-1/"
  },
  {
    slug: "seedream-5-5",
    name: "Seedream 5.5",
    modality: "image",
    nativeAudio: false,
    supportsFirstFrameI2V: false,
    allowFreeBonusCredits: true,
    resolutions: ["1024x1024 (1 cr)", "1280x720 (1 cr)", "720x1280 (1 cr)", "2048x2048 (1 cr)"],
    supportsTransparentPng: true,
    url: "https://renderzy.com/seedream-5-5/"
  },
  {
    slug: "minimax-h3-image",
    name: "MiniMax H3 Image",
    modality: "image",
    nativeAudio: false,
    supportsFirstFrameI2V: false,
    allowFreeBonusCredits: true,
    resolutions: ["1K (1 cr)", "2K (1 cr)"],
    url: "https://renderzy.com/minimax-h3-image/"
  }
];

const TOOLS = [
  {
    name: "renderzy_get_pricing",
    description:
      "Fetch live credit pack prices and per-model generation costs from Renderzy (no API key required).",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false
    }
  },
  {
    name: "renderzy_list_models",
    description:
      "List all 6 supported Renderzy AI video and image models with slugs, resolutions, native audio support, I2V flags, and page URLs.",
    inputSchema: {
      type: "object",
      properties: {
        modality: {
          type: "string",
          enum: ["all", "video", "image"],
          description: "Optional filter by modality (default: all)."
        }
      },
      additionalProperties: false
    }
  },
  {
    name: "renderzy_generate",
    description:
      "Submit an AI image (sync) or video (async 202 queued) generation job to Renderzy. Requires RENDERZY_API_KEY env var. Failed jobs auto-refund 100%.",
    inputSchema: {
      type: "object",
      required: ["modelSlug", "prompt"],
      properties: {
        modelSlug: {
          type: "string",
          enum: [
            "minimax-h3",
            "happywan",
            "wan-3-0",
            "qwen-image-2-1",
            "seedream-5-5",
            "minimax-h3-image"
          ],
          description: "Target model slug."
        },
        prompt: {
          type: "string",
          minLength: 3,
          maxLength: 2000,
          description: "Generation prompt (3-2000 characters)."
        },
        params: {
          type: "object",
          description:
            "Optional model-specific parameters (e.g. resolution, duration, ratio, audio, size, background, firstFrameUrl).",
          additionalProperties: true
        }
      },
      additionalProperties: false
    }
  },
  {
    name: "renderzy_get_job",
    description:
      "Check status, refund flag, remaining credits, and 12-hour downloadUrl for a Renderzy generation job. Requires RENDERZY_API_KEY env var.",
    inputSchema: {
      type: "object",
      required: ["jobId"],
      properties: {
        jobId: {
          type: "string",
          description: "Renderzy job ID (e.g. job_xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx)."
        }
      },
      additionalProperties: false
    }
  }
];

function getBaseUrl() {
  const raw = (process.env.RENDERZY_BASE_URL || DEFAULT_BASE_URL).trim();
  return raw.replace(/\/+$/, "");
}

function getApiKey() {
  return (process.env.RENDERZY_API_KEY || "").trim();
}

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

function okResult(payload) {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(payload, null, 2)
      }
    ]
  };
}

function errResult(message) {
  return {
    isError: true,
    content: [
      {
        type: "text",
        text: message
      }
    ]
  };
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 60000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function handleToolCall(name, args = {}) {
  const baseUrl = getBaseUrl();

  if (name === "renderzy_get_pricing") {
    const res = await fetchWithTimeout(`${baseUrl}/api/pricing`, {
      method: "GET",
      headers: { Accept: "application/json" }
    }, 30000);
    const body = await res.text();
    if (!res.ok) {
      return errResult(`Failed to fetch pricing (HTTP ${res.status}): ${body}`);
    }
    return okResult(JSON.parse(body));
  }

  if (name === "renderzy_list_models") {
    const modality = args.modality || "all";
    const models =
      modality === "all"
        ? MODEL_META
        : MODEL_META.filter((m) => m.modality === modality);
    return okResult({
      count: models.length,
      docsUrl: "https://renderzy.com/docs/",
      pricingUrl: "https://renderzy.com/pricing/",
      models
    });
  }

  if (name === "renderzy_generate") {
    const apiKey = getApiKey();
    if (!apiKey) {
      return errResult(
        "RENDERZY_API_KEY is not set. Create a key at https://renderzy.com/account/#api-keys and pass it via env."
      );
    }
    if (!args.modelSlug || typeof args.prompt !== "string" || args.prompt.trim().length < 3) {
      return errResult("Both modelSlug and prompt (3-2000 chars) are required.");
    }
    const payload = {
      modelSlug: args.modelSlug,
      prompt: args.prompt.trim(),
      params: args.params && typeof args.params === "object" ? args.params : {}
    };
    const res = await fetchWithTimeout(`${baseUrl}/api/v1/generate`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(payload)
    }, 90000);
    const text = await res.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { raw: text };
    }
    if (!res.ok) {
      return errResult(`Renderzy generate error (HTTP ${res.status}): ${JSON.stringify(parsed)}`);
    }
    return okResult(parsed);
  }

  if (name === "renderzy_get_job") {
    const apiKey = getApiKey();
    if (!apiKey) {
      return errResult(
        "RENDERZY_API_KEY is not set. Create a key at https://renderzy.com/account/#api-keys and pass it via env."
      );
    }
    const jobId = typeof args.jobId === "string" ? args.jobId.trim() : "";
    if (!jobId) {
      return errResult("jobId is required.");
    }
    const res = await fetchWithTimeout(`${baseUrl}/api/v1/jobs/${encodeURIComponent(jobId)}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json"
      }
    }, 30000);
    const text = await res.text();
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { raw: text };
    }
    if (!res.ok) {
      return errResult(`Renderzy job lookup error (HTTP ${res.status}): ${JSON.stringify(parsed)}`);
    }
    return okResult(parsed);
  }

  return errResult(`Unknown tool: ${name}`);
}

async function handleMessage(msg) {
  if (!msg || msg.jsonrpc !== "2.0") return;
  const { id, method, params } = msg;

  // Notifications carry no id and expect no response
  if (id === undefined || id === null) {
    return;
  }

  try {
    if (method === "initialize") {
      const clientVersion = params?.protocolVersion;
      const protocolVersion =
        typeof clientVersion === "string" && clientVersion.length > 0
          ? clientVersion
          : SUPPORTED_PROTOCOL_VERSION;
      send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion,
          capabilities: {
            tools: {}
          },
          serverInfo: {
            name: SERVER_NAME,
            version: SERVER_VERSION
          }
        }
      });
      return;
    }

    if (method === "ping") {
      send({ jsonrpc: "2.0", id, result: {} });
      return;
    }

    if (method === "tools/list") {
      send({
        jsonrpc: "2.0",
        id,
        result: { tools: TOOLS }
      });
      return;
    }

    if (method === "tools/call") {
      const result = await handleToolCall(params?.name, params?.arguments);
      send({ jsonrpc: "2.0", id, result });
      return;
    }

    send({
      jsonrpc: "2.0",
      id,
      error: {
        code: -32601,
        message: `Method not found: ${method}`
      }
    });
  } catch (err) {
    send({
      jsonrpc: "2.0",
      id,
      error: {
        code: -32603,
        message: err instanceof Error ? err.message : "Internal server error"
      }
    });
  }
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity
});

rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    send({
      jsonrpc: "2.0",
      id: null,
      error: { code: -32700, message: "Parse error" }
    });
    return;
  }
  void handleMessage(parsed);
});
