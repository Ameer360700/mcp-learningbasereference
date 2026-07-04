import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import express from "express";
import cors from "cors";
import { z } from "zod";
import { loadAllPlugins, getAllCategories, getToolsByCategory } from "./tools/index.js";
import pool from "./db.js";

//establishes foundational framework for webserver
const app = express();
app.use(cors());

// an empty phase book is created, to track active users/clients connected to the stream
const transports = new Map();

async function startServer() {
  // Check the database connection FIRST, with a clear message, instead
  // of letting the failure surface later as a generic "Error: ..." on
  // the first tool call (e.g. getschema) that's hard to trace back to
  // "Postgres/Docker isn't running."
  console.log("\n🔍 Checking database connection...\n");
  try {
    await pool.query('SELECT 1');
    console.log("✅ Database connection successful\n");
  } catch (err) {
    console.error("❌ Cannot reach the database — is Docker/Postgres running?");
    console.error(`   ${err.message}\n`);
    process.exit(1);
  }

  console.log("🚀 Loading plugins...\n");

  // Load all plugins dynamically
  const plugins = await loadAllPlugins();
  console.log(`\n✅ Loaded ${plugins.length} plugins\n`);

  // Create MCP Server
  const mcpServer = new McpServer({
    name: "calculator-sse-server",
    version: "1.0.0"
  });

  // Register all plugins as tools
  for (const plugin of plugins) {
    // Build Zod schema dynamically from params -> structural definitons to prevent AI
    // sending corrupted data, basically a validation
    const schemaObj = {};
    for (const [paramName, paramType] of Object.entries(plugin.params)) {
      if (paramType === "number") schemaObj[paramName] = z.number();
      else if (paramType === "string") schemaObj[paramName] = z.string();
      else if (paramType === "boolean") schemaObj[paramName] = z.boolean();
      else if (paramType === "number?") schemaObj[paramName] = z.number().nullable().optional(); //for filterbydate
      else if (paramType === "string?") schemaObj[paramName] = z.string().nullable().optional(); //for filterbydate
    }

    mcpServer.registerTool(
      plugin.name,
      {
        title: plugin.name,
        description: plugin.description,
        category: plugin.category,
        inputSchema: schemaObj
      },
      // if any type of error is present, it wont crash the server, instead it gracefully embraces
      // the error and displays the error message
      async (args) => {
        try {
          const result = await plugin.handler(args); //for data retrieval, we added 'await' for making async as Data retrieval is async
          return { content: [{ type: "text", text: String(result) }] };
        } catch (error) {
          // Log the REAL error server-side. Previously only the
          // stringified "Error: ..." was sent to the client and nothing
          // was logged here, making failures (e.g. a bad query, a lost
          // DB connection) invisible in this terminal.
          console.error(`❌ Tool "${plugin.name}" failed:`, error);
          return {
            content: [{ type: "text", text: `Error: ${error.message}` }],
            isError: true
          };
        }
      }
    );

    console.log(`  🔧 Registered tool: ${plugin.name}`);
  }

  // SSE endpoint
  app.get("/sse", async (req, res) => {
    console.log("📡 New SSE connection");
    const transport = new SSEServerTransport("/messages", res);
    transports.set(transport.sessionId, transport);
    transport.onclose = () => transports.delete(transport.sessionId);
    await mcpServer.connect(transport);
  });

  app.post("/messages", async (req, res) => {
    const sessionId = req.query.sessionId;
    const transport = transports.get(sessionId);
    if (transport) {
      await transport.handlePostMessage(req, res);
    } else {
      res.status(404).send("Session not found");
    }
  });

  // API endpoints for plugin discovery
  app.get("/plugins", (req, res) => {
    res.json({
      total: plugins.length,
      plugins: plugins.map(p => ({ name: p.name, category: p.category, description: p.description }))
    });
  });

  app.get("/plugins/categories", (req, res) => {
    res.json({ categories: getAllCategories(plugins) });
  });

  app.get("/plugins/category/:name", (req, res) => {
    const tools = getToolsByCategory(plugins, req.params.name);
    res.json({ category: req.params.name, tools: tools.map(t => t.name) });
  });

  // Health check, status of the server
  app.get("/health", (req, res) => {
    res.json({
      status: "ok",
      server: "calculator-sse-server",
      plugins: plugins.length,
      categories: getAllCategories(plugins)
    });
  });
  //we gave a port number for this server
  const PORT = 4000;
  app.listen(PORT, () => {
    console.log(`\n🚀 Server running on http://localhost:${PORT}`);
    console.log(`📡 SSE endpoint: http://localhost:${PORT}/sse`);
    console.log(`🔌 Total plugins: ${plugins.length}`);
    console.log(`📂 Categories: ${getAllCategories(plugins).join(", ")}\n`);
  });
}
startServer().catch(console.error);