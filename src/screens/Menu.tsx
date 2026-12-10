/**
 * Menu screen — the closed-garage title scene.
 *
 * Rebuilt 8 Dec 2026 (drawn-map pass). The supplied Menu was a
 * picture of a flour-dusted bakery table with invisible plate
 * buttons whose positions were placeholders (see
 * src/lib/menu-config.ts) and a stub image. The menu is now what
 * bible §11's opening flow says it is: the closed garage
 * exterior — the door with BAKED painted across it
 * (garage-title.webp) — and the door itself is the way in.
 *
 * Tapping the door plays the garage-door-open transition
 * (GarageDoorTransition — the same CSS roller-door lift from the
 * launch sequence) and lands in the Garage interior. New Bake /
 * Load / Settings are real visible buttons in the bar below the
 * door. The launch sequence (video → ext → logo) ends here; the
 * player opens the door. See docs/ARCHITECTURE.md ("Opening flow").
 *
 * The dialogs (New Bake / Load / Settings) are the supplied
 * ones, unchanged except that New Bake now resets the live store
 * to a fresh day 1 before naming the bakery — before this fix it
 * only set the name and kept whatever progress was saved.
 * The `.baked.json` download/upload is wired to the live store
 * (docs/OPEN-QUESTIONS.md #10, resolved 8 Dec 2026): "Save
 * current" downloads the live save, "Open file…" loads one back
 * in. A damaged or wrong-version file is refused with a message,
 * never half-loaded.
 */
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import GarageDoorTransition from "@/components/GarageDoorTransition";
import { asset } from "@/lib/asset";
import { setBakeryName } from "@/game/engine";
import { hasProgress, store } from "@/game/store";
import { gameMusic } from '../lib/game-music.ts';
import {
  exportSaveFile,
  loadSettings,
  parseSaveFile,
  saveSettings,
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
  const nav = useNavigate();
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [open, setOpen] = useState<MenuId | null>(null);
  const [status, setStatus] = useState("");
  const [name, setName] = useState("My Bakery");
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [musicBoost, setMusicBoost] = useState(() => gameMusic.isBoosted());
  const [doorOpening, setDoorOpening] = useState(false);
  const [newBakeOpening, setNewBakeOpening] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  // The live save, for the "save found" line. The door itself is
  // the way back in — new or continuing. Refreshed after a New
  // Bake or a file import so the line never goes stale.
  const [save, setSave] = useState(() => store.getState());

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousActiveElement =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusableSelector =
      'button:not([disabled]):not([hidden]), [href]:not([hidden]), input:not([disabled]):not([hidden]), select:not([disabled]):not([hidden]), textarea:not([disabled]):not([hidden]), [tabindex]:not([tabindex="-1"]):not([hidden])';
    const focusFirst = () => {
      const first = modalRef.current?.querySelector<HTMLElement>(focusableSelector);
      first?.focus();
    };
    focusFirst();

    const onTab = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const focusable = modalRef.current?.querySelectorAll<HTMLElement>(focusableSelector);
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onTab);
    return () => {
      window.removeEventListener("keydown", onTab);
      window.requestAnimationFrame(() => {
        if (previousActiveElement?.isConnected) previousActiveElement.focus();
      });
    };
  }, [open]);

  const flourBurst = (clientX: number, clientY: number) => {
    const r = mainRef.current?.getBoundingClientRect();
    if (!r) return;
    const b = { id: Date.now(), x: clientX - r.left, y: clientY - r.top };
    setBursts((v) => [...v, b]);
    setTimeout(() => setBursts((v) => v.filter((x) => x.id !== b.id)), 700);
  };

  // The door is the way in: tap it, the roller door lifts, and the
  // player lands in the Garage interior. Works by touch, click
  // and keyboard (it is a real button).
  const openDoor = (e: React.MouseEvent) => {
    blip(330, settings.sfx);
    flourBurst(e.clientX, e.clientY);
    setNewBakeOpening(false);
    setDoorOpening(true);
  };

  const createNew = () => {
    // A new bake starts fresh — day 1, bible kit, no scouted turf.
    store.reset();
    store.dispatch((g) => setBakeryName(g, name));
    const live = store.getState();
    setSave(live);
    setOpen(null);
    setNewBakeOpening(true);
    setDoorOpening(true);
  };

  const updateSettings = (next: Settings) => {
    setSettings(next);
    saveSettings(next);
    gameMusic.setVolume(next.music);
  };

  // Download the live save as a .baked.json file — the whole
  // bakery, same shape as the localStorage save.
  const downloadCurrent = () => {
    const file = exportSaveFile(store.getState(), settings);
    download(file);
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      const file = parseSaveFile(await f.text());
      const imported = store.importGameState(file.data.game);
      if (!imported.ok) {
        setStatus(imported.reason);
        return;
      }
      // The file carries the player's sound settings too.
      updateSettings(file.data.settings);
      setSave(store.getState());
      setOpen(null);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "That file isn't a Baked save file.");
    }
  };

  return (
    <main ref={mainRef} className="title-screen screen-frame relative overflow-hidden text-[#E8E6E3]">
      {/* The closed garage door — the whole screen is the way in. */}
      <button
        type="button"
        onClick={openDoor}
        onMouseEnter={() => blip(520, settings.sfx)}
        onFocus={() => blip(520, settings.sfx)}
        aria-label="Open the garage door — enter the game"
        className="absolute inset-0 block h-full w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-ring"
      >
        <img
          src={asset('/art/garage-title.webp')}
          alt=""
          // menu-door-img (src/index.css): letterboxed below a
          // ~1.14:1 viewport so the painted BAKED fits whole at
          // 360 px — object-cover cropped it to "AK" on phones.
          className="menu-door-img title-door-image h-full w-full"
          fetchPriority="high"
        />
        <span className="title-door-overlay pointer-events-none absolute inset-0" aria-hidden="true" />
      </button>

      {/* Lamp glow + flour dust, kept from the supplied menu. */}
      <div className="lamp-flicker pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {DUST.map((d, i) => (
          <span key={i} className="dust-mote" style={{ left: `${d.left}%`, animationDelay: `${d.delay}s`, animationDuration: `${d.dur}s` }} />
        ))}
      </div>
      <div className="pointer-events-none absolute inset-0 z-[5]" aria-hidden="true">
        {bursts.map((b) => (
          <span key={b.id} className="pointer-events-none absolute" style={{ left: b.x, top: b.y }}>
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} className="flour-bit" style={{ ["--a" as string]: `${i * 36}deg` }} />
            ))}
          </span>
        ))}
      </div>

      {/* Menu bar — real buttons, thumb height, safe-area aware. */}
      <div className="title-menu-bar absolute inset-x-0 bottom-0 z-10 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-10">
        {/* First-time cue: the door is the way in. It used to sit
            at a magic bottom-[11.5rem] over the door image, which
            collided with the bar whenever the status wrapped to
            2 lines and the Current: line appeared (9 Dec 2026
            mobile-format pass). As the bar's first child it rides
            above the bar whatever its height; gone once the door
            is opening. */}
        {!doorOpening && (
          <span
            className="tap-hint pointer-events-none mb-2 flex flex-col items-center gap-0.5 text-[#E8E6E3]"
            aria-hidden="true"
          >
            <span className="text-[10px] font-semibold tracking-[0.24em]">TAP TO OPEN</span>
            <svg width="18" height="10" viewBox="0 0 22 12" fill="none" aria-hidden="true">
              <path d="M2 2l9 8 9-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        )}
        <p className="title-status text-center font-serif-baked text-lg font-bold leading-tight text-[#E8E6E3]" role="status">
          {status ? status : `Day ${save.day} · ${save.bakeryName}`}
        </p>
        <div className="title-button-row mx-auto mt-3 flex max-w-md gap-2">
          <button
            type="button"
            onClick={() => { blip(330, settings.sfx); setOpen("new"); }}
            className="title-action btn-primary min-h-[52px] min-w-0 flex-1 px-2 text-base"
          >
            New Bake
          </button>
          <button
            type="button"
            onClick={() => { blip(330, settings.sfx); setOpen("load"); }}
            className="title-action btn-ghost min-h-[52px] min-w-0 flex-1 px-2 text-base"
          >
            Load
          </button>
          <button
            type="button"
            onClick={() => { blip(330, settings.sfx); setOpen("settings"); }}
            className="title-action btn-ghost min-h-[52px] min-w-0 flex-1 px-2 text-base"
          >
            Settings
          </button>
        </div>
      </div>

      {/* The door, lifting — with its rumble, unless the player
          has sound effects off. */}
      {doorOpening && (
        <GarageDoorTransition
          onDone={() => {
            const state = newBakeOpening
              ? { initialStation: 'oven', firstDayIntro: true }
              : !hasProgress(store.getState())
                ? { firstDayIntro: true }
                : undefined;
            nav('/garage', state ? { state } : undefined);
          }}
          muted={settings.sfx <= 0}
        />
      )}

      {open && (
        <div className="menu-modal-backdrop fade-in absolute inset-0 z-20 flex items-center justify-center p-4" onClick={() => setOpen(null)}>
          {/* 9 Dec 2026 mobile-format pass: the dialog had no
              max-height and the parent can't scroll, so on short /
              landscape viewports Done/Cancel could clip off-screen
              with no way to reach them. */}
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            data-pop
            aria-label={open}
            className="menu-modal max-h-[84dvh] w-[min(90%,420px)] overflow-y-auto rounded-xl border text-card-foreground shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {open === "new" && (
              <>
                <h2 className="font-display text-2xl">New Bake</h2>
                <p className="mt-2 text-sm text-muted-foreground">Starts over — your current bakery is wiped.</p>
                <label className="mt-3 block text-sm">Bakery name
                  <input value={name} onChange={(e) => setName(e.target.value)} className="menu-modal-input mt-1 min-h-[48px] w-full rounded-lg border px-3 py-2" />
                </label>
                <div className="mt-4 flex gap-2">
                  <button onClick={createNew} className="btn-primary min-w-0 flex-1">Start</button>
                  <button onClick={() => setOpen(null)} className="btn-ghost min-w-0 flex-1">Cancel</button>
                </div>
              </>
            )}
            {open === "load" && (
              <>
                <h2 className="font-display text-2xl">Load</h2>
                <p className="mt-2 text-sm text-muted-foreground">Opening a file replaces your current bakery.</p>
                <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
                <div className="mt-5 flex flex-wrap gap-2">
                  <button onClick={() => fileRef.current?.click()} className="btn-primary">Open file…</button>
                  <button onClick={downloadCurrent} className="btn-ghost">Save current</button>
                  <button onClick={() => setOpen(null)} className="btn-ghost">Close</button>
                </div>
              </>
            )}
            {open === "settings" && (
              <>
                <h2 className="font-display text-2xl">Settings</h2>
                <label className="mt-4 block text-sm">Music volume: {settings.music}%
                  <span className="mt-1 flex min-h-[44px] items-center">
                    <input type="range" min={0} max={100} value={settings.music} aria-label="Music volume" onChange={(e) => updateSettings({ ...settings, music: Number(e.target.value) })} className="w-full accent-primary" />
                  </span>
                </label>
                <div className="mt-2 flex min-h-[64px] items-center justify-between gap-3 rounded-xl border border-[var(--baked-border)] bg-black/15 px-3 py-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">Soundtrack boost</p>
                    <p className="text-xs text-muted-foreground">Louder music with a subtle tint for each song</p>
                  </div>
                  <button type="button" aria-pressed={musicBoost} onClick={() => {
                    const next = !musicBoost;
                    gameMusic.setBoosted(next);
                    setMusicBoost(next);
                  }} className={musicBoost ? "btn-primary" : "btn-ghost"}>{musicBoost ? "On" : "Off"}</button>
                </div>
                {(["sfx"] as const).map((k) => (
                  <label key={k} className="mt-4 block text-sm">Sound effects: {settings[k]}
                    {/* 9 Dec 2026 mobile-format pass: the native
                        range thumb is ~28 px — the 44 px row makes
                        it a real drag target. */}
                    <span className="mt-1 flex min-h-[44px] items-center">
                      <input type="range" min={0} max={100} value={settings[k]} onChange={(e) => updateSettings({ ...settings, [k]: Number(e.target.value) })} className="w-full accent-primary" />
                    </span>
                  </label>
                ))}
                <label className="mt-4 flex min-h-[44px] items-center gap-2 text-sm">
                  <input type="checkbox" checked={settings.haptics} onChange={(e) => updateSettings({ ...settings, haptics: e.target.checked })} className="size-6 shrink-0 accent-primary" /> Haptic feedback
                </label>
                <label className="mt-2 flex min-h-[44px] items-center gap-2 text-sm">
                  <input type="checkbox" checked={settings.flourDust} onChange={(e) => updateSettings({ ...settings, flourDust: e.target.checked })} className="size-6 shrink-0 accent-primary" /> Flour dust and lamp glow
                </label>
                <div className="mt-5"><button onClick={() => setOpen(null)} className="btn-primary">Done</button></div>
              </>
            )}
          </div>
        </div>
      )}
      {!settings.flourDust && <style>{`.lamp-flicker{display:none}`}</style>}
    </main>
  );
}
