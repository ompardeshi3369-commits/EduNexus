import { useEffect, useRef, useState } from "react";
import { Info, Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { UNSUPPORTED_VOICE, voiceErrorMessage } from "@/lib/voice-help";

type Recognition = { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };

function getRecognition(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  return (w["SpeechRecognition"] ?? w["webkitSpeechRecognition"] ?? null) as (new () => Recognition) | null;
}

function VoiceHelp() {
  return <Popover><PopoverTrigger asChild><Button type="button" size="icon" variant="ghost" className="h-8 w-8" aria-label="Voice help"><Info className="h-4 w-4" /></Button></PopoverTrigger>
    <PopoverContent className="w-72 space-y-2 text-xs leading-relaxed">
      <p className="font-semibold">Using voice</p>
      <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
        <li>Works in <b>Chrome</b> or <b>Edge</b> on a laptop or Android phone. It doesn't work on iPhone, Safari or Firefox.</li>
        <li>The first time, the browser asks to use the microphone. Choose <b>Allow</b>.</li>
        <li>If you blocked it, click the lock icon next to the web address and set Microphone to Allow.</li>
        <li>Needs internet. The mic turns off when you tap Stop or leave the page.</li>
        <li>Voice never saves anything by itself. Check the result, then save.</li>
        <li>No voice? Tick students or type as usual.</li>
      </ul>
    </PopoverContent></Popover>;
}

/** Mic toggle using the browser's speech recognition. Calls onText with each final phrase. */
export function VoiceButton({ onText, label = "Voice", stopLabel = "Stop", continuous = false, size = "sm" }: { onText: (text: string) => void; label?: string; stopLabel?: string; continuous?: boolean; size?: "sm" | "icon" }) {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [note, setNote] = useState("");
  const rec = useRef<Recognition | null>(null);
  const keep = useRef(false);
  const cb = useRef(onText); cb.current = onText;
  useEffect(() => { setSupported(!!getRecognition() && window.isSecureContext); return () => { keep.current = false; rec.current?.stop(); }; }, []);

  async function start() {
    const Ctor = getRecognition();
    if (!Ctor || !window.isSecureContext) { setNote(UNSUPPORTED_VOICE); return; }
    if (navigator.mediaDevices?.getUserMedia) {
      try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); s.getTracks().forEach(t => t.stop()); }
      catch (e) { setNote(voiceErrorMessage((e as DOMException).name === "NotFoundError" ? "audio-capture" : "not-allowed")); return; }
    }
    const r = new Ctor();
    r.lang = "en-IN"; r.continuous = continuous; r.interimResults = false;
    r.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) { const res = e.results[i]; if (res?.isFinal) { const t = res[0]?.transcript.trim(); if (t) cb.current(t); } } };
    r.onerror = e => { if (e.error === "no-speech" && keep.current) return; if (e.error !== "aborted") { keep.current = false; setNote(voiceErrorMessage(e.error)); } };
    r.onend = () => { if (keep.current) { try { r.start(); return; } catch { /* stopped */ } } setListening(false); };
    rec.current = r; keep.current = continuous; setNote("");
    try { r.start(); setListening(true); } catch { setNote(voiceErrorMessage("")); }
  }
  function stop() { keep.current = false; rec.current?.stop(); setListening(false); }

  const off = supported === false;
  return <span className="inline-flex max-w-xs flex-col items-start gap-1">
    <span className="inline-flex items-center gap-1">
      <Button type="button" size={size} variant={listening ? "default" : "outline"} aria-pressed={listening} aria-label={listening ? stopLabel : label} title={off ? UNSUPPORTED_VOICE : undefined} disabled={off} onClick={listening ? stop : start} className={listening ? "animate-pulse" : ""}>
        {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}{size !== "icon" && (listening ? stopLabel : label)}
      </Button>
      {size !== "icon" && <VoiceHelp />}
    </span>
    {listening && <span className="text-xs text-primary">Listening… speak clearly</span>}
    {(note || off) && <span role="alert" className="text-xs text-destructive">{note || UNSUPPORTED_VOICE}</span>}
  </span>;
}
