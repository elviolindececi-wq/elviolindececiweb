#!/usr/bin/env python3
"""Genera "The Wedding Journal by Ceci Lezcano" en /blog/ a partir de _journal/articles.json.

Uso:  python3 _journal/build.py      (solo Python estándar; regenera blog/ y sitemap)

- blog/index.html              portada del Journal + test My Wedding Journey + catálogo por capítulos
- blog/<slug>/index.html       los 55 artículos (CTA por tipo, firma, relacionados, anterior/siguiente)
- blog/journal.css / journal.js   estilos y comportamiento (búsqueda, test, precio, eventos)
- sitemap.xml                  agrega/actualiza las URLs del Journal

La carpeta _journal/ empieza con "_" y GitHub Pages (Jekyll) no la publica.
"""
import html, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BLOG = ROOT / "blog"
SITE = "https://elviolindececi.com"
PUBLISH_DATE = "2026-12-14"
SITE_UPDATED = "2026-12-15"  # dateModified de los artículos y lastmod del sitemap: actualizalo cuando cambies contenido
JOURNAL_NAME = "The Wedding Journal by Ceci Lezcano"

ARTICLES = json.loads((Path(__file__).parent / "articles.json").read_text(encoding="utf-8"))
BY_ID = {a["id"]: a for a in ARTICLES}

# ── Mapa editorial (del documento) ──────────────────────────────────────────
CHAPTERS = {
    1: ("¡Me caso! — El comienzo", "Compromiso, primeras decisiones y presupuesto", "12 a 18 meses antes", "cecilia-lezcano-violinista-bodas.webp"),
    2: ("Imaginando nuestra boda", "Estilo, identidad, locación y experiencia", "10 a 12 meses antes", "ceremonia-boda-aire-libre.webp"),
    3: ("El equipo detrás del gran día", "Wedding planners, proveedores y contratación", "8 a 12 meses antes", "duo-violin-piano-boda.webp"),
    4: ("Diseñando la ceremonia", "Iglesia, civil, cortejos y protocolos", "5 a 8 meses antes", "violin-boda-ceremonia-principal.webp"),
    5: ("La banda sonora de nuestra historia", "Música en vivo, repertorios, entradas y baile", "3 a 6 meses antes", "detalle-ceremonia-musica.webp"),
    6: ("La experiencia de nuestros invitados", "Recepción, ambientación y entretenimiento", "2 a 4 meses antes", "salida-novios-musica-violin.webp"),
    7: ("La cuenta regresiva", "Timing, imprevistos y coordinación", "Último mes", "votos-boda-musica-en-vivo.webp"),
    8: ("Hoy nos casamos", "Emociones y preparativos", "Día de la boda", "entrada-novia-violin.webp"),
    9: ("Después del sí", "Recuerdos y agradecimientos", "Después de la boda", "salida-novios-musica-violin.webp"),
    10: ("Behind the Wedding", "Wedding planners y profesionales", "Contenido transversal", "duo-violin-piano-boda.webp"),
    11: ("Guías complementarias de organización y protocolo", "Contenido transversal para diferentes etapas", "Contenido transversal", "ceremonia-boda-aire-libre.webp"),
}
import hashlib as _hl
_ROOT = __import__("os").path.dirname(__import__("os").path.dirname(__import__("os").path.abspath(__file__)))
# Versión de los archivos del blog para que los navegadores no usen una copia vieja del CSS/JS
STYLE_V = _hl.md5(open(f"{_ROOT}/style.css", "rb").read()).hexdigest()[:8]
ASSET_V = _hl.md5(b"".join(open(f"{_ROOT}/blog/{n}", "rb").read() for n in ("journal.css", "journal.js"))).hexdigest()[:8]

PHOTO_SIZE = {"cecilia-lezcano-violinista-bodas.webp": (1200, 1600), "violin-boda-ceremonia-principal.webp": (1400, 2000)}

# Foto propia de un artículo (reemplaza la del capítulo): archivo, alt, pie, tamaño y encuadre del recorte 16:9
ARTICLE_PHOTOS = {
    42: {"file": "beso-recien-casados-salida-ceremonia-boda-paraguay.webp",
         "alt": "Recién casados se besan a la salida de la ceremonia mientras los invitados les lanzan pétalos blancos",
         "caption": "La salida de la ceremonia: el beso, los pétalos y ese momento que después vas a extrañar.",
         "size": (734, 1280), "position": "50% 38%"},
}

# ── Rutas de recomendación (del documento; IDs estables) ────────────────────
ROUTES = {
    "inicio":      ("El comienzo de todo", "Antes de resolver cada detalle, construí una visión compartida y definí tus prioridades.", [1, 56, 60, 2, 59, 4, 50, 13, 3, 58]),
    "ideas":       ("De las ideas a la realidad", "Es momento de darle identidad a tu celebración y elegir un lugar que acompañe esa visión.", [5, 6, 7, 8, 52, 51]),
    "equipo":      ("Construyendo tu equipo", "Priorizá las reservas importantes, compará propuestas completas y definí quién coordinará tu día.", [13, 9, 11, 10, 12, 4]),
    "altar":       ("Camino al altar", "Construí una ceremonia que refleje tu historia, respetando las formalidades y el protocolo.", [14, 15, 16, 17, 18, 19, 55, 45, 36]),
    "banda":       ("La banda sonora de tu historia", "Elegí qué quieren sentir en cada momento y convertí sus canciones en una experiencia.", [20, 22, 23, 24, 21, 25, 26]),
    "experiencia": ("Una experiencia para compartir", "Pensá en la bienvenida, la recepción y la energía que querés crear junto a tus invitados.", [27, 28, 29, 30, 54, 53, 31, 51, 52]),
    "cuenta":      ("La cuenta regresiva", "Ahora conviene confirmar, delegar y coordinar lo que falta. Empezá por los pendientes esenciales.", [34, 32, 33, 35, 36, 38]),
    "granDia":     ("El gran día está acá", "Todo lo que preparaste merece ser vivido. Dejá las decisiones operativas en manos de tu equipo.", [37, 38, 39, 40]),
    "despues":     ("Después del sí", "Conservá los recuerdos, agradecé y disfrutá del nuevo capítulo que están comenzando.", [41, 42, 43]),
    "pro":         ("Behind the Wedding", "Una ruta para profesionales que quieren integrar música, protocolo y producción con sensibilidad.", [44, 45, 46, 47, 48, 49, 35]),
}
ROUTE_CTA = {"inicio": "organizer", "ideas": "organizer", "equipo": "organizer", "altar": "music", "banda": "music",
             "experiencia": "music", "cuenta": "organizer", "granDia": "none", "despues": "none", "pro": "pro"}

