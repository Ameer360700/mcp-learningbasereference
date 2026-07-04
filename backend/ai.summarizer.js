import axios from "axios";

export class SummarizerClient {
  constructor(modelName = "llama3.2:3b", url = "http://localhost:11434/api/generate") {
    this.modelName = modelName;
    this.url = url;
  }

  async ask(prompt) {
    const response = await axios.post(this.url, {
      model: this.modelName,
      prompt: prompt,
      stream: false
    });
    return response.data.response;
  }

  async summarizeContext(userPrompt, answer) {
    const prompt = `Summarize in 1-2 sentences for context:
User asked: "${userPrompt}"
Result: "${answer}"

Include:
- Exact table name used
- Exact filters applied
- Key column names
- Example: "User queried orders table for customer_name = 'John', found 3 rows with total_amount values 750, 2400, 1000"

Rules:
- Keep it under 50 words
- Focus on what data was retrieved or modified
- Include key filters, names, or values mentioned
- Only plain text, no JSON`;

    const response = await this.ask(prompt);
    let cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return cleaned;
  }

  // NOTE: This should now only be called for tools NOT in
  // format.util.js's RAW_DISPLAY_TOOLS list (e.g. dynamicaggregate,
  // or insert/update/delete confirmations). Plain row listings from
  // dynamicselect/dynamicjoin/limitrows/getschema should be formatted
  // deterministically via formatRawResult() instead — an LLM (especially
  // a small local one) will compress or drop rows once a result set
  // gets long, which is a data-integrity risk, not just a style issue.
  async getSummarizeResult(userPrompt, answer) {
    const prompt = `You are formatting database results for a user. This is NOT a summarization task — you must reproduce every fact exactly, just presented more readably.

User asked: "${userPrompt}"
Raw data: "${answer}"

STRICT RULES:
1. Do NOT omit any row, value, or entity present in the raw data.
2. Do NOT paraphrase or round numbers — reproduce values exactly as given.
3. One line per row/entity, using this exact format: "- {name or key}: {value}"
4. Even if there are more than 20 rows, list all of them — never truncate or say "and others."
5. Never return JSON or markdown code fences — plain text only.
6. Do not add commentary, opinions, or extra sentences beyond presenting the data.

Output the formatted data now.`;

    const response = await this.ask(prompt);
    let cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return cleaned;
  }
}