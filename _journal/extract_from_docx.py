#!/usr/bin/env python3
"""Extrae los 55 artículos de "The Wedding Journal" (docx) a _journal/articles.json.

Uso (requiere pandoc solo para este paso):
    python3 _journal/extract_from_docx.py The_Wedding_Journal_Ceci_Lezcano.docx
Después: python3 _journal/build.py  (solo Python estándar)
"""
import json, re, subprocess, sys, unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent

STOP = {"de","del","el","la","los","las","a","y","o","sin","en","que","para","con","mi","tu","su","una","un","al","antes","cuando"}

def slugify(title, max_words=8):
    # Cortar en ":" o "?" si deja una frase con sentido (3+ palabras)
    for sep in (":", "?"):
        head = title.split(sep)[0]
        if sep in title and len(head.split()) >= 3:
            title = head
            break
    text = unicodedata.normalize("NFKD", title).encode("ascii", "ignore").decode()
    text = re.sub(r"[^a-zA-Z0-9\s-]", " ", text).lower()
    words = [w for w in text.split() if w][:max_words]
    while len(words) > 3 and words[-1] in STOP:
        words.pop()
    return "-".join(words)

# Slugs revisados a mano (cortos, legibles y estables: no cambiarlos una vez publicados)
SLUG_OVERRIDES = {
    1: "me-comprometi-y-ahora-que",
    8: "destination-wedding",
    11: "preguntas-antes-de-contratar-proveedores-de-boda",
    12: "por-que-los-proveedores-de-bodas-cobran-precios-diferentes",
    13: "con-cuanta-anticipacion-reservar-proveedores-de-boda",
    19: "ceremonia-con-diferentes-dinamicas-familiares",
    20: "tu-boda-necesita-una-banda-sonora",
    26: "cuantas-reuniones-tener-con-los-musicos-de-tu-boda",
    30: "lo-que-tus-invitados-van-a-recordar-de-tu-boda",
    34: "checklist-ultimos-30-dias-antes-de-la-boda",
    38: "lo-que-aprendi-de-las-novias-que-disfrutan-su-boda",
    39: "cinco-momentos-de-tu-boda-sin-apuro",
    40: "segundos-antes-de-que-se-abran-las-puertas",
    42: "cuando-termina-la-boda",
    43: "como-agradecer-despues-de-la-boda",
    44: "lo-que-una-violinista-necesita-de-una-wedding-planner",
    46: "musica-en-vivo-y-dj-en-una-boda",
    47: "como-disenar-el-momento-wow-de-una-boda",
    48: "lo-que-aprendi-tocando-en-una-boda-en-brasil",
    49: "una-boda-no-tiene-un-solo-protagonista",
    50: "lista-de-invitados-de-boda-sin-culpa",
    53: "seating-plan-mesas-de-boda",
}

def md_to_html(md):
    out = subprocess.run(["pandoc", "-f", "markdown", "-t", "html", "--wrap=none"],
                         input=md, capture_output=True, text=True, check=True).stdout
    return out.strip()

def md_to_text(md):
    out = subprocess.run(["pandoc", "-f", "markdown", "-t", "plain", "--wrap=none"],
                         input=md, capture_output=True, text=True, check=True).stdout
    return out.strip()

def main(docx):
    md = subprocess.run(["pandoc", docx, "-t", "markdown", "--wrap=none"],
                        capture_output=True, text=True, check=True).stdout
    lines = md.split("\n")
    articles, cur, chapter = [], None, None
    for line in lines:
        m_ch = re.match(r"^CAP[ÍI]TULO (\d\d) / (.+)$", line.strip())
        m_art = re.match(r"^# (\d\d)\. (.+)$", line)
        if m_ch:
            chapter = (int(m_ch.group(1)), m_ch.group(2).replace("---", "—").strip())
            continue
        if line.startswith("# "):
            if cur: articles.append(cur); cur = None
            if m_art and int(m_art.group(1)) <= 55:
                cur = {"id": int(m_art.group(1)), "title": m_art.group(2).strip(),
                       "chapter": chapter[0], "chapter_label": chapter[1], "body_md": []}
            continue
        if cur is not None:
            if re.match(r"^Por Ceci Lezcano", line.strip()):
                continue
            cur["body_md"].append(line)
    if cur: articles.append(cur)
    assert [a["id"] for a in articles] == list(range(1, 56)), [a["id"] for a in articles]

    slugs = set()
    for a in articles:
        body = "\n".join(a.pop("body_md")).strip()
        first_par = body.split("\n\n")[0]
        a["slug"] = SLUG_OVERRIDES.get(a["id"]) or slugify(a["title"])
        assert a["slug"] not in slugs, a["slug"]; slugs.add(a["slug"])
        a["body_html"] = md_to_html(body)
        excerpt = md_to_text(first_par)
        a["excerpt"] = excerpt if len(excerpt) <= 170 else excerpt[:167].rsplit(" ", 1)[0] + "…"
        a["word_count"] = len(md_to_text(body).split())
    (HERE / "articles.json").write_text(json.dumps(articles, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(articles)} artículos → {HERE/'articles.json'}")

if __name__ == "__main__":
    main(sys.argv[1])
