import axios from "axios";

//Here we decide the model and the url of Ollama
export class OllamaClient {
  constructor(modelName = "llama3.2:3b", url = "http://localhost:11434/api/generate") {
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


  EXAMPLES:
  - User: "Show me 3 rows from sales" -> {"name": "limitrows", "tableName": "sales", "limit": 3}
  - User: "Create a table called orders" -> {"name": "createtable", "tableName": "orders"}
  - User: "Show purchase history of John" -> {"name": "customerpurchasehistory", "customerName": "John"}
  - User: "Filter products by sale date in 2025" -> {"name": "filterbydate", "year": 2025}
  - User: "Show products available for delivery in August 2025" -> {"name": "filterbydate", "year": 2025, "month": 8}
  - User: "Which products are scheduled for sale on 24th December 2025?" -> {"name": "filterbydate", "year": 2025, "month": 12, "day": 24}
  - User: "Display the sales table" -> {"name": "dynamicselect", "tableName": "sales"}
  - User: "Show the details in orders table" -> {"name": "dynamicselect", "tableName": "orders"}
  - User: "Show customers who spent more than 1000" -> {"name": "dynamicselect", "tableName": "orders", "condition": "total_amount > 1000"}
  - User: "Show products with prices less than 300" -> {"name": "dynamicselect", "tableName": "sales","condition": "amount < 300"}
  - User: "Show customers whose quantity is less than 3" -> {"name": "dynamicselect", "tableName": "orders", "condition": "quantity < 3"}
  - User: "Show orders where quantity is more than 5" -> {"name": "dynamicselect", "tableName": "orders", "condition": "quantity > 5"}
  - User: "Add a product Mouse worth 200 on 2025-10-10" -> {"name": "dynamicinsert", "tableName": "sales", "productName": "Mouse", "amount": 200, "saleDate": "2025-10-10"}
  - User: "Insert order for John who bought 2 Laptops worth 2400 on 2025-08-10" -> {"name": "dynamicinsert", "tableName": "orders", "customerName": "John", "productName": "Laptop", "quantity": 2, "totalAmount": 2400, "orderDate": "2025-08-10"}
  - User: "Add an order for Emma who purchased 3 Phones worth 2400 on 2025-07-10" -> {"name": "dynamicinsert", "tableName": "orders", "customerName": "Emma", "productName": "Phone", "quantity": 3, "totalAmount": 2400, "orderDate": "2025-07-10"}
  - User: "Delete Laptop from sales" -> {"name": "dynamicdelete", "tableName": "sales", "condition": "product_name = 'Laptop'"}
  - User: "Remove order with id 13 from orders" -> {"name": "dynamicdelete", "tableName": "orders", "condition": "id = 13"}
  - User: "Delete orders from Emma" -> {"name": "dynamicdelete", "tableName": "orders", "condition": "customer_name = 'Emma'"}
  - User: "How many orders did each customer make?" -> {"name": "dynamicaggregate", "tableName": "orders", "aggregateFunction": "COUNT", "column": "*", "groupBy": "customer_name"}
  - User: "What is the total amount spent by each customer?" -> {"name": "dynamicaggregate", "tableName": "orders", "aggregateFunction": "SUM", "column": "total_amount", "groupBy": "customer_name"}
  - User: "What is the total revenue per product?" -> {"name": "dynamicaggregate", "tableName": "orders", "aggregateFunction": "SUM", "column": "total_amount", "groupBy": "product_name"}
  - User: "Who made the least expensive purchase?" -> {"name": "dynamicaggregate", "tableName": "orders", "aggregateFunction": "MIN", "column": "total_amount", "groupBy": "customer_name"}
  - User: "Update sale date of Laptop to 2025-10-10" -> {"name": "dynamicupdate", "tableName": "sales", "column": "sale_date", "value": "2025-10-10", "condition": "product_name = 'Laptop'"}
  - User: "Update the price of Phone to 500" -> {"name": "dynamicupdate", "tableName": "sales", "column": "amount", "value": "500", "condition": "product_name = 'Phone'"}
  - User: "Update customer name of order 5 to Ali" -> {"name": "dynamicupdate", "tableName": "orders", "column": "customer_name", "value": "Ali", "condition": "id = 5"}
  - User: "Add a discount column to sales" -> {"name": "dynamicalter", "tableName": "sales", "operation": "ADD", "columnName": "discount", "columnType": "NUMERIC(10,2)"}
  - User: "Drop the discount column from sales" -> {"name": "dynamicalter", "tableName": "sales", "operation": "DROP", "columnName": "discount"}
  - User: "Add a status column to orders" -> {"name": "dynamicalter", "tableName": "orders", "operation": "ADD", "columnName": "status", "columnType": "VARCHAR(50)"}
  - User: "Create a table called employees with name and salary" -> {"name": "dynamiccreatetable", "tableName": "employees", "columns": "name VARCHAR(100), salary NUMERIC(10,2)"}  
  - User: "Create a products table with product_name and price and stock" -> {"name": "dynamiccreatetable", "tableName": "products", "columns": "product_name VARCHAR(100), price NUMERIC(10,2), stock INTEGER"}
  - User: "Drop the employees table" -> {"name": "dynamicdroptable", "tableName": "employees"}
  - User: "Delete the products table" -> {"name": "dynamicdroptable", "tableName": "products"}

  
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
  Summarize this data in plain text: "${answer}"

  Rules:
  - Report EXACTLY what the data says, nothing more
  - Do NOT make up, assume, or add any data
  - Display each item clearly if the data contains a list
  - If the data is empty or shows an error, report that clearly
  - Include ALL fields present in the data without skipping any`;

  const response = await this.ask(prompt);
  let cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  return cleaned;
}
}