# ── CTA por artículo (organizer / music / pro / none) ───────────────────────
def cta_type(a):
    i, ch = a["id"], a["chapter"]
    if ch in (1, 2, 3, 11):
        return "music" if i == 54 else "organizer"
    if ch in (4, 5):
        return "music"
    if ch == 6:
        return "music" if i in (27, 28, 29) else "organizer"
    if ch == 7:
        return "music" if i == 35 else "organizer"
    if ch == 8:
        return "none" if i == 37 else "music"
    if ch == 9:
        return "music" if i == 41 else "none"
    return "pro"

ORGANIZER_URL = "https://tu-boda-organizada.vercel.app/?utm_source=blog&utm_medium=organic&utm_campaign=wedding_journal&utm_content={slug}"
MUSIC_URL = "../../#formatos"
PRO_URL = "https://wa.me/595985689454"

def cta_html(kind, slug, depth="../../"):
    if kind == "organizer":
        return f'''<aside class="wj-cta is-organizer" data-cta-type="organizer">
  <p class="eyebrow">Organizador de Bodas by Ceci Lezcano</p>
  <h2>Organizá tu boda con claridad, no con estrés.</h2>
  <p>Creé una herramienta digital pensada para acompañarte durante cada etapa de tu planificación. Centralizá tus decisiones, organizá tus pendientes y disfrutá del proceso.</p>
  <p class="wj-cta-price"><span data-wj-price>7 días gratis</span> · sin tarjeta · después USD 37, pago único</p>
  <a class="btn" data-wj-cta="organizer" href="{html.escape(ORGANIZER_URL.format(slug=slug))}" target="_blank" rel="noopener noreferrer">Descubrí el Organizador de Bodas</a>
</aside>'''
    if kind == "music":
        return f'''<aside class="wj-cta is-music" data-cta-type="music">
  <p class="eyebrow">El Violín de Ceci</p>
  <h2>Cada historia de amor merece su propia banda sonora.</h2>
  <p>Si estás imaginando cómo querés que suene tu boda, me encantaría acompañarte. Diseñemos juntos una experiencia musical que represente su historia.</p>
  <a class="btn" data-wj-cta="music" href="{depth}#formatos">Conocé las experiencias musicales de El Violín de Ceci</a>
</aside>'''
    if kind == "pro":
        return f'''<aside class="wj-cta is-pro" data-cta-type="pro">
  <p class="eyebrow">Behind the Wedding</p>
  <h2>Las experiencias inolvidables se construyen en equipo.</h2>
  <p>Si sos wedding planner y estás diseñando una celebración en Paraguay o en otro destino, me encantaría conocer tu propuesta. Creemos experiencias musicales que se integren naturalmente a cada historia.</p>
  <a class="btn" data-wj-cta="pro" href="{PRO_URL}" target="_blank" rel="noopener noreferrer">Trabajemos juntos</a>
</aside>'''
    return ""

SIGNATURE = '''<section class="wj-signature">
  <div class="wj-signature-mark">🎻</div>
  <div>
    <p class="wj-signature-name">Ceci Lezcano</p>
    <p class="wj-signature-role">Fundadora de El Violín de Ceci. Violinista · Artista de bodas · Creadora de experiencias musicales.</p>
    <p>Soy violinista y acompaño a parejas a través de la música en uno de los días más importantes de sus vidas. Mi trabajo me ha permitido conocer de cerca el universo de las bodas, sus emociones, sus protocolos y todo aquello que sucede detrás de escena. Creé este espacio para compartir lo que aprendo en el camino y acompañarte a construir una celebración que no solamente se vea hermosa, sino que también se sienta profundamente tuya.</p>
  </div>
</section>'''

