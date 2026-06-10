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

async getSummarizeResult(userPrompt, answer) {
  const prompt = `You are a data summarizer.
Based on the user question: "${userPrompt}"
Summarize this data in simple plain text sentences: "${answer}"
Rules:
- Never return raw JSON
- Report EXACTLY what the data says
- Include ALL fields
- Keep it concise and readable`;

  const response = await this.ask(prompt);
  let cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  return cleaned;
}
}