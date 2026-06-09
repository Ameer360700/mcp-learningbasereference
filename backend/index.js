import readline from 'readline';
import { CalculatorMCPClient } from './mcp.client.js';
import { OllamaClient } from './ai.client.js';
import { SummarizerClient } from './ai.summarizer.js';

async function main() {
  console.log("=== MCP Calculator with Clean Architecture ===\n");

  // 1. Initialize clients
  const mcp = new CalculatorMCPClient();
  const ai = new OllamaClient();           // qwen2.5:3b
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

  while (running) {
    const userPrompt = await askUser("\n🧮 Enter prompt: ");
    if (!userPrompt.trim()) continue;

    const decision = await ai.getToolDecision(userPrompt, tools);
    console.log(`🤖 AI decides: ${decision.name}(${decision.a}, ${decision.b})`);

    const { name, ...args } = decision;
    const result = await mcp.callTool(name, args);

    const revisedResult = await summarizer.getSummarizeResult(userPrompt, result);
    console.log(`✅ Result: ${revisedResult}`);

    const again = await askUser("\nContinue? (yes/no): ");
    if (again.toLowerCase() !== 'yes') running = false;
  }

  rl.close();
  await mcp.close();
  console.log("👋 Goodbye!");
}

main().catch(console.error);