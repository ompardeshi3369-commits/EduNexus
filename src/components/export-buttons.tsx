import { FileDown, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { exportPdf, exportWord, type ExportDoc } from "@/lib/export-doc";

export function ExportButtons({ build, disabled }: { build: () => ExportDoc; disabled?: boolean }) {
  return <div className="flex flex-wrap gap-2">
    <Button type="button" size="sm" variant="outline" disabled={disabled} onClick={() => { if (!exportPdf(build())) window.alert("Please allow pop-ups to save as PDF."); }}><FileDown className="h-4 w-4" /> PDF</Button>
    <Button type="button" size="sm" variant="outline" disabled={disabled} onClick={() => exportWord(build())}><FileText className="h-4 w-4" /> Word</Button>
  </div>;
}
