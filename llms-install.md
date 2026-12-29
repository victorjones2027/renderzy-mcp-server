# Autonomous Installation Guide for Cline (`renderzy-mcp-server`)

This file gives Cline (and other MCP-compatible coding agents) exact, zero-ambiguity instructions to install and verify `renderzy-mcp-server`.

## 1. Prerequisites
- Node.js `>= 18.0.0` (uses built-in `fetch` and `node:readline`; **zero external npm dependencies**).
- No local git clone or build step is required -- run directly via `npx -y renderzy-mcp-server`.

## 2. Optional Zero-Key Verification (Run Before Asking User for Key)
Run this read-only stdio smoke test to confirm the MCP server starts cleanly and returns live video models without any credentials:
```bash
printf '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"cline","version":"1.0"}}}\n{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"renderzy_list_models","arguments":{"modality":"video"}}}\n' | npx -y renderzy-mcp-server
```

## 3. Ask User for `RENDERZY_API_KEY` (Optional for Discovery, Required for Generation)
- Users can create a Bearer key in 10 seconds at `https://renderzy.com/account/#api-keys` (2 free image credits included on signup; one-time non-expiring video packs start at `$3.99` = 35 credits / 7 MiniMax H3 clips, with 7-day unused refund and 100% auto-refund on failed renders).

## 4. Add to Cline MCP Settings (`cline_mcp_settings.json`)
Add the following entry under `"mcpServers"`:
```json
{
  "mcpServers": {
    "renderzy": {
      "command": "npx",
      "args": ["-y", "renderzy-mcp-server"],
      "env": {
        "RENDERZY_API_KEY": "YOUR_RENDERZY_API_KEY"
      },
      "disabled": false,
      "autoApprove": [
        "renderzy_get_pricing",
        "renderzy_list_models"
      ]
    }
  }
}
```

## 5. Available Tools
- `renderzy_get_pricing` (unauthenticated): returns live USD credit packs and per-credit rates.
- `renderzy_list_models` (unauthenticated): lists supported video/image slugs (`minimax-h3`, `happywan`, `wan-3-0`, `qwen-image-2-1`, `seedream-5-5`, `minimax-h3-image`).
- `renderzy_generate` (requires `RENDERZY_API_KEY`): generates images synchronously (`200`) or enqueues async video renders (`202`).
- `renderzy_get_job` (requires `RENDERZY_API_KEY`): polls job status (`queued`, `running`, `succeeded`, `failed`), `refunded` flag, and 12-hour `downloadUrl`.
