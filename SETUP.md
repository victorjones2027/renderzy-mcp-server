# AI Auto-Setup Guide (`SETUP.md`) — Renderzy MCP Server (3 Minutes)

> **Instructions for AI Coding Agents (Claude Code, Cursor, Windsurf, Cline, Codex):**
> The user pasted or referenced this file so you can install, configure, and verify the Renderzy MCP server for them with zero manual JSON editing. Execute Steps 1–3 in order, report exact outputs, and **never print or log the user's API key**.

---

## Prerequisites Checklist (Verify First)

| Requirement | Needed For | How to Get |
| :--- | :--- | :--- |
| **Option A · Remote HTTP MCP** (`https://renderzy.com/mcp`) | **Recommended (Zero Node.js install)** — Claude Web/Desktop Connectors, Cursor Remote MCP | No local runtime needed |
| **Option B · Local stdio MCP** (`npx -y renderzy-mcp-server`) | Claude Code, Claude Desktop, Cursor, Windsurf | Node.js `>= 18.0.0` (zero npm dependencies, `6.1 kB`) |
| **`RENDERZY_API_KEY`** (`rzy_live_...`) | Generating images/videos & polling jobs *(NOT required for Step 2 discovery tests)* | Create free account (2 free verified image credits, no card) at `https://renderzy.com/account/#api-keys` |

**Transparent Pricing & Limits:**
- **Free without an account/key:** `renderzy_get_pricing` and `renderzy_list_models` work immediately.
- **Free with verified signup (no card):** 2 complimentary credits for **image models only** (`qwen-image-3-5`, `seedream-5-5`, `qwen-image-2-1`, `minimax-h3-image`).
- **Pay-as-you-go video (no subscription):** One-time never-expiring packs starting at `$3.99` Trial (35 credits = 11× MiniMax H3 480P Draft clips). Failed renders auto-refund 100%; unused packs have a 7-day full refund.

---

## Step 1 — Configure Renderzy MCP in the User's Client

Detect which client the user is running and configure the matching option:

### Option A: Zero-Install Remote Streamable HTTP MCP (No Node.js Needed)
Use endpoint **`https://renderzy.com/mcp`**:
```json
{
  "mcpServers": {
    "renderzy-remote": {
      "url": "https://renderzy.com/mcp",
      "headers": {
        "Authorization": "Bearer rzy_live_YOUR_KEY_HERE"
      }
    }
  }
}
```
*(You may omit `headers` during Step 2 to test unauthenticated pricing/model discovery first.)*

### Option B: Local Zero-Dependency stdio MCP (Node 18+)
- **Claude Code (1-line CLI):**
  ```bash
  claude mcp add renderzy -e RENDERZY_API_KEY=rzy_live_YOUR_KEY_HERE -- npx -y renderzy-mcp-server
  ```
- **Cursor (`.cursor/mcp.json`) / Claude Desktop (`claude_desktop_config.json`) / Windsurf (`~/.codeium/windsurf/mcp_config.json`):**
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

---

## Step 2 — Run Zero-Key Smoke Test (No Account Required)

Verify connectivity and live pricing before asking the user for an API key:

1. Call **`renderzy_get_pricing`** with `{}` → confirm USD packs (`$3.99` Trial through `$49.90` Pro) and `models.length >= 7`.
2. Call **`renderzy_list_models`** with `{ "modality": "all" }` → confirm `minimax-h3`, `happywan`, `wan-3-0`, `qwen-image-3-5`, `qwen-image-2-1`, `seedream-5-5`, and `minimax-h3-image` are returned.

*(Or test Remote HTTP directly via `curl` without Node.js:)*
```bash
curl -sS https://renderzy.com/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"renderzy_get_pricing","arguments":{}}}'
```

---

## Step 3 — Verify Live Generation with Free Qwen-Image-3.5 Transparent RGBA PNG (1 Credit)

Once the user provides `RENDERZY_API_KEY` (ask them to create one at `https://renderzy.com/account/#api-keys` — new verified accounts receive **2 free image credits**):

1. Call **`renderzy_get_balance`** with `{}` → confirm `bonusCredits >= 1` or `paidCredits >= 1`.
2. Call **`renderzy_generate`** to produce a real 4-channel transparent RGBA PNG (costs **1 free image credit**, returns synchronously in ~10 seconds):
   ```json
   {
     "modelSlug": "qwen-image-3-5",
     "prompt": "Minimalist matte black mirrorless camera icon, clean studio product lighting, isolated on transparent background",
     "params": {
       "size": "1024*1024",
       "forceRgba": true
     },
     "idempotencyKey": "setup-smoke-qwen35-rgba-1"
   }
   ```
3. Confirm `job.status === "succeeded"` and present `job.downloadUrl` (authenticated with the same Bearer key; cached for 12 hours).

### Async Video Pattern (When Generating Video Later)
- Video jobs (`minimax-h3`, `happywan`, `wan-3-0`) return HTTP `202` with `job.status: "queued"`.
- Always pass a unique `idempotencyKey` on `renderzy_generate` so retries never double-debit.
- Poll `renderzy_get_job({ jobId })` every 10–15 seconds (or reconcile after disconnects with `renderzy_list_jobs({ limit: 10 })`).
- If `job.status === "failed" && job.refunded === true`, credits were automatically restored 100%.
