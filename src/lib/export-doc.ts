export type ExportTable = { heading?: string; columns: string[]; rows: (string | number)[][] };
export type ExportDoc = { title: string; subtitle?: string; tables: ExportTable[] };

const esc = (v: unknown) => String(v ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

export function exportHtml(doc: ExportDoc) {
  const tables = doc.tables.map(t => `${t.heading ? `<h2>${esc(t.heading)}</h2>` : ""}<table><thead><tr>${t.columns.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${t.rows.length ? t.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("") : `<tr><td colspan="${t.columns.length}">No records</td></tr>`}</tbody></table>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(doc.title)}</title><style>
body{font-family:Arial,sans-serif;color:#111;margin:24px}h1{font-size:20px;margin:0}p.sub{color:#555;font-size:12px;margin:4px 0 16px}
h2{font-size:15px;margin:18px 0 6px}table{border-collapse:collapse;width:100%;font-size:12px}th,td{border:1px solid #999;padding:6px;text-align:left}
th{background:#eee}tr{break-inside:avoid}@page{size:A4;margin:12mm}</style></head><body>
<h1>${esc(doc.title)}</h1><p class="sub">${doc.subtitle ? esc(doc.subtitle) + " · " : ""}EduNexus · Generated ${esc(new Date().toLocaleString("en-IN"))}</p>${tables}</body></html>`;
}

const fileName = (t: string) => t.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "export";

export function exportWord(doc: ExportDoc) {
  const blob = new Blob(["\ufeff", exportHtml(doc)], { type: "application/msword" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `${fileName(doc.title)}.doc`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function exportPdf(doc: ExportDoc) {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.write(exportHtml(doc) + "<script>window.onload=()=>{window.print()}<\/script>");
  w.document.close();
  return true;
}
