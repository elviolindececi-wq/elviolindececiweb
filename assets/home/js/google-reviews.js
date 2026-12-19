// Reseñas reales de Google en la sección "Lo que dicen las parejas".
// Si el servicio no responde, quedan los testimonios de la página.
(function () {
  var API = "https://tu-boda-organizada.vercel.app/api/google-reviews";
  var grid = document.getElementById("t-grid"); if (!grid || !window.fetch) return;
  var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var stars = function (n) { var r = Math.round(n || 0), o = ""; for (var i = 1; i <= 5; i++) o += i <= r ? "★" : "☆"; return o; };
  var cut = function (t, n) { t = String(t).replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, t.lastIndexOf(" ", n)) + "…" : t; };
  fetch(API, { mode: "cors" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d || !d.reviews || !d.reviews.length) return;
    var list = d.reviews.slice(0, 4);
    grid.innerHTML = list.map(function (v) {
      var photo = v.authorPhoto ? '<img src="' + esc(v.authorPhoto) + '" alt="" width="36" height="36" loading="lazy" referrerpolicy="no-referrer">' : '<span class="g-ini" aria-hidden="true">' + esc(v.author.charAt(0)) + "</span>";
      var long = v.text.length > 260;
      return '<figure class="t-card g-card">' +
        '<div class="g-stars" aria-label="' + v.rating + ' de 5 estrellas">' + stars(v.rating) + "</div>" +
        "<blockquote>“" + esc(cut(v.text, 260)) + "”" + (long && v.uri ? ' <a class="g-more" href="' + esc(v.uri) + '" target="_blank" rel="noopener">Leer completa</a>' : "") + "</blockquote>" +
        '<figcaption class="g-author">' + photo + "<span>" + (v.authorUri ? '<a href="' + esc(v.authorUri) + '" target="_blank" rel="noopener nofollow">' + esc(v.author) + "</a>" : esc(v.author)) +
        "<small>" + esc(v.when) + " · Google</small></span></figcaption></figure>";
    }).join("");
    var head = document.createElement("div"); head.className = "g-summary";
    head.innerHTML = (d.rating ? '<span class="g-rate">' + String(d.rating.toFixed(1)).replace(".", ",") + '</span><span class="g-stars big" aria-hidden="true">' + stars(d.rating) + "</span>" : "") +
      '<span class="g-count">' + (d.count || 0) + " reseñas en Google</span>";
    grid.parentNode.insertBefore(head, grid);
    var more = document.getElementById("t-more");
    if (more) {
      if (d.mapsUri) { more.href = d.mapsUri; more.target = "_blank"; more.rel = "noopener"; more.textContent = "Ver todas en Google →"; }
      var leave = document.createElement("a"); leave.className = "link-u link-light g-leave"; leave.href = d.reviewUri; leave.target = "_blank"; leave.rel = "noopener"; leave.textContent = "Dejar una reseña";
      more.parentNode.appendChild(leave);
    }
    var att = document.createElement("p"); att.className = "g-attr"; att.textContent = "Reseñas publicadas en Google por parejas reales.";
    grid.parentNode.insertBefore(att, grid.nextSibling);
  }).catch(function () {});
})();
