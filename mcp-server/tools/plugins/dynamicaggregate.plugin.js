import pool from '../../db.js';
export default {
  name: "dynamicaggregate",
  category: "database",
  description: "Perform aggregate operations on any table with optional grouping and filtering",
  params: {
  tableName: "string",
  aggregateFunction: "string",
  column: "string",
  groupBy: "string?",
  having: "string?",
  joinTable: "string?",
  joinOn: "string?",
  condition: "string?",
  orderBy: "string?",          
  orderDirection: "string?"  
},
  handler: async ({ tableName, aggregateFunction, column, groupBy, having, joinTable, joinOn, condition, orderBy, orderDirection }) => {

    const hasGroupBy = groupBy !== null && groupBy !== undefined;
    const hasHaving = having !== null && having !== undefined;
    const hasJoin = joinTable !== null && joinTable !== undefined;
    const hasCondition = condition !== null && condition !== undefined;
    const hasOrderBy = orderBy !== null && orderBy !== undefined;
    const direction = orderDirection === "DESC" ? "DESC" : "ASC";
    const groupByClause = hasJoin && groupBy && !groupBy.includes('.') ? `${tableName}.${groupBy}` : groupBy;

   let query = `SELECT ${hasGroupBy ? groupByClause + ',' : ''} 
                 ${aggregateFunction}(${column}) AS result 
                 FROM ${tableName}`;

    if (hasJoin) {
      query += ` INNER JOIN ${joinTable} ON ${joinOn}`;
    }

    if (hasCondition) {
      query += ` WHERE ${condition}`;
    }

    if (hasGroupBy) {
      query += ` GROUP BY ${groupByClause}`;
    }

    // Replace "result" with actual aggregate expression
    if (hasHaving) {
       const fixedHaving = having.replace(/\bresult\b/g, `${aggregateFunction}(${column})`);
       query += ` HAVING ${fixedHaving}`;
      }

    if (hasOrderBy) {
      query += ` ORDER BY ${orderBy} ${direction}`;
    }

    console.log('Generated query:', query);

    const result = await pool.query(query);

    if (result.rows.length === 0) {
      return `No data found matching the criteria in ${tableName}.`;
    }

    const summary = result.rows.map(row =>
      Object.entries(row).map(([key, value]) => `${key}: ${value}`).join(' | ')
    ).join('\n');

    return `Aggregate results:\n${summary}`;
  }
};