# ── "Cómo lo resuelve Tu Boda Organizada": módulo de la app según el tema de cada artículo ──
# Textos basados en cómo la landing describe cada módulo (no prometer funciones que la app no tiene).
MODULES = {
    "presupuesto": ("Presupuesto y pagos", "Tu presupuesto, con números reales",
                    "Cargás tu presupuesto y lo seguís en una sola pantalla: presupuestado, cotizado, pagado y pendiente. Lo que cotizás y pagás a cada proveedor se suma solo, y la app te advierte categorías sin cotizar y diferencias contra tu estimado.",
                    "Ver el presupuestador"),
    "proveedores": ("Proveedores", "Cada proveedor, con su historia completa",
                    "Guardás contacto, categoría, precio, moneda, estado, enlaces y notas de cada proveedor. Lo cotizado y pagado pasa solo al presupuesto, para que no tengas que reconstruir qué acordaste con cada uno.",
                    "Ver cómo se organizan los proveedores"),
    "invitados": ("Invitados y confirmaciones", "Tu lista de invitados, siempre al día",
                  "Confirmaciones, acompañantes, grupos, restricciones, notas y asignación de mesa en una misma lista. Y la cantidad real de invitados se compara con la que usaste para presupuestar.",
                  "Ver cómo se organizan los invitados"),
    "mesas": ("Mesas y diseño del salón", "Las mesas, sin cuentas mentales",
              "Controlás capacidad, personas por mesa, invitados sin mesa y reubicaciones sin dividir familias o grupos. Cuando cambia una confirmación, cambia el mapa.",
              "Probar el organizador de mesas"),
    "checklist": ("Plan y checklist", "Saber qué falta y qué toca ahora",
                  "Más de 100 tareas posibles, organizadas por etapas desde 12 meses antes hasta el gran día, con fechas, responsables, estados y progreso.",
                  "Ver el plan y la checklist"),
    "cronograma": ("Cronograma del día", "El minuto a minuto, en un solo lugar",
                   "Ordenás hora, momento, duración, responsables, proveedores y notas de cada momento del día. El cronograma también contempla la aprobación de ambos novios.",
                   "Ver el cronograma"),
    "musica": ("Banda Sonora de tu boda", "La música de cada momento, ordenada",
               "El recorrido musical toma el tipo de ceremonia, gustos, artistas, restricciones, idioma, momentos y la historia de la pareja para preparar un guion musical personalizado con IA. Versión, momento y detalles útiles para DJ o músicos quedan ordenados.",
               "Ver la Banda Sonora"),
    "responsables": ("Responsables", "Que cada persona sepa qué le toca",
                     "Asignás responsables en la checklist y dejás claro quién interviene en cada momento del cronograma. Una tarea ocupa menos espacio en tu cabeza cuando alguien sabe que es suya.",
                     "Ver cómo asignar responsables"),
    "planner": ("Tu boda junto a tu planner", "Delegar sin perder de vista tu boda",
                "Usás solamente las áreas que querés seguir personalmente —presupuesto, invitados, mesas, música y pendientes propios— sin duplicar lo que ya delegaste en tu wedding planner.",
                "Ver cómo funciona con una planner"),
}
ARTICLE_MODULE = {
    1: "checklist", 2: "presupuesto", 3: "checklist", 4: "presupuesto", 5: "checklist", 6: "proveedores", 7: "cronograma", 8: "proveedores",
    9: "planner", 10: "responsables", 11: "proveedores", 12: "proveedores", 13: "checklist",
    14: "cronograma", 15: "cronograma", 16: "musica", 17: "cronograma", 18: "musica", 19: "mesas",
    20: "musica", 21: "musica", 22: "musica", 23: "musica", 24: "musica", 25: "musica", 26: "musica",
    27: "cronograma", 28: "musica", 29: "cronograma", 30: "invitados", 31: "checklist",
    32: "cronograma", 33: "checklist", 34: "checklist", 35: "proveedores", 36: "cronograma",
    37: "cronograma", 38: "responsables", 39: "cronograma", 40: "musica",
    41: "musica", 42: "musica", 43: "invitados",
    44: "musica", 45: "musica", 46: "musica", 47: "cronograma", 48: "musica", 49: "planner",
    50: "invitados", 51: "invitados", 52: "invitados", 53: "mesas", 54: "cronograma", 55: "responsables",
    56: "checklist", 57: "invitados", 58: "checklist", 59: "presupuesto", 60: "checklist",
}
assert set(ARTICLE_MODULE) == set(range(1, 61))
LANDING = "https://tu-boda-organizada.vercel.app/"

MEMORY_QUESTIONS = [
    "¿Qué momento de tu boda volverías a vivir?",
    "¿Qué canción te transporta inmediatamente a ese día?",
    "¿Qué detalle te emocionó más de lo que imaginabas?",
    "¿Qué le dirías hoy a tu versión de recién comprometida?",
]

def memories_html(a):
    fields = "".join(
        f'<label class="wj-mem-field"><span>{html.escape(q)}</span>'
        f'<textarea rows="2" data-wj-mem="{i}" data-q="{html.escape(q)}" placeholder="Escribí tu recuerdo…"></textarea></label>'
        for i, q in enumerate(MEMORY_QUESTIONS))
    heart = ('<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" '
             'stroke-linejoin="round" d="M12 20s-7-4.4-9.3-8.6C1.2 8.6 2.9 5 6.4 5c2 0 3.3 1.1 4 2.3h3.2C14.3 6.1 15.6 5 17.6 5c3.5 0 5.2 3.6 3.7 6.4C19 15.6 12 20 12 20z"/></svg>')
    return f'''<section class="wj-memories" data-wj-memories="{a["id"]}" aria-labelledby="wj-mem-title">
  <figure class="wj-mem-photo">
    <img src="../../assets/fotos/votos-boda-musica-en-vivo.webp" alt="Librito de votos de boda atado con una cinta, en manos de la novia" width="1200" height="900" loading="lazy">
    <figcaption>The Wedding Journal · After the I Do</figcaption>
  </figure>
  <div class="wj-mem-inner">
    <h2 id="wj-mem-title">If I could live it all again…</h2>
    <p class="wj-mem-lead">Hay recuerdos que merecen quedarse para siempre. Este pequeño espacio es para vos.</p>
    <hr>
    {fields}
    <label class="wj-mem-field"><span>Tu nombre <em>(opcional)</em></span><input type="text" maxlength="80" autocomplete="given-name" data-wj-mem-name placeholder="Para que Ceci sepa de quién es"></label>
    <label class="wj-mem-consent"><input type="checkbox" data-wj-mem-consent> <span>Quiero compartir estos recuerdos con Ceci. Se guardan de forma privada y solo ella puede leerlos.</span></label>
    <button type="button" class="wj-mem-btn is-primary" data-wj-mem-save disabled>{heart}<span>Guardar y compartir con Ceci</span></button>
    <button type="button" class="wj-mem-btn" data-wj-mem-copy><span>Copiar mis recuerdos</span></button>
    <p class="wj-mem-note" data-wj-mem-status role="status">Un recuerdo personal para volver a leer cada aniversario.</p>
    <p class="wj-mem-privacy">Si no marcás la casilla, lo que escribís queda solo en tu dispositivo.</p>
  </div>
</section>
        '''

