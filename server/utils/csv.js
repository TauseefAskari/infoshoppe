function escapeCsv(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export function sendCsv(res, filename, headers, rows) {
  const content = [
    headers.map((header) => escapeCsv(header.label)).join(','),
    ...rows.map((row) => headers.map((header) => escapeCsv(header.value(row))).join(',')),
  ].join('\r\n');
  return res.type('text/csv').attachment(filename).send(content);
}
