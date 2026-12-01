/** Rules for internal test marks entered by faculty. */
export type MarkRow = { subject: string; test_name: string; max_marks: number; marks: number | null; faculty_name: string };

/** Parses a typed mark: blank means not entered; otherwise 0..max with at most two decimals. */
export function parseMark(value: string, max: number): { ok: true; value: number | null } | { ok: false; error: string } {
  const t = value.trim();
  if (!t) return { ok: true, value: null };
  if (/^(ab|absent)$/i.test(t)) return { ok: true, value: 0 };
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return { ok: false, error: "Enter a number" };
  const n = Number(t);
  if (n > max) return { ok: false, error: `Max ${max}` };
  return { ok: true, value: n };
}

/** Totals only the tests that have a mark entered. */
export function marksTotals(rows: MarkRow[]) {
  const entered = rows.filter((r): r is MarkRow & { marks: number } => r.marks !== null);
  const scored = entered.reduce((a, r) => a + Number(r.marks), 0);
  const max = entered.reduce((a, r) => a + Number(r.max_marks), 0);
  return { scored, max, percent: max ? Math.round((scored / max) * 100) : 0, count: entered.length };
}
