import { ic } from "../dibujos/guaguas";
import { $, ls } from "../util";
import { E } from "../estado";
import { gananciaGeneral, sfx } from "../sonido/audio";
import { bgmOk, bgmVol, gananciaMusica, musStart, musStop } from "../sonido/musica";

export const snd = document.createElement("div");
snd.id = "snd";
snd.innerHTML = `<div id="volp" hidden role="dialog" aria-label="Sonido">
 <div class="vrow"><span class="vl">Efectos</span><input id="vol" type="range" min="0" max="100" step="5" aria-label="Volumen de los efectos"><b id="volv"></b></div>
 <div class="vrow"><button id="mtog" aria-label="Música"></button><span class="vl">Música<small id="mname"></small></span><input id="mvol" type="range" min="0" max="100" step="5" aria-label="Volumen de la música"><b id="mvolv"></b></div>
 <button id="vmute"></button></div><button id="mute" aria-label="Sonido" aria-expanded="false"></button>`;
document.body.append(snd);
export const mb = $("#mute");
export const vp = $("#volp");
export const vr = $("#vol");
export const vv = $("#volv");
export const vm = $("#vmute");
export const mt = $("#mtog");
export const mr = $("#mvol");
export const mv = $("#mvolv");
export const icon = () =>
  ic(E.muted || (!E.volumen && !(E.musicaActiva && E.volumenMusica)) ? "v0" : E.volumen < 0.5 ? "v1" : "v2");
export const pintaVolumen = () => {
  mb.innerHTML = icon();
  vm.textContent = E.muted ? "Activar sonido" : "Silenciar todo";
  vr.value = String(Math.round(E.volumen * 100));
  vv.textContent = Math.round(E.volumen * 100) + " %";
  mr.value = String(Math.round(E.volumenMusica * 100));
  mv.textContent = E.musicaActiva ? Math.round(E.volumenMusica * 100) + " %" : "Apagada";
  mt.innerHTML = ic(E.musicaActiva ? "pausa" : "nota");
  mt.setAttribute("aria-label", E.musicaActiva ? "Parar la música" : "Poner música");
  vp.classList.toggle("mut", E.muted);
  mr.classList.toggle("off", !E.musicaActiva);
  if (gananciaGeneral) gananciaGeneral.gain.value = E.muted ? 0 : E.volumen * E.volumen;
  if (gananciaMusica)
    gananciaMusica.gain.value = E.muted || !E.musicaActiva ? 0 : E.volumenMusica * E.volumenMusica * 0.7;
  bgmVol();
  $("#mname").textContent = bgmOk === false ? "Bucle de timple" : "Viento de la Isla";
};
mb.onclick = (e) => {
  e.stopPropagation();
  vp.hidden = !vp.hidden;
  mb.setAttribute("aria-expanded", String(!vp.hidden));
};
vm.onclick = () => {
  E.muted = !E.muted;
  ls.set("carrera.mute", E.muted);
  pintaVolumen();
  if (!E.muted) {
    if (E.musicaActiva) musStart();
    sfx.ok();
  }
};
export let lastPrev = 0;
vr.oninput = () => {
  E.volumen = +vr.value / 100;
  if (E.muted) {
    E.muted = false;
    ls.set("carrera.mute", false);
  }
  ls.set("carrera.vol", E.volumen);
  pintaVolumen();
  const t = Date.now();
  if (E.volumen && t - lastPrev > 150) {
    lastPrev = t;
    sfx.tick();
  }
};
mt.onclick = () => {
  E.musicaActiva = !E.musicaActiva;
  ls.set("carrera.muson", E.musicaActiva);
  if (E.musicaActiva) {
    if (E.muted) {
      E.muted = false;
      ls.set("carrera.mute", false);
    }
    if (!E.volumenMusica) E.volumenMusica = 0.5;
    musStart();
  } else musStop();
  pintaVolumen();
};
mr.oninput = () => {
  E.volumenMusica = +mr.value / 100;
  ls.set("carrera.mvol", E.volumenMusica);
  if (!E.musicaActiva && E.volumenMusica) {
    E.musicaActiva = true;
    ls.set("carrera.muson", true);
    musStart();
  }
  if (E.muted) {
    E.muted = false;
    ls.set("carrera.mute", false);
  }
  pintaVolumen();
};
addEventListener("pointerdown", (e) => {
  if (!vp.hidden && !snd.contains(e.target as Node)) {
    vp.hidden = true;
    mb.setAttribute("aria-expanded", "false");
  }
});
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !vp.hidden) {
    vp.hidden = true;
    mb.setAttribute("aria-expanded", "false");
    mb.focus();
  }
});
