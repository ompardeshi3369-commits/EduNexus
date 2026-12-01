import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, CheckCircle2, RotateCcw, Save, Sparkles, UserX, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ExportButtons } from "@/components/export-buttons";
import { MCA_DIVISION_CLASSES } from "@/lib/mca-rosters";
import { MCA_ATTENDANCE_SUBJECTS } from "@/lib/attendance-subjects";
import { parseMark } from "@/lib/marks";
import { saveMarksToMongo } from "@/lib/mongo-api";

const DIVS = ["A", "B", "C", "D"] as const;
const rosterFor = (d: string) =>
  MCA_DIVISION_CLASSES.find((c) => c.id === `mca1-div-${d.toLowerCase()}`)?.students ?? [];

export function MarkEntry({ facultyId }: { facultyId: string }) {
  const qc = useQueryClient();
  const [division, setDivision] = useState<string>("A");
  const [subject, setSubject] = useState(MCA_ATTENDANCE_SUBJECTS[0]?.name ?? "");
  const [testName, setTestName] = useState("Unit Test 1");
  const [max, setMax] = useState("25");
  const [values, setValues] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  const roster = rosterFor(division);
  const maxNum = Number(max);
  const key = ["test-marks", facultyId, division, subject, testName.trim()];

  const saved = useQuery({
    queryKey: key,
    enabled: !!testName.trim() && !!subject,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("test_marks")
        .select("roll_no, marks, max_marks")
        .eq("faculty_id", facultyId)
        .eq("division", division)
        .eq("subject", subject)
        .eq("test_name", testName.trim());
      if (error) {
        console.warn("Could not load marks from Supabase:", error.message);
        return [];
      }
      return data ?? [];
    },
  });

  // When saved data changes or division changes, cleanly sync values
  useEffect(() => {
    if (saved.data) {
      const rows = saved.data;
      if (rows.length > 0) {
        setValues(Object.fromEntries(rows.map((r) => [r.roll_no, r.marks === null ? "" : String(r.marks)])));
        if (rows[0]?.max_marks) setMax(String(rows[0].max_marks));
        setMsg(`Loaded ${rows.length} existing marks for Division ${division}.`);
      } else {
        setValues({});
      }
    }
  }, [saved.data, division]);

  const errors = useMemo(
    () =>
      Object.fromEntries(
        roster.map((s) => {
          const r = parseMark(values[s.rollNo] ?? "", maxNum || 0);
          return [s.rollNo, r.ok ? "" : r.error];
        })
      ),
    [roster, values, maxNum]
  );
  const hasErrors = Object.values(errors).some(Boolean);

  const save = useMutation({
    mutationFn: async () => {
      if (!(maxNum > 0 && maxNum <= 1000)) throw new Error("Enter maximum marks between 1 and 1000.");
      if (!testName.trim()) throw new Error("Enter a test name.");
      if (hasErrors) throw new Error("Fix the highlighted marks first.");

      const rows = roster.map((s) => {
        const r = parseMark(values[s.rollNo] ?? "", maxNum);
        return {
          faculty_id: facultyId,
          division,
          subject,
          test_name: testName.trim().slice(0, 100),
          max_marks: maxNum,
          roll_no: s.rollNo,
          student_name: s.name,
          marks: r.ok ? r.value : null,
        };
      });

      const { error } = await supabase
        .from("test_marks")
        .upsert(rows, { onConflict: "faculty_id,division,subject,test_name,roll_no" });

      if (error) {
        console.error("Supabase marks error:", error);
        throw new Error(error.message || "Could not save marks in Supabase.");
      }

      // Sync to MongoDB Atlas in the background
      void saveMarksToMongo({
        division,
        subject,
        test_name: testName.trim(),
        max_marks: maxNum,
        marks: rows.map((r) => ({
          roll_no: r.roll_no,
          student_name: r.student_name,
          marks: r.marks,
        })),
      });
    },
    onSuccess: () => {
      setMsg(`Saved marks for ${roster.length} students in Division ${division} (Supabase & MongoDB Atlas synced).`);
      void qc.invalidateQueries({ queryKey: key });
    },
    onError: (e) => setMsg(e.message),
  });

  const entered = roster.filter((s) => (values[s.rollNo] ?? "").trim()).length;
  const absents = roster.filter((s) => (values[s.rollNo] ?? "").trim().toUpperCase() === "AB" || (values[s.rollNo] ?? "").trim() === "0").length;

  const markEmptyAsAbsent = () => {
    setValues((prev) => {
      const next = { ...prev };
      for (const s of roster) {
        if (!next[s.rollNo]?.trim()) {
          next[s.rollNo] = "AB";
        }
      }
      return next;
    });
    setMsg("Marked all empty entries as Absent (AB).");
  };

  const clearAllMarks = () => {
    if (window.confirm(`Clear all entered marks for Division ${division}?`)) {
      setValues({});
      setMsg(`Cleared marks inputs for Division ${division}.`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Enter" || e.key === "ArrowDown") {
      e.preventDefault();
      const nextInput = document.querySelector<HTMLInputElement>(`input[data-student-index="${index + 1}"]`);
      if (nextInput) {
        nextInput.focus();
        nextInput.select();
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prevInput = document.querySelector<HTMLInputElement>(`input[data-student-index="${index - 1}"]`);
      if (prevInput) {
        prevInput.focus();
        prevInput.select();
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* Division Selector Tabs */}
      <div className="apple-glass rounded-2xl p-4">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" /> Select Division
          </p>
          <span className="text-xs text-muted-foreground">
            MCA-I · 2026-27 (268 official students)
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {DIVS.map((d) => {
            const count = rosterFor(d).length;
            const isSelected = division === d;
            return (
              <button
                key={d}
                type="button"
                onClick={() => {
                  if (division !== d) {
                    setDivision(d);
                    setValues({});
                    setMsg("");
                  }
                }}
                className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${
                  isSelected
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25 scale-[1.02]"
                    : "bg-background/50 hover:bg-primary/10 hover:border-primary/40 border border-border/50 text-foreground"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={`flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold ${
                    isSelected ? "bg-primary-foreground text-primary" : "bg-primary/10 text-primary"
                  }`}>
                    {d}
                  </span>
                  <span>Division {d}</span>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-normal ${
                    isSelected ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {count} students
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Test & Subject Settings */}
      <div className="apple-glass grid gap-3 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm font-medium">
          Division
          <select
            value={division}
            onChange={(e) => {
              setDivision(e.target.value);
              setValues({});
              setMsg("");
            }}
            className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
          >
            {DIVS.map((d) => (
              <option key={d} value={d}>
                Division {d} ({rosterFor(d).length} students)
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Subject
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
          >
            {MCA_ATTENDANCE_SUBJECTS.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Test name
          <Input
            value={testName}
            maxLength={100}
            onChange={(e) => setTestName(e.target.value)}
            className="mt-1"
          />
        </label>
        <label className="text-sm font-medium">
          Maximum marks
          <Input
            inputMode="decimal"
            value={max}
            onChange={(e) => setMax(e.target.value)}
            className="mt-1"
          />
        </label>
      </div>

      {/* Actions and Stats Bar */}
      <div className="apple-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-medium">
            <span className="font-semibold text-primary">{entered}</span> of {roster.length} entered
          </div>
          {absents > 0 && (
            <div className="rounded-xl border border-border bg-background/50 px-3 py-1.5 text-xs text-muted-foreground">
              <span className="font-semibold text-destructive">{absents}</span> absent (AB)
            </div>
          )}
          <span className="text-xs text-muted-foreground">
            Tip: Press <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">Enter</kbd> to jump to the next student · type <kbd className="rounded border bg-muted px-1 font-mono text-[10px]">AB</kbd> for absent
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            type="button"
            onClick={markEmptyAsAbsent}
            title="Fill all blank entries with AB"
            className="text-xs"
          >
            <UserX className="h-3.5 w-3.5 mr-1" />
            Mark empty as AB
          </Button>

          <Button
            size="sm"
            variant="ghost"
            type="button"
            onClick={clearAllMarks}
            title="Clear all inputs"
            className="text-xs text-muted-foreground hover:text-destructive"
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1" />
            Clear
          </Button>

          <ExportButtons
            build={() => ({
              title: `${subject} — ${testName}`,
              subtitle: `MCA-I Division ${division} · Out of ${max}`,
              tables: [
                {
                  columns: ["Roll No", "Name", "Marks"],
                  rows: roster.map((s) => [s.rollNo, s.name, values[s.rollNo] ?? ""]),
                },
              ],
            })}
          />

          <Button
            size="sm"
            onClick={() => save.mutate()}
            disabled={save.isPending || hasErrors}
            className="shadow-sm"
          >
            <Save className="h-4 w-4 mr-1.5" />
            {save.isPending ? "Saving…" : "Save marks"}
          </Button>
        </div>
      </div>

      {msg && (
        <div
          role="status"
          className={`apple-glass flex items-center gap-2 rounded-xl p-3 text-sm ${
            msg.toLowerCase().includes("could not") || msg.toLowerCase().includes("error")
              ? "border border-destructive/40 text-destructive bg-destructive/5"
              : "border border-primary/30 text-primary bg-primary/5"
          }`}
        >
          {msg.toLowerCase().includes("could not") || msg.toLowerCase().includes("error") ? (
            <RotateCcw className="h-4 w-4 shrink-0 text-destructive" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
          )}
          <span>{msg}</span>
        </div>
      )}

      {/* Roster Table */}
      <div className="apple-glass overflow-hidden rounded-2xl">
        <div className="border-b border-border/50 bg-background/30 px-4 py-3 flex items-center justify-between">
          <p className="text-sm font-semibold">
            Division {division} Student Roster ({roster.length} students)
          </p>
          <span className="text-xs text-muted-foreground">
            Out of {max} marks
          </span>
        </div>

        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-background/95 backdrop-blur-md z-10">
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="p-3 w-12">#</th>
                <th className="p-3 w-32">Roll No</th>
                <th className="p-3">Student Name</th>
                <th className="p-3 w-36 text-right">Marks / {max}</th>
              </tr>
            </thead>
            <tbody>
              {roster.map((s, i) => {
                const isEntered = (values[s.rollNo] ?? "").trim().length > 0;
                const isAbsent =
                  (values[s.rollNo] ?? "").trim().toUpperCase() === "AB" ||
                  (values[s.rollNo] ?? "").trim() === "0";
                return (
                  <tr
                    key={s.rollNo}
                    className={`border-b border-border/30 last:border-0 transition-colors ${
                      isEntered ? "bg-primary/[0.02]" : ""
                    } hover:bg-muted/40`}
                  >
                    <td className="p-3 text-muted-foreground text-xs">{i + 1}</td>
                    <td className="p-3 font-mono text-xs font-medium text-foreground/80">
                      {s.rollNo}
                    </td>
                    <td className="p-3">
                      <span className="font-medium">{s.name}</span>
                    </td>
                    <td className="p-2 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <Input
                          aria-label={`Marks for ${s.rollNo} - ${s.name}`}
                          data-student-index={i}
                          inputMode="decimal"
                          placeholder="—"
                          className={`h-9 w-24 text-right font-mono text-sm ${
                            errors[s.rollNo]
                              ? "border-destructive focus-visible:ring-destructive"
                              : isAbsent
                              ? "border-amber-500/50 bg-amber-500/10 text-amber-500 font-bold"
                              : isEntered
                              ? "border-primary/40 bg-primary/5 font-semibold text-primary"
                              : ""
                          }`}
                          value={values[s.rollNo] ?? ""}
                          onChange={(e) =>
                            setValues((v) => ({ ...v, [s.rollNo]: e.target.value }))
                          }
                          onKeyDown={(e) => handleKeyDown(e, i)}
                        />
                      </div>
                      {errors[s.rollNo] && (
                        <p className="mt-1 text-[11px] text-destructive text-right font-medium">
                          {errors[s.rollNo]}
                        </p>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