def tags_html(a):
    if not a.get("tags"):
        return ""
    items = "".join(f"<li>{html.escape(t)}</li>" for t in a["tags"])
    return f'<ul class="wj-tags" aria-label="Etiquetas">{items}</ul>\n        '

def solve_html(a):
    from urllib.parse import urlencode
    key = ARTICLE_MODULE[a["id"]]
    name, headline, text, button = MODULES[key]
    base = LANDING + ("demo-mesas" if key == "mesas" else "")
    url = base + "?" + urlencode({"utm_source": "blog", "utm_medium": "organic", "utm_campaign": "wedding_journal",
                                  "utm_content": a["slug"], "utm_term": key})
    return f'''<aside class="wj-solve" data-module="{key}">
  <p class="eyebrow">Cómo lo resuelve Tu Boda Organizada</p>
  <div class="wj-solve-head"><span class="wj-solve-module">{html.escape(name)}</span></div>
  <h2>{html.escape(headline)}</h2>
  <p>{html.escape(text)}</p>
  <p class="wj-cta-price wj-solve-price">Incluido en Tu Boda Organizada · <span data-wj-price>7 días gratis</span>, sin tarjeta · después USD 37, pago único</p>
  <a class="btn" data-wj-cta="organizer" data-module="{key}" href="{html.escape(url)}" target="_blank" rel="noopener noreferrer">{html.escape(button)} →</a>
</aside>'''

SIGNATURE_SHORT = '''<aside class="wj-author">
  <img src="../../assets/fotos/cecilia-lezcano-violinista-bodas.webp" alt="Ceci Lezcano" width="64" height="64" loading="lazy">
  <div>
    <p class="wj-author-name">Ceci Lezcano</p>
    <p class="wj-author-role">Fundadora de El Violín de Ceci. Violinista · Artista de bodas · Creadora de experiencias musicales.</p>
    <a class="wj-author-link" href="../../#sobre-ceci">Conocé a Ceci →</a>
  </div>
</aside>'''

def share_html(title, url):
    from urllib.parse import quote
    wa = "https://wa.me/?text=" + quote(f"{title} {url}")
    return f'''<section class="wj-share" aria-label="Compartir este artículo">
  <p>¿Te sirvió? Compartilo con tu pareja o con quien te está ayudando a organizar.</p>
  <div class="wj-share-actions">
    <a class="btn btn-small" href="{html.escape(wa)}" target="_blank" rel="noopener" data-wj-share="whatsapp">Enviar por WhatsApp</a>
    <button type="button" class="btn btn-ghost btn-small" data-wj-share="copy" data-url="{url}">Copiar link</button>
  </div>
</section>'''

# ── Banner "Tu boda, paso a paso" (BrideCtaBanner): presente en todos los artículos salvo no_sales ──
def bride_cta_html(a):
    tbo = html.escape(ORGANIZER_URL.format(slug=a["slug"]).replace("utm_campaign=wedding_journal", "utm_campaign=wedding_journal_banner"))
    return f'''<aside class="wj-bride-cta" aria-label="Tu boda, paso a paso con El Violín de Ceci">
  <p class="eyebrow">Tu boda, paso a paso</p>
  <div class="wj-bride-links">
    <a href="../../test/" data-wj-cta="banner_test"><small>01 · Inspiración</small><strong>Test para Novios</strong><span>Descubrí la identidad sonora de tu boda →</span></a>
    <a href="{tbo}" target="_blank" rel="noopener" data-wj-cta="banner_organizer"><small>02 · Organización</small><strong>Tu Boda Organizada</strong><span>Presupuesto, invitados y cronograma en un lugar →</span></a>
    <a href="../../booking/" data-wj-cta="banner_booking"><small>03 · Tu fecha</small><strong>Consultá disponibilidad</strong><span>Consultar disponibilidad de fecha con Cecilia Lezcano →</span></a>
  </div>
</aside>'''

# ── Relacionados: siguientes artículos de la ruta donde aparece; si no, del capítulo ──
def related_ids(a, n=3):
    for _, (_, _, ids) in ROUTES.items():
        if a["id"] in ids:
            k = ids.index(a["id"])
            seq = ids[k + 1:] + ids[:k]
            out = [i for i in seq if i != a["id"]][:n]
            if len(out) == n:
                return out
    same = [x["id"] for x in ARTICLES if x["chapter"] == a["chapter"] and x["id"] != a["id"]]
    return (same + [x["id"] for x in ARTICLES if x["id"] != a["id"] and x["id"] not in same])[:n]

# ── Plantillas compartidas ──────────────────────────────────────────────────
TRACKING = '''  <!-- Google tag (gtag.js) -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-HW5H8V2SRT"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());

    gtag('config', 'G-HW5H8V2SRT');
  </script>
<script type="text/javascript">
    (function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", "xctlj823mb");
</script>'''
NOSCRIPT = ''  # sin GTM: la medición es gtag.js directo (G-HW5H8V2SRT)

