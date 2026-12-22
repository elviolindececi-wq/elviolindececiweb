// Catálogo de temas de Ceci: momentos, reproductor mínimo y coincidencias por título.
import { sb, esc } from "./pwe-core.js?v=11";

export const LIB_MOMENTS = { entrada: "Entradas", anillos: "Anillos", firma: "Firma de libro", salida: "Salida", aleluya: "Aleluya", comunion: "Comunión", ambientacion: "Ambientación" };

// Qué grupo del catálogo corresponde a cada momento de la boda.
export function groupsFor(key) {
  if (!key) return [];
  if (key.startsWith("entrada_")) return ["entrada"];
  if (key === "ceremonia_religiosa" || key === "ceremonia_civil") return ["anillos", "firma"];
  if (key === "salida_novios") return ["salida"];
  if (key === "aleluya") return ["aleluya"];
  if (key === "comunion") return ["comunion"];
  if (["previa", "cocktail", "cena"].includes(key)) return ["ambientacion", "entrada", "firma"];
  return [];
}

export const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

let cache = null;
export async function loadLibrary() {
  if (cache) return cache;
  const { data, error } = await sb.from("pwe_library").select("*").order("sort").order("title");
  cache = error ? [] : data;
  return cache;
}
export function clearLibraryCache() { cache = null; }

export function findInLibrary(lib, title) {
  const t = norm(title); if (!t) return null;
  return lib.find((x) => x.audio_url && norm(x.title) === t) || lib.find((x) => x.audio_url && (t.includes(norm(x.title)) || norm(x.title).includes(t)) && Math.min(t.length, norm(x.title).length) >= 5) || null;
}

const PLAY = `<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5v9l7.5-4.5z" fill="currentColor"/></svg>`;
const PAUSE = `<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5h2.2v9H3zM6.8 1.5H9v9H6.8z" fill="currentColor"/></svg>`;
export const playBtn = (url, title) => `<button type="button" class="lib-play" data-audio="${esc(url)}" aria-label="Escuchar ${esc(title)} en violín" aria-pressed="false">${PLAY}</button>`;

// Un solo audio a la vez para toda la página.
let audio = null, current = null;
export function bindPlayers(root) {
  root.querySelectorAll(".lib-play").forEach((b) => {
    if (b.dataset.bound) return; b.dataset.bound = 1;
    b.onclick = () => {
      if (current === b && audio && !audio.paused) { audio.pause(); return; }
      if (!audio) {
        audio = new Audio(); audio.preload = "none";
        const set = (on) => { if (current) { current.innerHTML = on ? PAUSE : PLAY; current.setAttribute("aria-pressed", on ? "true" : "false"); current.classList.toggle("on", on); } };
        audio.onplay = () => set(true); audio.onpause = () => set(false); audio.onended = () => set(false);
        audio.onerror = () => { set(false); if (current) current.title = "No se pudo reproducir"; };
      }
      if (current && current !== b) { current.innerHTML = PLAY; current.setAttribute("aria-pressed", "false"); current.classList.remove("on"); }
      current = b;
      if (audio.src !== b.dataset.audio) audio.src = b.dataset.audio;
      audio.play().catch(() => {});
    };
  });
}
