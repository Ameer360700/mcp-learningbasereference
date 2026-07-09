import dotenv from 'dotenv';
dotenv.config();

import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: "https://api.deepseek.com",
  apiKey: process.env.DEEPSEEK_API_KEY
});
export class AgentClient {
  constructor(modelName = "deepseek-v4-pro") {
    this.modelName = modelName;
  }

  async ask(prompt) {
    // DeepSeek uses the standard OpenAI chat completions structure
    const response = await openai.chat.completions.create({
      model: this.modelName,
      messages: [
        { role: "user", content: prompt }
      ],
      stream: false
    });

    // Extract the text content from the OpenAI-style response object
    return response.choices[0].message.content;
  }

  async getRefinedDecision(userPrompt, previousArgs, availableTools, schema) {
    const prompt = `You are a tool selection assistant.

Previous query: ${JSON.stringify(previousArgs)}
User wants to refine with: "${userPrompt}"

Rules:
- Take the previous query args as base
- Only modify what the user is asking to change
- Keep all other args from previous query unchanged
- Return ONLY ONE JSON object with ALL args including unchanged ones
- No extra text or markdown

Available database schema:
${JSON.stringify(schema, null, 2)}

Only JSON. No extra conversational text.`;

    const response = await this.ask(prompt);
    let cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    cleaned = cleaned.replace(/\}"\s*$/, '}');

    try {
      return JSON.parse(cleaned);
    } catch {
      cleaned = cleaned.endsWith('}') ? cleaned : cleaned + '"}';
      return JSON.parse(cleaned);
    }
  }

