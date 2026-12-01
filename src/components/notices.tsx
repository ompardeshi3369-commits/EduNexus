import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Megaphone, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export type Notice = { id: string; author_id: string; author_name: string; title: string; body: string; audience: string; created_at: string };
const SEEN_KEY = "edunexus-notices-seen";
const when = (d: string) => new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function useNotices(enabled = true) {
  return useQuery({
    queryKey: ["notices"], enabled,
    queryFn: async () => {
      const { data, error } = await supabase.from("notices").select("id, author_id, author_name, title, body, audience, created_at").order("created_at", { ascending: false }).limit(50);
      if (error) throw new Error("Could not load notices.");
      return data as Notice[];
    },
  });
}

/** Header bell for students: lists notices and counts ones newer than the last visit. */
export function NoticeBell() {
  const q = useNotices();
  const [seen, setSeen] = useState<string | null>(null);
  useEffect(() => { setSeen(window.localStorage.getItem(SEEN_KEY)); }, []);
  const list = q.data ?? [];
  const unread = list.filter(n => !seen || n.created_at > seen).length;
  function markSeen(open: boolean) {
    if (!open || !list[0]) return;
    window.localStorage.setItem(SEEN_KEY, list[0].created_at); setSeen(list[0].created_at);
  }
  return <Popover onOpenChange={markSeen}>
    <PopoverTrigger asChild>
      <button type="button" aria-label={unread ? `Notifications, ${unread} new` : "Notifications"} className="icon-tile relative flex h-10 w-10 items-center justify-center rounded-xl">
        <Bell className="h-5 w-5" />
        {unread > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">{unread}</span>}
      </button>
    </PopoverTrigger>
    <PopoverContent align="end" className="w-[min(22rem,calc(100vw-2rem))] p-0">
      <p className="border-b border-border px-4 py-3 font-display font-semibold">Notices</p>
      <div className="max-h-96 overflow-y-auto">
        {q.isLoading ? <p className="p-4 text-sm text-muted-foreground">Loading…</p>
          : q.isError ? <p className="p-4 text-sm text-destructive">Could not load notices.</p>
          : !list.length ? <p className="p-4 text-sm text-muted-foreground">No notices yet.</p>
          : list.map(n => <article key={n.id} className="border-b border-border/60 px-4 py-3 last:border-0">
            <p className="text-sm font-semibold">{n.title}</p>
            {n.body && <p className="mt-1 whitespace-pre-line text-xs text-muted-foreground">{n.body}</p>}
            <p className="mt-1.5 text-[11px] text-muted-foreground">{n.author_name || "Faculty"} · {n.audience === "ALL" ? "All divisions" : `Division ${n.audience}`} · {when(n.created_at)}</p>
          </article>)}
      </div>
    </PopoverContent>
  </Popover>;
}

/** Faculty/admin notice board: post to all or one division, remove own notices. */
export function NoticeBoard({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const q = useNotices();
  const [title, setTitle] = useState(""); const [body, setBody] = useState(""); const [audience, setAudience] = useState("ALL");
  const [error, setError] = useState("");
  const post = useMutation({
    mutationFn: async () => {
      if (!title.trim()) throw new Error("Enter a notice title.");
      const { error } = await supabase.from("notices").insert({ author_id: userId, title: title.trim().slice(0, 200), body: body.trim().slice(0, 3000), audience });
      if (error) throw new Error("Could not post the notice.");
    },
    onSuccess: () => { setTitle(""); setBody(""); setError(""); void qc.invalidateQueries({ queryKey: ["notices"] }); },
    onError: e => setError(e.message),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("notices").delete().eq("id", id); if (error) throw new Error("Could not remove."); },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["notices"] }),
  });
  return <div className="space-y-4">
    <form className="space-y-3" onSubmit={e => { e.preventDefault(); post.mutate(); }}>
      <Input aria-label="Notice title" placeholder="Notice title" maxLength={200} value={title} onChange={e => setTitle(e.target.value)} />
      <Textarea aria-label="Notice details" placeholder="Details (optional)" maxLength={3000} rows={3} value={body} onChange={e => setBody(e.target.value)} />
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Send to" value={audience} onChange={e => setAudience(e.target.value)} className="h-9 rounded-md border border-input bg-background px-3 text-sm">
          <option value="ALL">All divisions</option>{["A", "B", "C", "D"].map(d => <option key={d} value={d}>Division {d}</option>)}
        </select>
        <Button type="submit" size="sm" disabled={post.isPending}><Megaphone className="h-4 w-4" /> {post.isPending ? "Posting…" : "Post notice"}</Button>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
    </form>
    <ul className="divide-y divide-border">
      {(q.data ?? []).map(n => <li key={n.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-3">
        <div className="min-w-0"><p className="text-sm font-semibold">{n.title}</p>{n.body && <p className="mt-0.5 whitespace-pre-line text-xs text-muted-foreground">{n.body}</p>}<p className="mt-1 text-[11px] text-muted-foreground">{n.author_name || "Staff"} · {n.audience === "ALL" ? "All divisions" : `Division ${n.audience}`} · {when(n.created_at)}</p></div>
        {n.author_id === userId && <Button type="button" size="icon" variant="ghost" aria-label={`Remove ${n.title}`} onClick={() => remove.mutate(n.id)}><Trash2 className="h-4 w-4" /></Button>}
      </li>)}
      {q.data && !q.data.length && <li className="py-3 text-sm text-muted-foreground">No notices posted yet.</li>}
    </ul>
  </div>;
}
