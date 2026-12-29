# renderzy-mcp-server

[![npm version](https://img.shields.io/npm/v/renderzy-mcp-server)](https://www.npmjs.com/package/renderzy-mcp-server)
[![Glama MCP Server](https://glama.ai/mcp/servers/victorjones2027/renderzy-mcp-server/badges/score.svg)](https://glama.ai/mcp/servers/victorjones2027/renderzy-mcp-server)
[![Official MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.victorjones2027%2Frenderzy--mcp--server-blue)](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.victorjones2027%2Frenderzy-mcp-server/versions/1.0.1)

Zero-dependency Node.js 18+ **Model Context Protocol (MCP)** stdio server for **[Renderzy](https://renderzy.com/)** -- call **MiniMax H3**, **HappyWan** (48kHz native audio), **Wan 3.0** (US/EU open, zero HTTP 451), **Qwen Image 2.1 & 3.0**, **Seedream 5.5**, and **MiniMax H3 Image** directly from Claude Desktop, Claude Code, Cursor, or any MCP client.

- **Glama Directory**: [https://glama.ai/mcp/servers/victorjones2027/renderzy-mcp-server](https://glama.ai/mcp/servers/victorjones2027/renderzy-mcp-server)
- **npm package**: [https://www.npmjs.com/package/renderzy-mcp-server](https://www.npmjs.com/package/renderzy-mcp-server) (`npx -y renderzy-mcp-server`)
- **Official MCP Registry**: `io.github.victorjones2027/renderzy-mcp-server` (`v1.0.1`, active)
- **Pay-per-use credits**: One-time non-expiring packs starting at $3.99 (35 credits), plus 2 free signup image credits.
- **Auto-refunds**: Failed generations refund 100% automatically.
- **API documentation**: [https://renderzy.com/docs/](https://renderzy.com/docs/)
- **Create an API key**: [https://renderzy.com/account/#api-keys](https://renderzy.com/account/#api-keys)
- **Live pricing JSON**: [https://renderzy.com/api/pricing](https://renderzy.com/api/pricing)

## Available Tools (4)

| Tool | Auth Required | Description |
| :--- | :---: | :--- |
| `renderzy_get_pricing` | No | Fetch live credit pack rates and model costs from `GET https://renderzy.com/api/pricing`. |
| `renderzy_list_models` | No | List all 6 supported video/image models (`minimax-h3`, `happywan`, `wan-3-0`, `qwen-image-2-1`, `seedream-5-5`, `minimax-h3-image`), resolutions, native audio flags, and I2V support. |
| `renderzy_generate` | `RENDERZY_API_KEY` | Call `POST https://renderzy.com/api/v1/generate` (sync `200` for images, async `202` queued for video). |
| `renderzy_get_job` | `RENDERZY_API_KEY` | Call `GET https://renderzy.com/api/v1/jobs/:id` to poll status, refund flag, remaining credits, and 12-hour `downloadUrl`. |

## Quick Setup

### Option 1: Via `npx` (npm)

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

### Option 2: Run directly from GitHub (Zero npm Install Needed)

Clone the repository anywhere and run directly with Node.js 18+:

```bash
git clone https://github.com/victorjones2027/renderzy-mcp-server.git
cd renderzy-mcp-server
npm test
```

### Claude Desktop (`claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "renderzy": {
      "command": "node",
      "args": ["/absolute/path/to/renderzy-mcp-server/src/index.js"],
      "env": {
        "RENDERZY_API_KEY": "rzy_live_YOUR_KEY_HERE"
      }
    }
  }
}
```

### Cursor (`.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "renderzy": {
      "command": "node",
      "args": ["/absolute/path/to/renderzy-mcp-server/src/index.js"],
      "env": {
        "RENDERZY_API_KEY": "rzy_live_YOUR_KEY_HERE"
      }
    }
  }
}
```

### Claude Code

```bash
claude mcp add renderzy -e RENDERZY_API_KEY=rzy_live_YOUR_KEY_HERE -- node /absolute/path/to/renderzy-mcp-server/src/index.js
```

## Notes

- Zero external dependencies -- pure Node.js standard library (`node:readline` + global `fetch`).
- Never prints logs to `stdout`; only valid JSON-RPC 2.0 frames are emitted.
- Generated files remain cached at `downloadUrl` for 12 hours (`Authorization: Bearer <key>` required). Download promptly.

## License

MIT
