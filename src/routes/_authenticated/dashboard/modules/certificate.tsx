import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Award, X } from "lucide-react";
import { ModulePage } from "@/components/module-page";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_authenticated/dashboard/modules/certificate")({
  head: () => pageHead("Certificate", "Request bonafide and other certificates and track their status in EduNexus."),
  component: CertificatePage,
});

const CERTS = ["Bonafide", "Transfer Certificate", "Character Certificate", "Fee Structure", "Migration Certificate"];
const REASONS = ["Bus Pass", "Railway Concession", "Scholarship", "Bank Loan", "Passport", "Other"];

type Req = { date: string; cert: string; status: string; authority: string; remark: string; reason: string };

function CertificatePage() {
  const [cert, setCert] = useState("");
  const [reason, setReason] = useState("");
  const [rows, setRows] = useState<Req[]>([]);

  function request() {
    if (!cert || !reason) return;
    const date = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).replace(/ /g, "-");
    setRows([...rows, { date, cert, status: "In process", authority: "Student Section", remark: reason, reason }]);
    setCert("");
    setReason("");
  }

  return (
    <ModulePage title="Certificate" subtitle="Request bonafide and other documents" icon={Award}>
      <div className="glass-strong space-y-4 rounded-3xl p-6">
        <p className="text-center text-sm font-bold text-destructive">
          NOTE: For any type of certificate, students have to apply 2–3 working days before.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">Select certificate</span>
            <select value={cert} onChange={(e) => setCert(e.target.value)} className="auth-input">
              <option value="">Select…</option>
              {CERTS.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">Select reason</span>
            <select value={reason} onChange={(e) => setReason(e.target.value)} className="auth-input">
              <option value="">Select…</option>
              {REASONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </label>
        </div>
        <div className="flex justify-center">
          <button
            type="button"
            onClick={request}
            disabled={!cert || !reason}
            className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-110 disabled:opacity-50"
          >
            Request
          </button>
        </div>
      </div>

      <div className="glass-strong overflow-hidden rounded-3xl">
        <h2 className="border-b border-border px-6 py-4 font-display text-lg font-semibold">Requested Document List</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                {["Sr.No", "Application Date", "Certificate Name", "Status", "Authority", "Remark", "Reason", "Download", "Cancel"].map((h) => (
                  <th key={h} className="whitespace-nowrap px-4 py-3 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-muted-foreground">No requests yet.</td></tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i} className="border-t border-border">
                    <td className="px-4 py-3">{i + 1}</td>
                    <td className="whitespace-nowrap px-4 py-3">{r.date}</td>
                    <td className="px-4 py-3">{r.cert}</td>
                    <td className="px-4 py-3 font-semibold text-primary">{r.status}</td>
                    <td className="px-4 py-3">{r.authority}</td>
                    <td className="px-4 py-3">{r.remark}</td>
                    <td className="px-4 py-3">{r.reason}</td>
                    <td className="px-4 py-3">—</td>
                    <td className="px-4 py-3">
                      <button type="button" aria-label="Cancel request" onClick={() => setRows(rows.filter((_, j) => j !== i))} className="text-destructive">
                        <X className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </ModulePage>
  );
}
