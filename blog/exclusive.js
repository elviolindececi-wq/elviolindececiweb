// Guías exclusivas para las Novias de Ceci: el texto completo vive en la base privada
// y solo se muestra a las parejas que ingresaron en su espacio (o a Ceci).
import { createClient } from "../mi-boda/vendor/supabase-2.49.4.esm.js";

const lock = document.querySelector(".wj-lock[data-exclusive]");
if (lock) {
  const sb = createClient("https://otpuehfoxrlhjskncebz.supabase.co", "sb_publishable_lSkLpUm7iNYkW0iuf-8u2g_oCL1ya9t", {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: "pkce" },
  });
  (async () => {
    try {
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return;
      const { data, error } = await sb.from("pwe_articles").select("html").eq("slug", lock.dataset.exclusive).maybeSingle();
      if (error || !data) {
        lock.querySelector("h2").textContent = "Esta guía se abre cuando reservan su fecha con Ceci.";
        return;
      }
      const body = document.querySelector(".wj-body");
      body.innerHTML = `<p class="wj-exclusive-tag">Guía exclusiva · Novias de Ceci</p>` + data.html;
      try { window.gtag && window.gtag("event", "exclusive_article_read", { slug: lock.dataset.exclusive }); } catch (e) {}
    } catch (e) {}
  })();
}
