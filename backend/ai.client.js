import axios from "axios";

//Here we decide the model and the url of Ollama
export class OllamaClient {
   constructor(modelName = "qwen2.5:7b", url = "http://localhost:11434/api/generate"){
    this.modelName = modelName;
    this.url = url;
  }
  //this section, given the prompt the axios tool shoot a POST request to the local AI engine,
  // waits for the answer and returns the text response
  async ask(prompt) {
    const response = await axios.post(this.url, {
      model: this.modelName,
      prompt: prompt,
      stream: false
    });
    return response.data.response;
  }
  //this function forces the model to behave like an intelligent agent, rather than a simple chatbot,
  // we can provide rules on how to behave accoriding to the prompt etc, using the given prompt,
  // based on the available tools, response is also given
  async getToolDecision(userPrompt, availableTools) {
  const prompt = `You are a tool selection assistant.
  Available tools: ${JSON.stringify(availableTools)}.

  Rules:
  - Select the most appropriate tool based on the user question
  - Return ONLY ONE JSON object
  - Never return multiple JSON objects
  - No extra text or markdown

  CRITICAL RULE FOR HAVING:
  HAVING clause must always use an aggregate function.
  CORRECT: "having": "SUM(total_amount) > 1000"
  INCORRECT: "having": "total_amount > 1000"

  CRITICAL RULE FOR LIKE:
  Always use ILIKE instead of LIKE for case-insensitive search.
  - Contains: "product_name ILIKE '%word%'"
  - Starts with: "column ILIKE 'word%'"
  - Ends with: "column ILIKE '%word'"

  CRITICAL RULE FOR JOIN:
  joinOn must always use table.column format on both sides.
  CORRECT: "joinOn": "orders.product_name = sales.product_name"
  INCORRECT: "joinOn": "product_name = product_name"

  CRITICAL RULE FOR INSERT:
  Always use columns and values format.
  columns must match the exact column names of the table.
  values must be in the same order as columns.

  CRITICAL RULE FOR JOIN:
  - For queries involving city, email or phone use customers table
  - joinOn must always use table.column = table.column format
  - For 3 table joins always include table3 and joinOn2
  - city, email, phone_number columns exist only in customers table
  - product_name, amount, sale_date columns exist only in sales table
  - quantity, total_amount, order_date columns exist only in orders table

  CRITICAL RULE FOR JSON:
  Always close all strings with " before closing with }
  CORRECT: "condition": "city ILIKE '%ab%'"}
  INCORRECT: "condition": "city ILIKE '%ab%'} 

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
  - User: "Add a product Mouse worth 200 on 2025-10-10" -> {"name": "dynamicinsert", "tableName": "sales", "productName": "Mouse", "amount": 200, "saleDate": "2025-10-10"}
  - User: "Insert order for John who bought 2 Laptops worth 2400 on 2025-08-10" -> {"name": "dynamicinsert", "tableName": "orders", "customerName": "John", "productName": "Laptop", "quantity": 2, "totalAmount": 2400, "orderDate": "2025-08-10"}
  - User: "Delete Laptop from sales" -> {"name": "dynamicdelete", "tableName": "sales", "condition": "product_name = 'Laptop'"}
  - User: "How many orders did each customer make?" -> {"name": "dynamicaggregate", "tableName": "orders", "aggregateFunction": "COUNT", "column": "*", "groupBy": "customer_name"}
  - User: "Show customers who spent more than 1000 in total" -> {"name": "dynamicaggregate", "tableName": "orders", "aggregateFunction": "SUM", "column": "total_amount", "groupBy": "customer_name", "having": "SUM(total_amount) > 1000"}
  - User: "Update sale date of Laptop to 2025-10-10" -> {"name": "dynamicupdate", "tableName": "sales", "column": "sale_date", "value": "2025-10-10", "condition": "product_name = 'Laptop'"}
  - User: "Add a discount column to sales" -> {"name": "dynamicalter", "tableName": "sales", "operation": "ADD", "columnName": "discount", "columnType": "NUMERIC(10,2)"}
  - User: "Create a table called employees with name and salary" -> {"name": "dynamiccreatetable", "tableName": "employees", "columns": "name VARCHAR(100), salary NUMERIC(10,2)"}
  - User: "Drop the employees table" -> {"name": "dynamicdroptable", "tableName": "employees"}
  - User: "Show all orders with their product details" -> {"name": "dynamicjoin", "table1": "orders", "table2": "sales", "joinOn": "orders.product_name = sales.product_name"}
  - User: "Show John's orders with product sale dates sorted by total amount" -> {"name": "dynamicjoin", "table1": "orders", "table2": "sales", "joinOn": "orders.product_name = sales.product_name", "condition": "orders.customer_name = 'John'", "orderBy": "orders.total_amount", "orderDirection": "DESC"}
  - User: "Add a product Mouse worth 200 on 2025-10-10" -> {"name": "dynamicinsert", "tableName": "sales", "columns": "product_name, amount, sale_date", "values": "Mouse, 200, 2025-10-10"}
  - User: "Insert order for John who bought 2 Laptops worth 2400 on 2025-08-10" -> {"name": "dynamicinsert", "tableName": "orders", "columns": "customer_name, product_name, quantity, total_amount, order_date", "values": "John, Laptop, 2, 2400, 2025-08-10"}
  - User: "Insert into customers John with email john@email.com city Dubai phone 0501234567" -> {"name": "dynamicinsert", "tableName": "customers", "columns": "customer_name, email, city, phone_number", "values": "John, john@email.com, Dubai, 0501234567"}
  - User: "Show all orders with their product details" -> {"name": "dynamicjoin", "table1": "orders", "table2": "sales", "joinOn": "orders.product_name = sales.product_name"}
  - User: "Show orders from customers in London" -> {"name": "dynamicjoin", "table1": "orders", "table2": "customers", "joinOn": "orders.customer_name = customers.customer_name", "condition": "customers.city = 'London'"}
  - User: "Show all products ordered by customers from Dubai with sale dates" -> {"name": "dynamicjoin", "table1": "orders", "table2": "sales", "joinOn": "orders.product_name = sales.product_name", "table3": "customers", "joinOn2": "orders.customer_name = customers.customer_name", "condition": "customers.city = 'Dubai'"}
  - User: "Show John's orders with his city and email" -> {"name": "dynamicjoin", "table1": "orders", "table2": "customers", "joinOn": "orders.customer_name = customers.customer_name", "condition": "customers.customer_name = 'John'"}
  - User: "Show total amount spent by customers from New York" -> {"name": "dynamicaggregate", "tableName": "orders", "aggregateFunction": "SUM", "column": "total_amount", "groupBy": "orders.customer_name", "joinTable": "customers", "joinOn": "orders.customer_name = customers.customer_name", "condition": "customers.city = 'New York'", "orderBy": "result", "orderDirection": "DESC"}

  
  User Question: "${userPrompt}"
  Only JSON. No extra conversational text or markdown code blocks.
  `;
  //we have a small limitation, we have to specify the mapping for create table
  const response = await this.ask(prompt);
  console.log('AI Response', response)

  // Clean and parse JSON
  let cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  return JSON.parse(cleaned);
}
  //instead of providing a direct answer, a summarized meainingful text along with the answer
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