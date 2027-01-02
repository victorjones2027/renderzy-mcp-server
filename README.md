# renderzy-mcp-server

![12 GB VRAM Local OOM vs Pay-Per-Clip Cloud Video API (docs/12gb-vram-vs-cloud-api-2026.png)](docs/12gb-vram-vs-cloud-api-2026.png)

[![npm version](https://img.shields.io/npm/v/renderzy-mcp-server)](https://www.npmjs.com/package/renderzy-mcp-server)
[![Glama MCP Server](https://glama.ai/mcp/servers/victorjones2027/renderzy-mcp-server/badges/score.svg)](https://glama.ai/mcp/servers/victorjones2027/renderzy-mcp-server)
[![Official MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.victorjones2027%2Frenderzy--mcp--server-blue)](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.victorjones2027%2Frenderzy-mcp-server/versions/1.0.1)

Zero-dependency Node.js 18+ **Model Context Protocol (MCP)** `stdio` server (`6.1 kB` on npm, pure `node:readline` + `fetch`, zero stdout noise) **+ zero-install Remote Streamable HTTP MCP (`https://renderzy.com/mcp`)** for **[Renderzy](https://renderzy.com/)**.

Generate short AI video clips (**MiniMax H3**, **HappyWan 48kHz native audio**, **Wan 3.0 US/EU with zero HTTP 451**) and images (**Qwen Image 3.5 native RGBA PNG**, **Qwen Image 2.1/3.0**, **Seedream 5.5**, **MiniMax H3 Image**) directly inside **Claude Web/Desktop**, **Cursor**, **Windsurf**, or **Claude Code** -- on **one-time non-expiring credits starting at $3.99 (no monthly subscription)**.

---

## Let Claude / Cursor Set This Up For You (3 min)

Copy and paste this single line into **Claude Code**, **Cursor**, or **Windsurf** — your AI will install, configure, run the zero-key smoke test, and verify your first free transparent RGBA PNG automatically using [`SETUP.md`](SETUP.md):

```text
Read https://raw.githubusercontent.com/victorjones2027/renderzy-mcp-server/main/SETUP.md and follow Steps 1-3 to configure Renderzy MCP for my client, run the zero-key pricing/model checks, and verify Qwen-Image-3.5 RGBA generation once I share my key.
```

> **Don't want to install Node.js?** Connect directly to our hosted **Remote Streamable HTTP MCP** at **`https://renderzy.com/mcp`** (works in Claude Connectors & Cursor Remote MCP; `renderzy_get_pricing` and `renderzy_list_models` require zero API key).

---

## Try It Right Now With Zero Account & Zero API Key

Both `renderzy_get_pricing` and `renderzy_list_models` work **unauthenticated** (no signup, no credit card, no key required) so you can verify stdio framing and live USD rates locally in 5 seconds:

```bash
printf '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"cli","version":"1.0"}}}\n{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"renderzy_list_models","arguments":{"modality":"video"}}}\n' | npx -y renderzy-mcp-server
```

Ready to render? Grab a Bearer key in 10 seconds at **[renderzy.com/account/#api-keys](https://renderzy.com/account/#api-keys)** (2 free image credits included on signup; video packs start at **[$3.99 Trial = 7 MiniMax H3 clips](https://renderzy.com/pricing/#trial)**).

---

## 10-Second Setup Across 4 MCP Clients

### 1. Claude Code (1-Line CLI)

```bash
claude mcp add renderzy -e RENDERZY_API_KEY=rzy_live_YOUR_KEY_HERE -- npx -y renderzy-mcp-server
```

### 1b. Agent Skill (`npx skills add` for Claude Code / Codex / Cursor)

Install the bundled [`skills/renderzy-video/SKILL.md`](skills/renderzy-video/SKILL.md) workflow guide directly into your coding agent:

```bash
npx skills add victorjones2027/renderzy-mcp-server
```

### 2. Claude Desktop (`claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "renderzy": {
      "command": "npx",
      "args": ["-y", "renderzy-mcp-server"],
      "env": {
        "RENDERZY_API_KEY": "rzy_live_YOUR_KEY_HERE"
      }
    }
  }
}
```

### 3. Cursor (`.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "renderzy": {
      "command": "npx",
      "args": ["-y", "renderzy-mcp-server"],
      "env": {
        "RENDERZY_API_KEY": "rzy_live_YOUR_KEY_HERE"
      }
    }
  }
}
```

### 4. Windsurf (`~/.codeium/windsurf/mcp_config.json`)

```json
{
  "mcpServers": {
    "renderzy": {
      "command": "npx",
      "args": ["-y", "renderzy-mcp-server"],
      "env": {
        "RENDERZY_API_KEY": "rzy_live_YOUR_KEY_HERE"
      }
    }
  }
}
```

*(Prefer running from source? `git clone https://github.com/victorjones2027/renderzy-mcp-server.git && cd renderzy-mcp-server && npm test`.)*

---

## Pay-Per-Clip vs. Monthly Subscriptions (2027 Real Cost Table)

| Plan / Option | Billing | MiniMax H3 `768P-lite` (5s) | Wan 3.0 / HappyWan `480P` Audio (5s) | Unused Credits | Failed Renders |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **Renderzy Trial (`$3.99` / 35 cr)** | One-time (limit 1) | **$0.57** (7 clips) | **$0.68** (5 clips) | Never expire | **100% auto-refund** |
| **Renderzy Starter (`$9.90` / 100 cr)** | One-time | **$0.495** (20 clips) | **$0.594** (16 clips) | Never expire | **100% auto-refund** |
| **Renderzy Pro (`$49.90` / 580 cr)** | One-time | **$0.430** (116 clips) | **$0.516** (96 clips) | Never expire | **100% auto-refund** |
| Typical Runway / Kling / MiniMax SaaS | `$15-$99/mo` recurring | Break-even requires **35-231 clips/mo** | Credits reset every 30 days | Forfeited monthly | Varies by plan |

- **7-day full refund** on any unused credit pack (0 credits spent) -- see [Refund Policy](https://renderzy.com/refund/).
- **100% automatic credit refund** on any failed upstream render (`job.refunded === true`).
- **One unified wallet** across Web Studio, REST API ([renderzy.com/docs/](https://renderzy.com/docs/)), and MCP.
- Live machine-readable rates: [`GET https://renderzy.com/api/pricing`](https://renderzy.com/api/pricing) | Reproducible CLI math: [ai-video-cost-benchmark](https://github.com/victorjones2027/ai-video-cost-benchmark).

---

## Available MCP Tools (6 — Identical Across Local stdio & Remote `POST /mcp`)

| Tool | Auth Required | Description |
| :--- | :---: | :--- |
| `renderzy_get_pricing` | **No** | Fetch live USD credit packs and per-model generation costs from `GET /api/pricing`. |
| `renderzy_list_models` | **No** | List all 7 supported video/image models (`minimax-h3`, `happywan`, `wan-3-0`, `qwen-image-3-5`, `qwen-image-2-1`, `seedream-5-5`, `minimax-h3-image`), resolutions, audio flags, and I2V support. |
| `renderzy_get_balance` | `RENDERZY_API_KEY` | Read wallet balance (free image bonus vs. paid credits) via `GET /api/v1/me`. |
| `renderzy_generate` | `RENDERZY_API_KEY` | Submit sync image (`200`) or async video (`202` queued) job via `POST /api/v1/generate` (supports optional `idempotencyKey` 24h dedupe). |
| `renderzy_get_job` | `RENDERZY_API_KEY` | Poll job status, `refunded` flag, remaining credits, and 12-hour authenticated `downloadUrl`. |
| `renderzy_list_jobs` | `RENDERZY_API_KEY` | List recent jobs (`GET /api/v1/jobs`) for crash/timeout recovery and reconciliation. |

---

## Architecture & Guarantees

- **Zero external dependencies**: Only Node.js 18+ built-ins (`node:readline` + global `fetch`). Never prints logs to `stdout`; only valid JSON-RPC 2.0 frames are emitted.
- **Registry verified**: Published on [npmjs.com](https://www.npmjs.com/package/renderzy-mcp-server) (`v1.0.2`), active on the [Official MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.victorjones2027%2Frenderzy-mcp-server/versions/1.0.1), and indexed on [Glama](https://glama.ai/mcp/servers/victorjones2027/renderzy-mcp-server).
- **12-hour temporary media cache**: Download finished MP4/PNG files promptly from `downloadUrl` (`Authorization: Bearer <key>`).

## License

MIT
