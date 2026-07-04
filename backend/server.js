import dotenv from 'dotenv';

dotenv.config();
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { CalculatorMCPClient } from './mcp.client.js';
import { AgentClient } from './ai.client.js';
import { SummarizerClient } from './ai.summarizer.js';
import { formatRawResult, RAW_DISPLAY_TOOLS } from './format.util.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

// Serve frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// Initialize clients
const mcp = new CalculatorMCPClient();
const ai = new AgentClient();
const summarizer = new SummarizerClient();

// Context and last args per session
// NOTE: these are still module-level/global, meaning concurrent users
// will share and overwrite each other's context. Fine for single-user
// local use, but flagging it here since it wasn't part of this round
// of fixes — worth moving to a session-keyed store (e.g. keyed by a
// cookie or client-generated session id) before multi-user use.
let context = '';
let lastArgs = null;

const isFollowUp = (prompt) => {
  const followUpWords = ['now', 'filter', 'sort', 'show only', 'also', 'refine', 'add'];
  const tableWords = ['sales', 'orders', 'customers', 'payments'];
  const hasFollowUp = followUpWords.some(w => prompt.toLowerCase().includes(w));
  const hasTable = tableWords.some(w => prompt.toLowerCase().includes(w));
  return hasFollowUp && !hasTable;
};

// Connect to MCP on startup
async function initialize() {
  await mcp.connect();
  console.log("✅ MCP Client connected");
}

// Chat endpoint
app.post('/chat', async (req, res) => {
  try {
    const { message, reset } = req.body;

    // Reset context
    if (reset || message.toLowerCase() === 'reset') {
      context = '';
      lastArgs = null;
      return res.json({ result: "🔄 Context cleared!", type: "success" });
    }

    // Fetch schema
    const schemaResult = await mcp.callTool("getschema", {});
    const schema = JSON.parse(schemaResult);

    // Get tools
    const tools = await mcp.listTools();

    // Get decision
    let decision;
    if (isFollowUp(message) && lastArgs) {
      decision = await ai.getRefinedDecision(message, lastArgs, tools, schema);
    } else {
      decision = await ai.getToolDecision(message, tools, schema, context);
    }

    // Execute tool
    const { name, ...args } = decision;
    lastArgs = { name, ...args };
    const result = await mcp.callTool(name, args);

    // Format the result: deterministic JS formatting for raw row
    // listings (no risk of an LLM dropping/altering data), LLM
    // summarization only for short, narrative-friendly results like
    // aggregates or insert/update/delete confirmations.
    let revisedResult;
    if (RAW_DISPLAY_TOOLS.includes(name)) {
      revisedResult = formatRawResult(name, result);
    } else {
      revisedResult = await summarizer.getSummarizeResult(message, result);
    }

    context = await summarizer.summarizeContext(message, revisedResult);

    res.json({
      result: revisedResult,
      tool: name,
      type: "success"
    });

  } catch (error) {
    console.error('Error:', error);
    res.json({
      result: `Error: ${error.message}`,
      type: "error"
    });
  }
});

// Start server
const PORT = 3000;
initialize().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
});