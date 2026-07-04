// Deterministic, LLM-free formatting for raw read results.
//
// Why this file exists: routing every result through an LLM "summarizer"
// works fine for short aggregate results, but for row listings
// (dynamicselect, dynamicjoin, limitrows, getschema) an LLM — especially
// a small local one like llama3.2:3b — tends to compress, paraphrase, or
// silently drop rows once the result set gets long. Since Postgres
// already returns clean, correct data, the safest move is to format it
// in plain JS for these tools instead of asking a model to "summarize" it.

// Parses the "Key: Value | Key: Value" pipe-delimited row format used by
// the dynamicselect / dynamicjoin plugin handlers.
function friendlyHeader(header, rowCount) {
  const countLabel = `${rowCount} result${rowCount === 1 ? '' : 's'}`;
  const selectMatch = header.match(/^Results from (.+):$/i);
  if (selectMatch) return `Here's what I found in ${selectMatch[1]} (${countLabel}):`;
  if (/^Join results:?$/i.test(header)) return `Here's what I found (${countLabel}):`;
  return `${header.replace(/:$/, '')} (${countLabel}):`;
}

function formatPipeDelimited(rawText) {
  const lines = rawText.split('\n').filter(l => l.trim() !== '');
  if (lines.length === 0) return rawText;

  const header = lines[0];
  const rows = lines.slice(1);

  if (rows.length === 0) return header;

  const formattedRows = rows.map((row, i) => {
    const fields = row
      .split(' | ')
      .map(f => `  - ${f.trim()}`)
      .join('\n');
    return `${i + 1}.\n${fields}`;
  });

  return `${friendlyHeader(header, rows.length)}\n\n${formattedRows.join('\n\n')}`;
}

// Formats the JSON schema object returned by getschema.
function formatSchema(rawJson) {
  let schema;
  try {
    schema = JSON.parse(rawJson);
  } catch {
    return rawJson;
  }

  const tableNames = Object.keys(schema);
  if (tableNames.length === 0) return "No tables found in the database.";

  const sections = tableNames.map(table => {
    const columns = schema[table]
      .map(col => `  - ${col.column} (${col.type})`)
      .join('\n');
    return `${table}:\n${columns}`;
  });

  return `Database schema (${tableNames.length} tables):\n\n${sections.join('\n\n')}`;
}

// Formats the JSON row array returned by limitrows.
function formatRows(rawJson) {
  let rows;
  try {
    rows = JSON.parse(rawJson);
  } catch {
    return rawJson;
  }

  if (!Array.isArray(rows) || rows.length === 0) {
    return "No rows found.";
  }

  const formattedRows = rows.map((row, i) => {
    const fields = Object.entries(row)
      .map(([key, value]) => `  - ${key}: ${value}`)
      .join('\n');
    return `${i + 1}.\n${fields}`;
  });

  return `Here are the ${rows.length} result${rows.length === 1 ? '' : 's'}:\n\n${formattedRows.join('\n\n')}`;
}

// Entry point: routes each tool's raw result to the right formatter.
// Falls back to returning the raw text unchanged for anything else.
export function formatRawResult(toolName, rawResult) {
  switch (toolName) {
    case 'dynamicselect':
    case 'dynamicjoin':
      return formatPipeDelimited(rawResult);
    case 'getschema':
      return formatSchema(rawResult);
    case 'limitrows':
      return formatRows(rawResult);
    default:
      return rawResult;
  }
}

// Tools whose output should bypass the LLM summarizer entirely.
// Everything else (e.g. dynamicaggregate, inserts/updates/deletes with
// short confirmations) still goes through the summarizer, since those
// results are short and benefit from natural-language phrasing.
export const RAW_DISPLAY_TOOLS = ['dynamicselect', 'dynamicjoin', 'limitrows', 'getschema'];