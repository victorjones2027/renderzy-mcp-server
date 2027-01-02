#!/usr/bin/env node
/**
 * Zero-dependency Node.js 18+ MCP server (stdio JSON-RPC 2.0) for Renderzy.
 * Docs: https://renderzy.com/docs/
 */

import readline from "node:readline";

const SERVER_NAME = "renderzy-mcp-server";
const SERVER_VERSION = "1.1.0";
const DEFAULT_BASE_URL = "https://renderzy.com";
const SUPPORTED_PROTOCOL_VERSION = "2024-11-05";

const MISSING_KEY_GUIDE =
  "RENDERZY_API_KEY is not set. Create a Bearer API key in 10 seconds at https://renderzy.com/account/#api-keys and pass it in your MCP env. " +
  "One-time non-expiring credits start at $3.99 Trial = 35 credits (7 MiniMax H3 768P-lite clips, https://renderzy.com/pricing/#trial) -- no monthly subscription, 2 free signup credits for image models, 7-day full refund on unused packs, and 100% automatic refund on failed renders.";

const MODEL_META = [
  {
    slug: "minimax-h3",
    name: "MiniMax H3 Video",
    modality: "video",
    nativeAudio: false,
    supportsFirstFrameI2V: true,
    supportsLastFrame: true,
    maxReferenceImages: 5,
    supportsNegativePrompt: false,
    maxPromptLength: 7000,
    allowFreeBonusCredits: false,
    resolutions: ["480P-lite (3 cr / 5s)", "768P-lite (5 cr / 5s)", "768P (9 cr / 5s)", "2K (15 cr / 5s)"],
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
    supportsLastFrame: true,
    maxReferenceImages: 5,
    supportsNegativePrompt: true,
    maxPromptLength: 10000,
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
    supportsLastFrame: true,
    maxReferenceImages: 5,
    supportsNegativePrompt: true,
    maxPromptLength: 10000,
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
    supportsImageEdit: true,
    maxReferenceImages: 5,
    variantMaxReferenceImages: { "21-": 5, "30std-": 3, "30pro-": 3 },
    supportsNegativePrompt: true,
    maxPromptLength: 4500,
    allowFreeBonusCredits: true,
    resolutions: ["21-1280*720 (1 cr)", "30std-1920*1080 (1 cr)", "30pro-2048*1152 (2 cr)", "30pro-2048*2048 (2 cr)"],
    url: "https://renderzy.com/qwen-image-2-1/"
  },
  {
    slug: "qwen-image-3-5",
    name: "Qwen Image 3.5",
    modality: "image",
    nativeAudio: false,
    supportsFirstFrameI2V: false,
    supportsImageEdit: true,
    maxReferenceImages: 10,
    supportsNegativePrompt: true,
    supportsNativeTransparentRgba: true,
    supportsConsistentEdit: true,
    maxPromptLength: 4500,
    allowFreeBonusCredits: true,
    resolutions: ["1024*1024 (1 cr)", "1280*720 (1 cr)", "720*1280 (1 cr)", "2048*2048 (2 cr)"],
    url: "https://renderzy.com/qwen-image-3-5/"
  },
  {
    slug: "seedream-5-5",
    name: "Seedream 5.5",
    modality: "image",
    nativeAudio: false,
    supportsFirstFrameI2V: false,
    supportsImageEdit: true,
    maxReferenceImages: 5,
    supportsNegativePrompt: false,
    maxPromptLength: 3000,
    allowFreeBonusCredits: true,
    resolutions: ["1024x1024 (1 cr)", "1280x720 (1 cr)", "720x1280 (1 cr)", "2048x2048 (1 cr)"],
    url: "https://renderzy.com/seedream-5-5/"
  },
  {
    slug: "minimax-h3-image",
    name: "MiniMax H3 Image",
    modality: "image",
    nativeAudio: false,
    supportsFirstFrameI2V: false,
    supportsImageEdit: true,
    maxReferenceImages: 5,
    supportsNegativePrompt: false,
    maxPromptLength: 10000,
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
      "List all 7 supported Renderzy AI video and image models with slugs, resolutions, native audio support, I2V flags, and page URLs.",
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
    name: "renderzy_get_balance",
    description:
      "Check authenticated Renderzy wallet balance (free image bonus vs. paid credits) and available models. Requires RENDERZY_API_KEY env var.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false
    }
  },
  {
    name: "renderzy_generate",
    description:
      "Submit an AI image (sync) or video (async 202 queued) generation job to Renderzy. Supports optional idempotencyKey (24h dedupe). Requires RENDERZY_API_KEY env var. Failed jobs auto-refund 100%.",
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
            "qwen-image-3-5",
            "seedream-5-5",
            "minimax-h3-image"
          ],
          description: "Target model slug."
        },
        prompt: {
          type: "string",
          minLength: 3,
          maxLength: 10000,
          description:
            "Generation prompt (3 chars up to per-model limit: seedream-5-5 3,000; qwen-image-2-1/3-5 4,500; minimax-h3 7,000; happywan/wan-3-0/minimax-h3-image 10,000)."
        },
        params: {
          type: "object",
          description:
            "Optional model-specific parameters (resolution incl. 480P-lite, duration, ratio, audio, size, forceRgba, consistentEdit, background, firstFrameUrl, lastFrameUrl, referenceImageUrls, negativePrompt <= 500 chars).",
          additionalProperties: true
        },
        idempotencyKey: {
          type: "string",
          maxLength: 128,
          description:
            "Optional 24-hour Idempotency-Key header so retries on timeouts/5xx replay the original job without double-debiting credits."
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
  },
  {
    name: "renderzy_list_jobs",
    description:
      "List recent jobs owned by the API key for crash/timeout recovery and reconciliation. Requires RENDERZY_API_KEY env var.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 50,
          description: "Max number of recent jobs to return (1-50, default 24)."
        },
        status: {
          type: "string",
          enum: ["queued", "running", "succeeded", "failed"],
          description: "Optional status filter."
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
      apiKeysUrl: "https://renderzy.com/account/#api-keys",
      trialUrl: "https://renderzy.com/pricing/#trial",
      trialSummary:
        "$3.99 one-time = 35 non-expiring credits (7 MiniMax H3 768P-lite clips), no subscription, 2 free signup image credits, 7-day unused refund, 100% auto-refund on failed renders.",
      models
    });
  }

  if (name === "renderzy_get_balance") {
    const apiKey = getApiKey();
    if (!apiKey) {
      return errResult(MISSING_KEY_GUIDE);
    }
    const res = await fetchWithTimeout(`${baseUrl}/api/v1/me`, {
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
      return errResult(`Renderzy balance error (HTTP ${res.status}): ${JSON.stringify(parsed)}`);
    }
    return okResult(parsed);
  }

  if (name === "renderzy_generate") {
    const apiKey = getApiKey();
    if (!apiKey) {
      return errResult(MISSING_KEY_GUIDE);
    }
    if (!args.modelSlug || typeof args.prompt !== "string" || args.prompt.trim().length < 3) {
      return errResult("Both modelSlug and prompt (>= 3 chars, up to model maxPromptLength) are required.");
    }
    const payload = {
      modelSlug: args.modelSlug,
      prompt: args.prompt.trim(),
      params: args.params && typeof args.params === "object" ? args.params : {}
    };
    const headers = {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json"
    };
    if (typeof args.idempotencyKey === "string" && args.idempotencyKey.trim()) {
      headers["Idempotency-Key"] = args.idempotencyKey.trim();
    }
    const res = await fetchWithTimeout(`${baseUrl}/api/v1/generate`, {
      method: "POST",
      headers,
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
      const topUpHint =
        res.status === 402
          ? " Top up non-expiring credits starting at $3.99 Trial = 35 credits (7 MiniMax H3 clips) at https://renderzy.com/pricing/#trial -- no subscription, 7-day unused refund."
          : "";
      return errResult(`Renderzy generate error (HTTP ${res.status}): ${JSON.stringify(parsed)}${topUpHint}`);
    }
    return okResult(parsed);
  }

  if (name === "renderzy_get_job") {
    const apiKey = getApiKey();
    if (!apiKey) {
      return errResult(MISSING_KEY_GUIDE);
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

  if (name === "renderzy_list_jobs") {
    const apiKey = getApiKey();
    if (!apiKey) {
      return errResult(MISSING_KEY_GUIDE);
    }
    const qs = new URLSearchParams();
    if (args.limit !== undefined && args.limit !== null) qs.set("limit", String(args.limit));
    if (typeof args.status === "string" && args.status.trim()) qs.set("status", args.status.trim());
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    const res = await fetchWithTimeout(`${baseUrl}/api/v1/jobs${suffix}`, {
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
      return errResult(`Renderzy list jobs error (HTTP ${res.status}): ${JSON.stringify(parsed)}`);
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
