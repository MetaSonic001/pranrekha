"use client";

import { Clock, Loader2, Phone, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { LifelineStepper, Wordmark } from "@/components/pr";
import { api, trackSocket, type TrackView } from "@/lib/api";
import { useAreaTheme } from "@/lib/theme";

export default function TrackPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  useAreaTheme("public");
  const [v, setV] = useState<TrackView | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loadedAt, setLoadedAt] = useState(Date.now());
  const [now, setNow] = useState(Date.now());

  const load = useCallback(async () => {
    try {
      setV(await api<TrackView>(`/track/${encodeURIComponent(token)}`, { auth: false }));
      setLoadedAt(Date.now());
      setErr(null);
    } catch (e) {
      setErr((e as Error).message);
    }
  }, [token]);

  useEffect(() => {
    void load();
    const poll = setInterval(load, 20000);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    const s = trackSocket(token);
    s.on("track:changed", () => void load());
    return () => {
      clearInterval(poll);
      clearInterval(tick);
      s.disconnect();
    };
  }, [token, load]);

  const eta = v?.eta_s != null ? Math.max(0, v.eta_s - Math.round((now - loadedAt) / 1000)) : null;
  const done = v?.steps.at(-1)?.at;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#fff4ee] to-background">
      <header className="mx-auto flex max-w-md items-center justify-between px-4 py-4">
        <Link href="/" aria-label="PranRekha home">
          <Wordmark sub={false} />
        </Link>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <ShieldCheck className="size-3.5 text-ok" /> Confirmed updates only
        </span>
      </header>
      <main className="mx-auto max-w-md space-y-4 px-4 pb-16">
        {err && !v ? (
          <div className="rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
            <p className="font-medium">This link is not valid or has expired.</p>
            <p className="mt-1 text-sm text-muted-foreground">For help, call 112.</p>
          </div>
        ) : !v ? (
          <div className="flex items-center justify-center gap-2 py-20 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" /> Loading status…
          </div>
        ) : (
          <>
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <div className="text-xs text-muted-foreground">Emergency reference</div>
              <div className="font-mono text-lg font-semibold">{v.ref}</div>
              {v.cancelled ? (
                <p className="mt-3 rounded-xl bg-muted p-3 text-sm">This SOS was cancelled by the sender.</p>
              ) : eta != null && !done ? (
                <div className="mt-4 flex items-center gap-3 rounded-xl bg-info/10 p-3">
                  <Clock className="size-6 text-info" />
                  <div>
                    <div className="text-2xl font-semibold tabular">~{Math.max(1, Math.ceil(eta / 60))} min</div>
                    <div className="text-xs text-muted-foreground">{v.status === "dispatched" ? "until the ambulance reaches the scene" : "until arrival at the hospital"}</div>
                  </div>
                </div>
              ) : null}
            </div>
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <LifelineStepper steps={v.steps} cancelled={v.cancelled} />
            </div>
            <p className="px-1 text-xs leading-relaxed text-muted-foreground">
              Shared by the person who raised the SOS. It shows only steps that the ambulance service or hospital has confirmed. It never shows medical details. Last updated {new Date(v.updated_at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}.
            </p>
            <a href="tel:112" className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card p-3 text-sm font-medium">
              <Phone className="size-4" /> Call 112
            </a>
          </>
        )}
      </main>
    </div>
  );
}
