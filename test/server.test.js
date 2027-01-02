import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import readline from "node:readline";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENTRY = path.join(__dirname, "..", "src", "index.js");

function startServer(extraEnv = {}) {
  const child = spawn(process.execPath, [ENTRY], {
    stdio: ["pipe", "pipe", "pipe"],
    env: { ...process.env, RENDERZY_API_KEY: "", ...extraEnv }
  });
  const rl = readline.createInterface({ input: child.stdout });
  const pending = new Map();
  let nextId = 1;
  let stderr = "";

  child.stderr.on("data", (d) => {
    stderr += d.toString();
  });

  rl.on("line", (line) => {
    const msg = JSON.parse(line);
    if (msg.id != null && pending.has(msg.id)) {
      const { resolve } = pending.get(msg.id);
      pending.delete(msg.id);
      resolve(msg);
    }
  });

  function rpc(method, params = {}) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`Timeout waiting for ${method} (stderr=${stderr})`));
      }, 30000);
      pending.set(id, {
        resolve: (msg) => {
          clearTimeout(timer);
          resolve(msg);
        }
      });
      child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
    });
  }

  function notify(method, params = {}) {
    child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", method, params })}\n`);
  }

  function close() {
    rl.close();
    child.stdin.end();
    child.kill();
  }

  return { rpc, notify, close };
}

test("MCP stdio end-to-end: initialize, tools/list, live pricing, list models, missing key guard", async () => {
  const srv = startServer();
  try {
    const init = await srv.rpc("initialize", {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "node-test", version: "1.0.0" }
    });
    assert.equal(init.result.serverInfo.name, "renderzy-mcp-server");
    assert.equal(init.result.protocolVersion, "2024-11-05");

    srv.notify("notifications/initialized");

    const ping = await srv.rpc("ping");
    assert.deepEqual(ping.result, {});

    const list = await srv.rpc("tools/list");
    const names = list.result.tools.map((t) => t.name);
    assert.deepEqual(names, [
      "renderzy_get_pricing",
      "renderzy_list_models",
      "renderzy_get_balance",
      "renderzy_generate",
      "renderzy_get_job",
      "renderzy_list_jobs"
    ]);

    const pricingCall = await srv.rpc("tools/call", {
      name: "renderzy_get_pricing",
      arguments: {}
    });
    assert.ok(!pricingCall.result.isError);
    const pricing = JSON.parse(pricingCall.result.content[0].text);
    assert.equal(pricing.currency, "USD");
    assert.ok(pricing.models.length >= 7);
    assert.ok(pricing.models.some((m) => m.slug === "qwen-image-3-5"));
    assert.ok(pricing.packs.length >= 4);

    const modelsCall = await srv.rpc("tools/call", {
      name: "renderzy_list_models",
      arguments: { modality: "video" }
    });
    const videoModels = JSON.parse(modelsCall.result.content[0].text);
    assert.equal(videoModels.count, 3);
    assert.equal(videoModels.apiKeysUrl, "https://renderzy.com/account/#api-keys");
    assert.match(videoModels.trialSummary, /\$3\.99/);

    const allModelsCall = await srv.rpc("tools/call", {
      name: "renderzy_list_models",
      arguments: { modality: "all" }
    });
    const allModels = JSON.parse(allModelsCall.result.content[0].text);
    assert.ok(allModels.count >= 7);
    assert.ok(allModels.models.some((m) => m.slug === "qwen-image-3-5"));

    const genNoKey = await srv.rpc("tools/call", {
      name: "renderzy_generate",
      arguments: { modelSlug: "minimax-h3", prompt: "test sunrise beach" }
    });
    assert.equal(genNoKey.result.isError, true);
    assert.match(genNoKey.result.content[0].text, /RENDERZY_API_KEY/);
    assert.match(genNoKey.result.content[0].text, /https:\/\/renderzy\.com\/account\/#api-keys/);
    assert.match(genNoKey.result.content[0].text, /\$3\.99/);
    assert.match(genNoKey.result.content[0].text, /7-day/);

    const jobNoKey = await srv.rpc("tools/call", {
      name: "renderzy_get_job",
      arguments: { jobId: "job_test_123" }
    });
    assert.equal(jobNoKey.result.isError, true);
    assert.match(jobNoKey.result.content[0].text, /https:\/\/renderzy\.com\/account\/#api-keys/);
    assert.match(jobNoKey.result.content[0].text, /\$3\.99/);
  } finally {
    srv.close();
  }
});