def head(title, description, canonical, image, depth, og_type="article", extra="", image_alt=""):
    e = html.escape
    return f'''<!doctype html>
<html lang="es">
<head>
{TRACKING}
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>{e(title)}</title>
  <meta name="description" content="{e(description)}" />
  <meta name="author" content="Ceci Lezcano" />
  <link rel="canonical" href="{canonical}" />
  <meta name="theme-color" content="#EFE6D8" />
  <meta property="og:type" content="{og_type}" />
  <meta property="og:site_name" content="El Violín de Ceci" />
  <meta property="og:title" content="{e(title)}" />
  <meta property="og:description" content="{e(description)}" />
  <meta property="og:url" content="{canonical}" />
  <meta property="og:image" content="{SITE}/assets/fotos/{image}" />
  <meta property="og:locale" content="es_PY" />
  <meta property="og:image:alt" content="{e(image_alt or title)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="{e(title)}" />
  <meta name="twitter:description" content="{e(description)}" />
  <meta name="twitter:image" content="{SITE}/assets/fotos/{image}" />
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Parisienne&family=Poppins:wght@300;400;500;600&display=swap" rel="stylesheet">
  <link rel="preload" href="{depth}assets/fonts/butler/Butler-Free-Med.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="{depth}style.css?v={STYLE_V}" />
  <link rel="stylesheet" href="{depth}blog/journal.css?v={ASSET_V}" />
{extra}</head>
<body class="wj home-v3">
  <header class="header" id="top">
    <div class="container nav nav-v3">
      <nav class="nav-left" aria-label="Principal">
        <a href="{depth}#prensa">Prensa</a>
        <a href="{depth}#sobre-ceci">Sobre Ceci</a>
        <a href="{depth}#formatos">Experiencias</a>
        <a href="{depth}blog/">The Wedding Journal</a>
      </nav>
      <a class="brand brand-v3" href="{depth}" aria-label="El Violín de Ceci, inicio">El Violín de Ceci</a>
      <div class="nav-right">
        <a class="nav-text" href="{depth}test/">Test para novios</a>
        <a class="nav-text nav-vip" href="{depth}mi-boda/">Novias de Ceci</a>
        <a class="btn btn-small" href="{depth}booking/">Reservar fecha</a>
      </div>
      <button class="nav-toggle" id="navToggle" aria-expanded="false" aria-controls="navMenu" aria-label="Abrir menú"><span></span><span></span><span></span></button>
      <nav class="nav-menu" id="navMenu" aria-label="Menú">
        <a href="{depth}">Inicio</a>
        <a href="{depth}blog/">The Wedding Journal</a>
        <a href="{depth}#formatos">Experiencias</a>
        <a href="{depth}#sobre-ceci">Sobre Ceci</a>
        <a href="{depth}test/">Test para novios</a>
        <a href="{depth}reviews/">Reseñas</a>
        <a href="{depth}mi-boda/">Novias de Ceci</a>
        <a class="btn btn-small" href="{depth}booking/">Reservar fecha</a>
      </nav>
    </div>
  </header>
'''

def foot(depth):
    return f'''
  <footer class="footer footer-v3">
    <div class="container footer-cols">
      <div>
        <strong class="footer-brand">{JOURNAL_NAME}</strong>
        <p>Historias, inspiración y todo lo que sucede antes del sí.</p>
      </div>
      <div>
        <h3>Explorar</h3>
        <a href="{depth}">El Violín de Ceci</a>
        <a href="{depth}#formatos">Experiencias</a>
        <a href="{depth}reviews/">Reseñas</a>
      </div>
      <div>
        <h3>Para novias</h3>
        <a href="{depth}blog/">The Wedding Journal</a>
        <a href="{depth}blog/#my-wedding-journey">My Wedding Journey</a>
        <a href="{depth}test/">Test para novios</a>
      </div>
      <div>
        <h3>Contacto</h3>
        <a href="{depth}booking/">Reservar fecha</a>
        <a href="{depth}mi-boda/">Novias de Ceci</a>
        <a href="{depth}privacidad/">Privacidad</a>
        <a href="https://wa.me/595985689454" target="_blank" rel="noopener">WhatsApp +595 985 689 454</a>
        <a href="https://www.instagram.com/elviolindececi/" target="_blank" rel="noopener">Instagram @elviolindececi</a>
        <a href="https://www.tiktok.com/@cecilezcanoc" target="_blank" rel="noopener">TikTok @cecilezcanoc</a>
        <a href="https://www.youtube.com/@elviolindececi" target="_blank" rel="noopener">YouTube @elviolindececi</a>
      </div>
    </div>
    <p class="container footer-legal">© 2026 El Violín de Ceci · Cecilia Lezcano · Asunción, Paraguay</p>
  </footer>
  <script>
    (function () {{
      var t = document.getElementById('navToggle'), m = document.getElementById('navMenu');
      if (!t || !m) return;
      t.addEventListener('click', function () {{ var o = m.classList.toggle('open'); t.setAttribute('aria-expanded', String(o)); }});
    }})();
  </script>
  <script src="{depth}blog/journal.js?v={ASSET_V}" defer></script>
</body>
</html>
'''

def reading_time(words):
    return f"{max(1, round(words / 200))} min de lectura"

def card(a, href_prefix, extra_attrs=""):
    ch = CHAPTERS[a["chapter"]][0]
    e = html.escape
    return (f'<a class="wj-card" href="{href_prefix}{a["slug"]}/" data-id="{a["id"]}" data-chapter="{a["chapter"]}"{extra_attrs}>'
            f'<span class="wj-card-num">{a["id"]:02d}</span>'
            f'<span class="wj-card-chapter">{e(ch)}</span>'
            f'<strong>{e(a["title"])}</strong>'
            f'<span class="wj-card-excerpt">{e(a["excerpt"])}</span></a>')