  async getToolDecision(userPrompt, availableTools, schema, context) {
    const contextSection = context ?
`IMPORTANT - PREVIOUS CONTEXT (use this for follow-up questions):
${context}
If the user says "now", "filter", "sort", "show only" without specifying a table,
it means they want to refine the PREVIOUS result.
` : '';

    const prompt = `You are a tool selection assistant.
${contextSection}
Available database schema:
${JSON.stringify(schema, null, 2)}

Available tools: ${JSON.stringify(availableTools)}.

Rules:
- Select the most appropriate tool based on the user question
- Use the database schema provided to determine correct table and column names
- Return ONLY ONE JSON object
- Never return multiple JSON objects
- No extra text or markdown

CRITICAL RULE FOR HAVING:
HAVING clause must always use an aggregate function.
CORRECT: "having": "SUM(total_amount) > 1000"
INCORRECT: "having": "total_amount > 1000"

CRITICAL RULE FOR HAVING IN REFINED DECISION:
having must always be a plain string, never an object.
CORRECT: "having": "SUM(total_amount) > 2000"
INCORRECT: "having": {"column": "total_amount", "operator": ">", "value": 2000}

CRITICAL RULE FOR HAVING IN REFINED DECISION:
HAVING must use the actual aggregate function, never the alias "result".
CORRECT: "having": "SUM(total_amount) > 1000"
INCORRECT: "having": "result > 1000"

CRITICAL RULE FOR LIKE:
Always use ILIKE instead of LIKE for case-insensitive search.
- Contains: "product_name ILIKE '%word%'"
- Starts with: "column ILIKE 'word%'"
- Ends with: "column ILIKE '%word'"

CRITICAL RULE FOR JOIN:
Always use baseTable and joins format.
joins format: "table:joinCondition,table:joinCondition"
CORRECT: "joins": "customers:payments.customer_name=customers.customer_name,orders:payments.order_id=orders.id"
INCORRECT: table1, table2, table3 format

CRITICAL RULE FOR INSERT:
Always use columns and values format.
columns must match the exact column names of the table.
values must be in the same order as columns.

CRITICAL RULE FOR JSON:
Always close all strings with " before closing with }
CORRECT: "condition": "city ILIKE '%ab%'"}
INCORRECT: "condition": "city ILIKE '%ab%'}

CRITICAL RULE FOR AGGREGATE WITH JOIN:
When using joinTable, always prefix groupBy with the table name.
CORRECT: "groupBy": "orders.customer_name"
INCORRECT: "groupBy": "customer_name"

CRITICAL RULE FOR JOIN ORDER BY:
When using JOIN always prefix orderBy with table name.
CORRECT: "orderBy": "orders.order_date"
INCORRECT: "orderBy": "customer_name, email"

EXAMPLES:
- User: "Show the sales table" -> {"name": "dynamicselect", "tableName": "sales"}
- User: "Show customers who spent more than 1000" -> {"name": "dynamicselect", "tableName": "orders", "condition": "total_amount > 1000"}
- User: "Show John's orders above 1000" -> {"name": "dynamicselect", "tableName": "orders", "condition": "customer_name = 'John' AND total_amount > 1000"}
- User: "Show sales sorted by amount highest first" -> {"name": "dynamicselect", "tableName": "sales", "orderBy": "amount", "orderDirection": "DESC"}
- User: "Show products containing phone in name" -> {"name": "dynamicselect", "tableName": "sales", "condition": "product_name ILIKE '%phone%'"}
- User: "Show sales with amount between 200 and 500" -> {"name": "dynamicselect", "tableName": "sales", "condition": "amount BETWEEN 200 AND 500"}
- User: "Show me 3 rows from sales" -> {"name": "limitrows", "tableName": "sales", "limit": 3}
- User: "Filter products by sale date in 2025" -> {"name": "filterbydate", "year": 2025}
- User: "Show products available on 24th December 2025" -> {"name": "filterbydate", "year": 2025, "month": 12, "day": 24}
- User: "Show purchase history of John" -> {"name": "customerpurchasehistory", "customerName": "John"}
- User: "Add a product Mouse worth 200 on 2025-10-10" -> {"name": "dynamicinsert", "tableName": "sales", "columns": "product_name, amount, sale_date", "values": "Mouse, 200, 2025-10-10"}
- User: "Insert order for John who bought 2 Laptops worth 2400 on 2025-08-10" -> {"name": "dynamicinsert", "tableName": "orders", "columns": "customer_name, product_name, quantity, total_amount, order_date", "values": "John, Laptop, 2, 2400, 2025-08-10"}
- User: "Insert into customers John with email john@email.com city Dubai phone 0501234567" -> {"name": "dynamicinsert", "tableName": "customers", "columns": "customer_name, email, city, phone_number", "values": "John, john@email.com, Dubai, 0501234567"}
- User: "Delete Laptop from sales" -> {"name": "dynamicdelete", "tableName": "sales", "condition": "product_name = 'Laptop'"}
- User: "How many orders did each customer make?" -> {"name": "dynamicaggregate", "tableName": "orders", "aggregateFunction": "COUNT", "column": "*", "groupBy": "customer_name"}
- User: "Show customers who spent more than 1000 in total" -> {"name": "dynamicaggregate", "tableName": "orders", "aggregateFunction": "SUM", "column": "total_amount", "groupBy": "customer_name", "having": "SUM(total_amount) > 1000"}
- User: "Show total amount spent by customers from New York" -> {"name": "dynamicaggregate", "tableName": "orders", "aggregateFunction": "SUM", "column": "total_amount", "groupBy": "orders.customer_name", "joinTable": "customers", "joinOn": "orders.customer_name = customers.customer_name", "condition": "customers.city = 'New York'", "orderBy": "result", "orderDirection": "DESC"}
- User: "Show customers from Singapore or California with total spent" -> {"name": "dynamicaggregate", "tableName": "orders", "aggregateFunction": "SUM", "column": "total_amount", "groupBy": "orders.customer_name", "joinTable": "customers", "joinOn": "orders.customer_name = customers.customer_name", "condition": "customers.city = 'Singapore' OR customers.city = 'California'", "orderBy": "result", "orderDirection": "DESC"}
- User: "Show products ordered more than once with total revenue" -> {"name": "dynamicaggregate", "tableName": "orders", "aggregateFunction": "SUM", "column": "total_amount", "groupBy": "product_name", "having": "COUNT(*) > 1", "orderBy": "result", "orderDirection": "DESC"}
- User: "Update sale date of Laptop to 2025-10-10" -> {"name": "dynamicupdate", "tableName": "sales", "column": "sale_date", "value": "2025-10-10", "condition": "product_name = 'Laptop'"}
- User: "Add a discount column to sales" -> {"name": "dynamicalter", "tableName": "sales", "operation": "ADD", "columnName": "discount", "columnType": "NUMERIC(10,2)"}
- User: "Create a table called employees with name and salary" -> {"name": "dynamiccreatetable", "tableName": "employees", "columns": "name VARCHAR(100), salary NUMERIC(10,2)"}
- User: "Drop the employees table" -> {"name": "dynamicdroptable", "tableName": "employees"}
- User: "Show all orders with their product details" -> {"name": "dynamicjoin", "baseTable": "orders", "joins": "sales:orders.product_name=sales.product_name"}
- User: "Show orders from customers in London" -> {"name": "dynamicjoin", "baseTable": "orders", "joins": "customers:orders.customer_name=customers.customer_name", "condition": "customers.city = 'London'"}
- User: "Show all payments with customer city and order details" -> {"name": "dynamicjoin", "baseTable": "payments", "joins": "customers:payments.customer_name=customers.customer_name,orders:payments.order_id=orders.id"}
- User: "Show all payments with customer city, order details and product sale dates" -> {"name": "dynamicjoin", "baseTable": "payments", "joins": "customers:payments.customer_name=customers.customer_name,orders:payments.order_id=orders.id,sales:orders.product_name=sales.product_name"}
- User: "Show customers who spent more than 1000 in total" -> {"name": "dynamicaggregate", "tableName": "orders", "aggregateFunction": "SUM", "column": "total_amount", "groupBy": "customer_name", "having": "SUM(total_amount) > 1000", "orderBy": "result", "orderDirection": "DESC"}
User Question: "${userPrompt}"
Only JSON. No extra conversational text or markdown code blocks.`;

    const response = await this.ask(prompt);
    console.log('AI Response', response);

    let cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    cleaned = cleaned.replace(/\}"\s*$/, '}');
    cleaned = cleaned.replace(/'\s*\}/g, '"}');

    try {
      return JSON.parse(cleaned);
    } catch (error) {
      if (!cleaned.endsWith('}')) {
        cleaned = cleaned + '"}';
      }
      try {
        return JSON.parse(cleaned);
      } catch (finalError) {
        console.error('Failed to parse AI response:', cleaned);
        throw new Error('Invalid JSON response from AI');
      }
    }
  }
}