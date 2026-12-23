import { E, hostNow } from "../estado";

/* eventos */
/* ritmo del fondo ----------
   Nubes, barcos o palmeras se mueven muy despacio: refrescar la pantalla 60 o 120 veces por segundo por ellos es tirar batería.
   Durante la partida avanzan juntos: lo rápido a 20 pasos por segundo y lo lento a 10. En la portada van a todo ritmo, salvo que lleve un rato quieta. */
export const ambiente = { L: new Set<Animation>(), on: false, t: 0, scan: 0, idle: 0, n: 0 };
export const FAST = ".gulls,.shoot,.wnd,.hop,.crawl,.brk,.fl,.bdy,.whr,.flg";
export const ambWant = () =>
  !document.hidden &&
  !document.body.classList.contains("fin") &&
  (document.body.dataset.view === "room" ||
    (document.body.dataset.view === "home" && performance.now() - ambiente.idle > 20000));
export function ambScan(now: number) {
  ambiente.scan = now;
  const still = innerWidth <= 860 && document.body.dataset.view === "room";
  for (const a of document.getAnimations()) {
    const e = a.effect as KeyframeEffect,
      t = e?.target;
    if (
      ambiente.L.has(a) ||
      !t ||
      e.pseudoElement ||
      a.playState === "finished" ||
      e.getTiming().iterations !== Infinity
    )
      continue;
    const land = t.closest<HTMLElement>("#lnd");
    if (land && still) continue;
    if (land || t.closest<HTMLElement>("#fxl,.track,.ring,.podium,.dprev,.slot")) {
      if (!a._own) {
        a._own = 1;
        a.pause();
      }
      a._f = t.matches(FAST) || E.sala?.mod === "brisa";
      a._d = 0;
      ambiente.L.add(a);
    }
  }
}
export function ambTick() {
  const now = performance.now();
  if (!ambWant()) {
    if (ambiente.on) {
      ambiente.on = false;
      for (const a of ambiente.L) {
        a._own = 0;
        try {
          a.play();
        } catch {}
      }
      ambiente.L.clear();
    }
    return;
  }
  if (!ambiente.on) {
    ambiente.on = true;
    ambiente.t = now;
    ambiente.scan = 0;
  }
  const dt = Math.min(200, now - ambiente.t);
  ambiente.t = now;
  if (now - ambiente.scan > 900) ambScan(now);
  const half = ++ambiente.n % 2 === 0;
  for (const a of ambiente.L) {
    a._d += dt;
    if (!a._f && !half) continue;
    const t = (a.effect as KeyframeEffect)?.target;
    if (!t?.isConnected || a.playState === "idle") {
      ambiente.L.delete(a);
      continue;
    }
    a.currentTime = (Number(a.currentTime) || 0) + a._d;
    a._d = 0;
  }
  if (half && E.sala && E.view === "room") {
    const h = hostNow();
    document.querySelectorAll<HTMLElement>(".bar[data-en]").forEach((el) => {
      const st = +el.dataset.st,
        en = +el.dataset.en;
      (el.firstElementChild as HTMLElement).style.transform =
        `translateX(${((Math.max(0, Math.min(1, (en - h) / (en - st))) - 1) * 100).toFixed(2)}%)`;
    });
  }
}
setInterval(ambTick, 50);
for (const k of ["pointerdown", "pointermove", "keydown"])
  addEventListener(
    k,
    () => {
      ambiente.idle = performance.now();
      if (ambiente.on && document.body.dataset.view === "home") ambTick();
    },
    { passive: true },
  );
