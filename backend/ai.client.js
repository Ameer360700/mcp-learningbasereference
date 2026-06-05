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
  const prompt = `Available tools: ${JSON.stringify(availableTools)}.

  CRITICAL RULE FOR SUBTRACTION: 
  When a user asks to "subtract X from Y", the mathematical operation is Y - X. 
  Because our tools compute (a - b), you must assign a = Y and b = X.

  Return ONLY JSON matching this format: {"name": "tool_name", "a": number, "b": number}

  EXAMPLES:
  - User: "Read the sales table" -> {"name": "readdatadb", "tableName": "sales"}
  - User: "What are the details of the sales table" -> {"name": "readdatadb", "tableName": "sales"}
  - User: "Show me 3 rows from sales table" -> {"name": "limitrows", "tableName": "sales", "limit": 3}
  - User: "What are the details of first 2 items in sales table?" -> {"name": "limitrows", "tableName": "sales", "limit": 2}
  - User: "Display the products from sales table with price exceeding 75" -> {"name": "filterbyamountexceed", "tableName": "sales", "amount": 75}
  - User: "What are the products from sales table with amount > 80?" -> {"name": "filterbyamountexceed", "tableName": "sales", "amount": 80}
  - User: "Show sales from January" -> {"name": "filterbymonth", "month": 1}
  - User: "What were the sales in March?" -> {"name": "filterbymonth", "month": 3}
  - User: "Add a new product Mouse with amount 50 on 2024-06-01" -> {"name": "insertsales", "productName": "Mouse", "amount": 50, "saleDate": "2024-06-01"}
  - User: "Insert Headphones with a selling date of 2024-07-10 on a selling price of 150" -> {"name": "insertsales", "productName": "Headphones", "amount": 150, "saleDate": "2024-07-10"}
  - User: "Insert Headphones with a sell date of 2024-07-10 on a sale price of 150" -> {"name": "insertsales", "productName": "Headphones", "amount": 150, "saleDate": "2024-07-10"}
  - User: "Create a table called orders" -> {"name": "createtable", "tableName": "orders"}
  - User: "Make a new table named purchases" -> {"name": "createtable", "tableName": "purchases"}
  - User: "Add a table named products" -> {"name": "createtable", "tableName": "products"}
  - User: "Add an order for John who bought Laptop with quantity 4 worth 4400 on 2024-06-01" -> {"name": "insertorders", "customerName": "John", "productName": "Laptop", "quantity": 4, "totalAmount": 4400, "orderDate": "2024-06-01"}
  - User: "Insert order for Sarah who bought 2 Phones worth 800 on 2024-07-15" -> {"name": "insertorders", "customerName": "Sarah", "productName": "Phone", "quantity": 2, "totalAmount": 800, "orderDate": "2024-07-15"}
  - User: "Add an order for Jonathan who bought a Mouse worth 100 on 2024-10-01" -> {"name": "insertorders", "customerName": "Jonathan", "productName": "Mouse", "quantity": 1, "totalAmount": 100, "orderDate": "2024-10-01"}
  - User: "Change the sale date of Laptop to 2024-03-01" -> {"name": "updatesaledate", "productName": "Laptop", "newDate": "2024-03-01"}
  - User: "Update sale date of Phone to 2024-05-10" -> {"name": "updatesaledate", "productName": "Phone", "newDate": "2024-05-10"}
  - User: "Show purchase history of John" -> {"name": "customerpurchasehistory", "customerName": "John"}
  - User: "What did Sarah buy and when was it sold?" -> {"name": "customerpurchasehistory", "customerName": "Sarah"}
  - User: "Get order details for Ali" -> {"name": "customerpurchasehistory", "customerName": "Ali"}
  - User: "Delete Laptop from sales" -> {"name": "deletesales", "productName": "Laptop"}
  - User: "Remove Phone from the sales table" -> {"name": "deletesales", "productName": "Phone"}

  User Question: "${userPrompt}"
  Only JSON. No extra conversational text or markdown code blocks.
  `;

  const response = await this.ask(prompt);
  console.log('AI Response', response)

  // Clean and parse JSON
  let cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  return JSON.parse(cleaned);
}
  //instead of providing a direct answer, a summarized meainingful text along with the answer
  async getSummarizeResult(userPrompt,answer) {
    const prompt = `You are summariser, based on the question ${userPrompt}. 
    you should summarise the answer '${answer}'in plain text.
`;

    const response = await this.ask(prompt);
    console.log('AI Response',response)
    
    // Clean and parse JSON
    let cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return cleaned;
  }
}