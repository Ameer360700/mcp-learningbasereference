import readline from 'readline';
import { CalculatorMCPClient } from './mcp.client.js';
import { AgentClient } from './ai.client.js';
import { SummarizerClient } from './ai.summarizer.js';
import { formatRawResult, RAW_DISPLAY_TOOLS } from './format.util.js';

async function main() {
  console.log("=== MCP Database Chatbot ===\n");

  // 1. Initialize clients
  const mcp = new CalculatorMCPClient();
  const ai = new AgentClient();            // deepseek-v4-pro
  const summarizer = new SummarizerClient(); // llama3.2:3b

  // 2. Connect to MCP server
  await mcp.connect();

  // 3. Get available tools
  const tools = await mcp.listTools();
  console.log("Available tools:", tools.map(t => t.name).join(", "));

  // 4. Setup user input
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const askUser = (q) => new Promise(resolve => rl.question(q, resolve));
  let running = true;
  let lastArgs = null;
  let context = '';

  const isFollowUp = (prompt) => {
    const followUpWords = ['now', 'filter', 'sort', 'show only', 'also', 'refine', 'add'];
    const tableWords = ['sales', 'orders', 'customers', 'payments'];
    const hasFollowUp = followUpWords.some(w => prompt.toLowerCase().includes(w));
    const hasTable = tableWords.some(w => prompt.toLowerCase().includes(w));
    return hasFollowUp && !hasTable;
  };

  while (running) {
    const userPrompt = await askUser("\n🧮 Enter prompt: ");
    if (!userPrompt.trim()) continue;

    // Reset context
    if (userPrompt.toLowerCase() === 'reset') {
      context = '';
      lastArgs = null;
      console.log("🔄 Context cleared!");
      continue;
    }

    const schemaResult = await mcp.callTool("getschema", {});
    const schema = JSON.parse(schemaResult);
    console.log("📋 Available tables:", Object.keys(schema).join(", "));

    let decision;

    if (isFollowUp(userPrompt) && lastArgs) {
      decision = await ai.getRefinedDecision(userPrompt, lastArgs, tools, schema);
    } else {
      decision = await ai.getToolDecision(userPrompt, tools, schema, context);
    }

    console.log(`🤖 AI decides: ${decision.name}`);

    const { name, ...args } = decision;
    lastArgs = { name, ...args };

    const result = await mcp.callTool(name, args);

    let revisedResult;
    if (RAW_DISPLAY_TOOLS.includes(name)) {
      revisedResult = formatRawResult(name, result);
    } else {
      revisedResult = await summarizer.getSummarizeResult(userPrompt, result);
    }

    context = await summarizer.summarizeContext(userPrompt, revisedResult);
    console.log(`✅ Result: ${revisedResult}`);

    const again = await askUser("\nContinue? (yes/no): ");
    if (again.toLowerCase() !== 'yes') running = false;
  }

  rl.close();
  await mcp.close();
  console.log("👋 Goodbye!");
}

main().catch(console.error);