# ── Artículo ────────────────────────────────────────────────────────────────
def build_article(a):
    e = html.escape
    ch_name, ch_topic, ch_when, photo = CHAPTERS[a["chapter"]]
    url = f"{SITE}/blog/{a['slug']}/"
    w, h = PHOTO_SIZE.get(photo, (1200, 900))
    own = ARTICLE_PHOTOS.get(a["id"])
    alt, caption, img_style = f"{ch_name} · El Violín de Ceci", "", ""
    if own:
        photo, alt, caption = own["file"], own["alt"], own["caption"]
        w, h = own["size"]
        img_style = f' style="object-position:{own["position"]}"'
    figcap = f"\n          <figcaption>{html.escape(caption)}</figcaption>" if caption else ""
    image_ld = (f"{SITE}/assets/fotos/{photo}" if not own else
                {"@type": "ImageObject", "url": f"{SITE}/assets/fotos/{photo}", "width": w, "height": h,
                 "caption": alt, "creditText": "El Violín de Ceci", "copyrightNotice": "© El Violín de Ceci"})
    kind = cta_type(a)
    idx = a["id"]
    prev_a, next_a = BY_ID.get(idx - 1), BY_ID.get(idx + 1)
    body = re.sub(r'<h2 id="[^"]*">', "<h2>", a["body_html"])
    body = re.sub(r'<table style="[^"]*">', '<div class="wj-table"><table>', body).replace("</table>", "</table></div>")
    body = re.sub(r"<colgroup>.*?</colgroup>\s*", "", body, flags=re.S)
    body = re.sub(r'<tr class="[^"]*">', "<tr>", body)  # pandoc usa class="header", que choca con .header del sitio
    ld = {
        "@context": "https://schema.org", "@type": "BlogPosting", "headline": a.get("seo_title") or a["title"], **({"alternativeHeadline": a["title"]} if a.get("seo_title") else {}), "description": a.get("description") or a["excerpt"],
        "image": image_ld, "datePublished": PUBLISH_DATE, "inLanguage": "es",
        "mainEntityOfPage": url, "articleSection": ch_name, "wordCount": a["word_count"],
        "isPartOf": {"@type": "Blog", "name": JOURNAL_NAME, "url": f"{SITE}/blog/"},
        **({"keywords": ", ".join(a.get("keywords", []) + [t for t in a.get("tags", []) if t.lower() not in a.get("keywords", [])])} if a.get("tags") or a.get("keywords") else {}),
        **({"audience": {"@type": "Audience", "audienceType": a["journey_stage"]}} if a.get("journey_stage") else {}),
        "dateModified": SITE_UPDATED,
        "author": {"@type": "Person", "@id": f"{SITE}/#cecilia-lezcano", "name": "Cecilia Lezcano", "alternateName": "Ceci Lezcano",
                   "jobTitle": "Violinista y Diseñadora de Experiencias Musicales", "url": f"{SITE}/", "sameAs": ["https://www.instagram.com/elviolindececi/"]},
        "publisher": {"@type": "Organization", "@id": f"{SITE}/#organizacion", "name": "El Violín de Ceci", "url": f"{SITE}/",
                      "logo": {"@type": "ImageObject", "url": f"{SITE}/assets/fotos/cecilia-lezcano-violinista-bodas.webp"}},
    }
    crumbs = {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Inicio", "item": f"{SITE}/"},
        {"@type": "ListItem", "position": 2, "name": JOURNAL_NAME, "item": f"{SITE}/blog/"},
        {"@type": "ListItem", "position": 3, "name": f"Capítulo {a['chapter']:02d} · {ch_name}", "item": f"{SITE}/blog/#capitulo-{a['chapter']:02d}"},
        {"@type": "ListItem", "position": 4, "name": a["title"], "item": url}]}
    ld.pop("@context")
    ld = {"@context": "https://schema.org", "@graph": [ld, crumbs]}
    extra = (f'  <meta property="article:published_time" content="{PUBLISH_DATE}" />\n'
             f'  <meta property="article:section" content="{e(ch_name)}" />\n'
             + (f'  <meta property="og:image:width" content="{w}" />\n  <meta property="og:image:height" content="{h}" />\n'
                if own else "")
             + "".join(f'  <meta property="article:tag" content="{e(t)}" />\n' for t in a.get("tags", []))
             + (f'  <meta name="keywords" content="{e(", ".join(a.get("keywords") or a["tags"]))}" />\n' if a.get("tags") or a.get("keywords") else "")
             + f'  <script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>\n')
    related = "".join(card(BY_ID[i], "../", ' data-wj-related="1"') for i in related_ids(a))
    nav = '<nav class="wj-prevnext" aria-label="Artículos">'
    nav += (f'<a href="../{prev_a["slug"]}/"><small>← Anterior</small>{e(prev_a["title"])}</a>' if prev_a else "<span></span>")
    nav += (f'<a class="is-next" href="../{next_a["slug"]}/"><small>Siguiente →</small>{e(next_a["title"])}</a>' if next_a else "<span></span>")
    nav += "</nav>"
    seo_title = a.get("seo_title") or a["title"]
    page = head(f"{seo_title} | {JOURNAL_NAME}", a.get("description") or a["excerpt"], url, photo, "../../", extra=extra, image_alt=alt)
    page += f'''
  <main>
    <div class="wj-progress-bar" aria-hidden="true"><i data-wj-progress></i></div>
    <article class="section wj-article" data-article-id="{idx}">
      <div class="container wj-wrap">
        <p class="wj-breadcrumb"><a href="../">Blog</a> <span>/</span> <a href="../#capitulo-{a['chapter']:02d}">Capítulo {a['chapter']:02d} · {e(ch_name)}</a></p>
        <h1 class="wj-title">{e(a["title"])}</h1>{f'<p class="wj-dek">{e(a["dek"])}</p>' if a.get("dek") else ""}
        <div class="wj-meta">
          <span>Por <strong>Ceci Lezcano</strong> | El Violín de Ceci</span>
          <span>Nº {idx:02d} · {reading_time(a["word_count"])}</span>
          <span>{e(ch_when)}</span>
        </div>
        <figure class="wj-cover">
          <img src="../../assets/fotos/{photo}" alt="{e(alt)}" width="{w}" height="{h}" fetchpriority="high"{img_style}>{figcap}
        </figure>
        <div class="wj-body">
{body}
        </div>
        {tags_html(a)}{memories_html(a) if a.get("memories") else ""}{"" if a.get("no_sales") else solve_html(a)}
        {share_html(a["title"], url)}
        {cta_html(kind, a["slug"]) if kind != "organizer" and not a.get("no_sales") else ""}
        {"" if a.get("no_sales") else bride_cta_html(a)}
        {SIGNATURE_SHORT}
        <section class="wj-related" aria-labelledby="wj-related-title">
          <h2 id="wj-related-title">Para seguir leyendo</h2>
          <div class="wj-grid">{related}</div>
        </section>
        <a class="wj-journey-link" href="../#my-wedding-journey" data-wj-journey-link>¿En qué capítulo de tu historia estás? <b>Descubrí tu etapa →</b></a>
        {nav}
      </div>
    </article>
  </main>
'''
    page += foot("../../")
    out = BLOG / a["slug"] / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page, encoding="utf-8")

