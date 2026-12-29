---
name: renderzy-video
description: Generate short AI videos (MiniMax H3, HappyWan 48kHz native audio, Wan 3.0 US/EU with zero HTTP 451) and AI images (Qwen Image 2.1/3.0, Seedream 5.5, MiniMax H3 Image) via the zero-dependency Renderzy MCP server or REST API on one-time non-expiring credits starting at $3.99 (no monthly subscription). Use when the user asks to generate AI video clips, animate a first-frame image (I2V), create product/short-form B-roll, or compare pay-per-clip AI video pricing inside Claude Code, Codex, Cursor, or Windsurf.
---

# Renderzy AI Video & Image Skill

Use this skill to discover live pay-per-clip pricing and generate short AI video clips or images through **Renderzy** (`https://renderzy.com`) using `renderzy-mcp-server` (`npx -y renderzy-mcp-server`) or the Renderzy REST API v1.

## Quick Setup

### 1. Zero-Key Local Smoke Test (No Signup Required)
Verify MCP stdio framing and inspect live USD packs & model credit rates without an API key:
```bash
printf '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"cli","version":"1.0"}}}\n{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"renderzy_list_models","arguments":{"modality":"video"}}}\n' | npx -y renderzy-mcp-server
```

### 2. Connect MCP Server (Claude Code / Cursor / Windsurf / Claude Desktop)
```bash
claude mcp add renderzy -e RENDERZY_API_KEY=rzy_live_YOUR_KEY_HERE -- npx -y renderzy-mcp-server
```
- Create a Bearer API key at: `https://renderzy.com/account/#api-keys`
- Billing & guarantees:
  - **2 free image credits** on signup (no card required)
  - **One-time non-expiring packs** starting at **`$3.99` First-Order Trial** (`35` credits = **7** MiniMax H3 `768P-lite` 5s clips, or **5** HappyWan / Wan 3.0 native-audio clips + 5 keyframes) — zero monthly subscription (`https://renderzy.com/pricing/#trial`)
  - **100% automatic credit refund** on failed upstream renders (`refunded: true` in API JSON)
  - **7-day full refund** on unused packs (`0` credits spent)

## Tool Selection & Workflow Rules

1. **Discover models & live pricing first (unauthenticated)**:
   - Call `renderzy_get_pricing` to check live USD credit packs and per-credit rates.
   - Call `renderzy_list_models` (optional `modality: "video" | "image"`) to verify supported `modelSlug`, resolutions, durations, native audio support, and first-frame I2V flags.
2. **Choose the right model for the user's goal**:
   - **Fast / lowest-cost video B-roll (T2V or I2V)**: `minimax-h3` (`resolution: "768P-lite"`, `duration: 5`, `5 cr` / `~$0.43-$0.57`; also supports `"768P"` HD `9 cr` and `"2K"` Cinema `15 cr`).
   - **Video with native 48 kHz synchronized audio**: `happywan` (`480P` `6 cr`, `720P` `11 cr`, `1080P` `22 cr`; supports `5`, `10`, `15`s) or `wan-3-0` (US/EU accessible with zero HTTP 451 geo-blocks; `5` or `10`s).
   - **Keyframes / transparent product cutouts / text-heavy posters**: `seedream-5-5` (`1 cr`), `qwen-image-2-1` (`1 cr`), or `minimax-h3-image` (`1 cr`).
3. **Submit generation (`renderzy_generate`)**:
   - Images return synchronously with a direct download URL.
   - Videos return immediately (`queued` / `running`) with a `job.id` and `creditsRemaining`.
   - Always confirm the credit cost with the user before dispatching paid multi-shot batches.
4. **Poll async video jobs safely (`renderzy_get_job`)**:
   - Poll every `10-15` seconds with a bounded cap (e.g., max `24` polls).
   - When `status === "succeeded"`, share `downloadUrl` (note: temporary R2 cache expires after **12 hours**, so download promptly).
   - When `status === "failed"`, confirm `refunded === true` and surface `errorMessage` clearly.
5. **Check balance or run multi-shot storyboards outside MCP**:
   - Balance endpoint: `GET https://renderzy.com/api/v1/me` (returns `paidCredits`, `bonusCredits`, and `X-Renderzy-Paid-Credits` header).
   - Multi-shot short-video batch + `ffmpeg` concat script: `https://github.com/victorjones2027/renderzy-api-examples/tree/main/examples/short-video-pipeline`
   - 9-node n8n async polling JSON: `https://github.com/victorjones2027/renderzy-api-examples/blob/main/integrations/n8n/renderzy-video-workflow.json`
