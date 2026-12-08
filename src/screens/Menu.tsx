/**
 * Menu screen — ADAPTED, not verbatim.
 * Original: docs/incoming/screens/Menu.tsx.orig
 *
 * The original was a TanStack Router file route for "/"
 * (createFileRoute + head meta). This repo uses react-router-dom
 * (see src/App.tsx), so the route wrapper and head meta were removed
 * and the component is exported as MenuScreen. Nothing else changed:
 * the save-file format (.baked.json), settings, flour-burst and
 * dust effects, and menu art import are all as supplied.
 * Menu art itself was NOT supplied — see src/assets/menu-ui.png.asset.json.
 */
import { useEffect, useRef, useState } from "react";
import menuArt from "@/assets/menu-ui.png.asset.json";
import {
  DEFAULT_SETTINGS,
  MENU_ITEMS,
  parseSaveFile,
  type MenuId,
  type SaveFile,
  type Settings,
} from "@/lib/menu-config";


function download(file: SaveFile) {
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${file.name.replace(/\s+/g, "-").toLowerCase() || "bake"}.baked.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

let ctx: AudioContext | null = null;
function blip(freq: number, vol: number) {
  if (vol <= 0) return;
  ctx ??= new AudioContext();
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = "triangle"; o.frequency.value = freq;
  g.gain.setValueAtTime((vol / 100) * 0.15, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
  o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.13);
}

type Burst = { id: number; x: number; y: number };
const DUST = Array.from({ length: 14 }, (_, i) => ({ left: (i * 37) % 100, delay: (i * 0.7) % 9, dur: 9 + (i % 5) * 2 }));

export default function MenuScreen() {
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [open, setOpen] = useState<MenuId | null>(null);
  const [status, setStatus] = useState("Pick an option to begin.");
  const [name, setName] = useState("My Bakery");
  const [current, setCurrent] = useState<SaveFile | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const createNew = () => {
    const file: SaveFile = { app: "baked", version: 1, name, createdAt: new Date().toISOString(), data: { settings } };
    setCurrent(file);
    setStatus(`New bake "${name}" started.`);
    setOpen(null);
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      const file = parseSaveFile(await f.text());
      setCurrent(file);
      setStatus(`Loaded "${file.name}".`);
      setOpen(null);
    } catch {
      setStatus("That file isn't a Baked save file.");
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="menu-intro relative w-full max-w-[1536px] overflow-hidden rounded-xl shadow-2xl" style={{ aspectRatio: "1536 / 1024" }}>
        <img src={menuArt.url} alt="Baked main menu on a flour-dusted bakery table" className="absolute inset-0 h-full w-full object-cover" fetchPriority="high" />
        <div className="lamp-flicker pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {DUST.map((d, i) => (
            <span key={i} className="dust-mote" style={{ left: `${d.left}%`, animationDelay: `${d.delay}s`, animationDuration: `${d.dur}s` }} />
          ))}
        </div>
        {bursts.map((b) => (
          <span key={b.id} className="pointer-events-none absolute" style={{ left: b.x, top: b.y }}>
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} className="flour-bit" style={{ ["--a" as string]: `${i * 36}deg` }} />
            ))}
          </span>
        ))}

        {MENU_ITEMS.map((item) => (
          <button
            key={item.id}
            onMouseEnter={() => blip(520, settings.sfx)}
            onFocus={() => blip(520, settings.sfx)}
            onClick={(e) => {
              blip(330, settings.sfx);
              const r = e.currentTarget.parentElement!.getBoundingClientRect();
              const b = { id: Date.now(), x: e.clientX - r.left, y: e.clientY - r.top };
              setBursts((v) => [...v, b]);
              setTimeout(() => setBursts((v) => v.filter((x) => x.id !== b.id)), 700);
              setTimeout(() => setOpen(item.id), 160);
            }}
            aria-label={item.label}
            title={item.hint}
            className="menu-plate group absolute rounded-md focus-visible:outline-2 focus-visible:outline-ring"
            style={{ left: `${item.box.left}%`, top: `${item.box.top}%`, width: `${item.box.width}%`, height: `${item.box.height}%` }}
          >
            <span className="pointer-events-none absolute left-full top-1/2 ml-3 -translate-y-1/2 whitespace-nowrap rounded bg-card/90 px-2 py-1 text-xs text-card-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              {item.hint}
            </span>
          </button>
        ))}

        <p className="absolute bottom-3 right-4 rounded bg-card/80 px-3 py-1 text-sm text-card-foreground" role="status">
          {current ? `Current: ${current.name} · ` : ""}{status}
        </p>

        {open && (
          <div className="fade-in absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-sm" onClick={() => setOpen(null)}>
            <div role="dialog" data-pop aria-label={open} className="w-[min(90%,420px)] rounded-xl border-2 border-border bg-card p-6 text-card-foreground shadow-2xl" onClick={(e) => e.stopPropagation()}>
              {open === "new" && (
                <>
                  <h2 className="font-display text-2xl">New Bake</h2>
                  <label className="mt-4 block text-sm">Bakery name
                    <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded border border-input bg-background px-3 py-2" />
                  </label>
                  <div className="mt-5 flex gap-2">
                    <button onClick={createNew} className="btn-primary">Start</button>
                    <button onClick={() => setOpen(null)} className="btn-ghost">Cancel</button>
                  </div>
                </>
              )}
              {open === "load" && (
                <>
                  <h2 className="font-display text-2xl">Load</h2>
                  <p className="mt-2 text-sm text-muted-foreground">Open a .baked.json file, or save the current one to share with other tools.</p>
                  <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
                  <div className="mt-5 flex flex-wrap gap-2">
                    <button onClick={() => fileRef.current?.click()} className="btn-primary">Open file…</button>
                    <button disabled={!current} onClick={() => current && download(current)} className="btn-ghost disabled:opacity-50">Save current</button>
                    <button onClick={() => setOpen(null)} className="btn-ghost">Close</button>
                  </div>
                </>
              )}
              {open === "settings" && (
                <>
                  <h2 className="font-display text-2xl">Settings</h2>
                  {(["music", "sfx"] as const).map((k) => (
                    <label key={k} className="mt-4 block text-sm">{k === "music" ? "Music" : "Sound effects"}: {settings[k]}
                      <input type="range" min={0} max={100} value={settings[k]} onChange={(e) => setSettings({ ...settings, [k]: Number(e.target.value) })} className="mt-1 w-full accent-primary" />
                    </label>
                  ))}
                  <label className="mt-4 flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={settings.flourDust} onChange={(e) => setSettings({ ...settings, flourDust: e.target.checked })} /> Lamp glow effect
                  </label>
                  <div className="mt-5"><button onClick={() => { setStatus("Settings saved."); setOpen(null); }} className="btn-primary">Done</button></div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
      {!settings.flourDust && <style>{`.lamp-flicker{display:none}`}</style>}
    </main>
  );
}