# ── Portada del Journal ─────────────────────────────────────────────────────
def build_home():
    e = html.escape
    url = f"{SITE}/blog/"
    data = {
        "articles": [{"id": a["id"], "slug": a["slug"], "title": a["title"], "excerpt": a["excerpt"], "chapter": a["chapter"]} for a in ARTICLES],
        "chapters": {k: v[0] for k, v in CHAPTERS.items()},
        "routes": {k: {"name": v[0], "message": v[1], "ids": v[2], "cta": ROUTE_CTA[k]} for k, v in ROUTES.items()},
    }
    chips = '<button type="button" class="wj-chip is-active" data-wj-chapter="all">Todos</button>' + "".join(
        f'<button type="button" class="wj-chip" data-wj-chapter="{k}">{k:02d} · {e(v[0])}</button>' for k, v in CHAPTERS.items())
    groups = ""
    for k, (name, topic, when, _) in CHAPTERS.items():
        items = [a for a in ARTICLES if a["chapter"] == k]
        groups += f'''
        <section class="wj-chapter" id="capitulo-{k:02d}" data-chapter="{k}">
          <header><span class="wj-chapter-num">Capítulo {k:02d}</span><h3>{e(name)}</h3><p>{e(topic)} · {e(when)}</p></header>
          <div class="wj-grid">{"".join(card(a, "./", ' data-wj-extra="1"' if i >= 3 else "") for i, a in enumerate(items))}</div>
          {f'<button type="button" class="btn btn-ghost btn-small wj-chapter-more" data-wj-more aria-expanded="false">Ver los {len(items)} artículos del capítulo ↓</button>' if len(items) > 3 else ""}
        </section>'''
    q1 = [("nodate", "Todavía no tengo fecha"), ("gt12", "Faltan más de 12 meses"), ("m6_12", "Faltan entre 6 y 12 meses"),
          ("m1_5", "Faltan entre 1 y 5 meses"), ("d2_30", "Faltan entre 2 y 30 días"), ("today", "Me caso hoy o mañana"),
          ("after", "Ya me casé"), ("pro", "Soy wedding planner o profesional")]
    q2 = [("start", "Estoy empezando: presupuesto, invitados y fecha"), ("place", "Tengo fecha, pero estoy definiendo el lugar o estilo"),
          ("team", "Tengo lugar, me falta contratar parte del equipo"), ("ceremony", "Tengo equipo, me falta diseñar la ceremonia"),
          ("music", "Estoy definiendo las canciones y la música"), ("reception", "Estoy organizando la recepción y la fiesta"),
          ("final", "Tengo casi todo; faltan confirmaciones")]
    q3 = [("auto", "No sé por dónde seguir; recomendame"), ("budget", "Organizarme y controlar mi presupuesto"),
          ("style", "Elegir estilo o locación"), ("vendors", "Contratar proveedores o wedding planner"),
          ("ceremony", "Entender la ceremonia y el protocolo"), ("music", "Elegir música y canciones"),
          ("guests", "Diseñar la experiencia de mis invitados"), ("timing", "Cerrar el timing y los últimos detalles")]
    def q(n, title, opts):
        btns = "".join(f'<button type="button" class="wj-option" data-value="{c}">{e(t)}</button>' for c, t in opts)
        return f'<fieldset class="wj-q" data-q="{n}" hidden><legend>{e(title)}</legend><div class="wj-options">{btns}</div></fieldset>'
    ld = {"@context": "https://schema.org", "@type": "Blog", "name": JOURNAL_NAME, "url": url, "inLanguage": "es",
          "description": "Historias, inspiración y todo lo que sucede antes del sí. Un espacio para acompañarte durante cada capítulo de tu historia, desde el compromiso hasta el comienzo de todos tus para siempre.",
          "author": {"@type": "Person", "name": "Ceci Lezcano"},
          "blogPost": [{"@type": "BlogPosting", "headline": a["title"], "url": f"{url}{a['slug']}/"} for a in ARTICLES]}
    extra = f'  <script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>\n'
    page = head(f"{JOURNAL_NAME} | El Violín de Ceci",
                "Historias, inspiración y todo lo que sucede antes del sí. Un espacio para acompañarte durante cada capítulo de tu historia, desde el compromiso hasta el comienzo de todos tus para siempre.",
                url, "entrada-novia-violin.webp", "../", og_type="website", extra=extra, image_alt="Entrada de la novia con violín en vivo")
    page += f'''
  <main>
    <section class="section wj-hero">
      <div class="container wj-wrap-wide">
        <p class="eyebrow">{JOURNAL_NAME}</p>
        <h1>Historias, inspiración y todo lo que sucede antes del sí.</h1>
        <p class="lead">Un espacio para acompañarte durante cada capítulo de tu historia, desde el compromiso hasta el comienzo de todos tus para siempre.</p>
        <div class="hero-actions">
          <a class="btn" href="#my-wedding-journey" data-wj-journey-link>Descubrí tu etapa</a>
          <a class="btn btn-ghost" href="#articulos">Explorar todos los artículos</a>
        </div>
      </div>
    </section>

    <section class="wj-featured-wrap">
      <div class="container wj-wrap-wide">
        <a class="wj-featured" href="./lo-que-vi-detras-de-100-bodas/">
          <img src="../assets/fotos/entrada-novia-violin.webp" alt="Entrada de la novia con violín en vivo" width="1200" height="900" loading="lazy">
          <div>
            <p class="eyebrow">Editorial destacado</p>
            <h2>Lo que vi detrás de más de 100 bodas (y lo que ninguna novia te cuenta antes de casarse)</h2>
            <span class="wj-featured-link">Leer el artículo →</span>
          </div>
        </a>
      </div>
    </section>

    <section class="section wj-journey" id="my-wedding-journey" aria-labelledby="wj-journey-title">
      <div class="container wj-wrap">
        <div class="wj-journey-card">
          <div class="wj-journey-intro" data-wj-screen="intro">
            <p class="eyebrow">My Wedding Journey</p>
            <h2 id="wj-journey-title">¿En qué capítulo de tu historia estás?</h2>
            <p>Cada boda es diferente. Respondé tres preguntas y descubrí qué decisiones tomar y qué artículos pueden ayudarte a avanzar.</p>
            <div class="wj-saved" data-wj-saved hidden>
              <button type="button" class="btn" data-wj-action="continue">Continuar mi journey</button>
              <button type="button" class="btn btn-ghost" data-wj-action="restart">Actualizar mi etapa</button>
            </div>
            <div class="hero-actions" data-wj-start-actions>
              <button type="button" class="btn" data-wj-action="start">Descubrí tu etapa</button>
            </div>
            <p class="wj-small">30 segundos · Gratis · Sin registro obligatorio</p>
          </div>
          <form class="wj-quiz" data-wj-screen="quiz" hidden onsubmit="return false">
            <div class="wj-progress"><span data-wj-progress-label>Pregunta 1 de 3</span><i><b data-wj-progress-bar></b></i></div>
            {q(1, "¿En qué momento estás?", q1)}
            {q(2, "¿Qué tenés resuelto hasta ahora?", q2)}
            {q(3, "¿Qué te gustaría resolver hoy?", q3)}
            <div class="wj-quiz-nav">
              <button type="button" class="btn btn-ghost btn-small" data-wj-action="prev">Anterior</button>
              <button type="button" class="btn btn-small" data-wj-action="next" disabled>Continuar</button>
            </div>
          </form>
          <div class="wj-result" data-wj-screen="result" hidden aria-live="polite">
            <p class="eyebrow">Tu etapa</p>
            <h2 data-wj-result-name></h2>
            <p data-wj-result-message></p>
            <p class="wj-next-step" data-wj-result-next></p>
            <div class="wj-grid" data-wj-result-top></div>
            <button type="button" class="btn btn-ghost btn-small" data-wj-action="expand">Explorar mi ruta completa</button>
            <div class="wj-grid" data-wj-result-more hidden></div>
            <div data-wj-result-cta></div>
            <div class="wj-result-tools">
              <label><input type="checkbox" data-wj-save> Guardar mi ruta en este navegador</label>
              <button type="button" class="wj-link" data-wj-action="forget" hidden>Borrar mis respuestas</button>
              <button type="button" class="wj-link" data-wj-action="restart">Volver a hacer el test</button>
              <a class="wj-link" href="#articulos">Ver todos los artículos</a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section wj-catalog" id="articulos" aria-labelledby="wj-catalog-title">
      <div class="container wj-wrap-wide">
        <p class="eyebrow">Biblioteca editorial</p>
        <h2 id="wj-catalog-title">Todos los capítulos de tu historia</h2>
        <div class="wj-search">
          <label for="wj-search-input" class="wj-sr">Buscar en el Journal</label>
          <input id="wj-search-input" type="search" placeholder="Buscá un tema: presupuesto, entrada de la novia, timing…" autocomplete="off" data-wj-search>
        </div>
        <div class="wj-chips" role="toolbar" aria-label="Capítulos">{chips}</div>
        <p class="wj-empty" data-wj-empty hidden>No encontramos artículos con esa búsqueda. Probá con otra palabra o explorá los capítulos.</p>
        {groups}
      </div>
    </section>

    <section class="section wj-signature-section">
      <div class="container wj-wrap">{SIGNATURE}</div>
    </section>
  </main>
  <script type="application/json" id="wj-data">{json.dumps(data, ensure_ascii=False)}</script>
'''
    page += foot("../")
    (BLOG / "index.html").write_text(page, encoding="utf-8")

# ── Sitemap ─────────────────────────────────────────────────────────────────
STATIC_PAGES = [  # (ruta, prioridad, changefreq). Las galerías de bodas/ quedan fuera hasta tener fotos propias.
    ("/", "1.0", "weekly"), ("/test/", "0.9", "monthly"), ("/booking/", "0.9", "monthly"),
    ("/reviews/", "0.7", "weekly"), ("/blog/", "0.9", "weekly"), ("/blog/lo-que-vi-detras-de-100-bodas/", "0.8", "monthly"),
    ("/privacidad/", "0.2", "yearly"),
]

def update_sitemap():
    def url(loc, prio, freq, mod=SITE_UPDATED):
        return f"<url>\n  <loc>{SITE}{loc}</loc>\n  <lastmod>{mod}</lastmod>\n  <changefreq>{freq}</changefreq>\n  <priority>{prio}</priority>\n</url>\n"
    s = ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
         "<!-- Generado por _journal/build.py: no editar a mano -->\n"
         + "".join(url(*p) for p in STATIC_PAGES)
         + "".join(url(f"/blog/{a['slug']}/", "0.8", "monthly") for a in ARTICLES)
         + "</urlset>\n")
    (ROOT / "sitemap.xml").write_text(s, encoding="utf-8")

if __name__ == "__main__":
    BLOG.mkdir(exist_ok=True)
    for a in ARTICLES:
        build_article(a)
    build_home()
    update_sitemap()
    print(f"OK: blog/index.html + {len(ARTICLES)} artículos + sitemap")
