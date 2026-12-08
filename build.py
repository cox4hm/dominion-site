"""Assemble the static pages from src/ (shared head, header and footer + each page's body).

    python build.py

Run it after editing anything in src/. The output is plain HTML in this folder, ready for
GitHub Pages or any static host.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / "src"
SITE = "https://cox4hm.github.io/dominion-site/"   # where the prototype is published

PAGES = [
    # file, nav label (None = not in nav), title, description
    ("index.html", None, "Dominion Contract | Commercial Flooring in Norfolk & Hampton Roads Since 1984",
     "Dominion Contract furnishes, installs and repairs commercial carpet, resilient, tile, wood and athletic flooring "
     "across southeastern Virginia and northeastern North Carolina. Family-owned in Norfolk since 1984."),
    ("products.html", "Products & services", "Products & Services | Dominion Contract",
     "Commercial carpet, resilient tile and sheet, ceramic and porcelain tile, hardwood and athletic flooring, "
     "plus installation, preparation and repair, from Dominion Contract in Norfolk, VA."),
    ("projects.html", "Projects", "Projects | Dominion Contract",
     "Hospitals, schools, universities, military installations, hotels and gyms across Hampton Roads that "
     "Dominion Contract has floored."),
    ("about.html", "About", "About Us | Dominion Contract",
     "Founded in Norfolk in 1984 by Michael Evans and run since 2014 by his son, Clint Evans. Meet the "
     "Dominion Contract team."),
    ("careers.html", "Careers", "Careers | Dominion Contract",
     "Join Dominion Contract: openings for carpet, resilient, tile and hardwood flooring installers, warehouse "
     "staff and truck drivers in Norfolk, VA."),
    ("contact.html", "Contact", "Contact & Request a Quote | Dominion Contract",
     "Call 757-855-1976, email the office, visit the Norfolk showroom or request a quote for your commercial "
     "flooring project."),
    ("prototype.html", None, "About This Prototype | Dominion Contract",
     "Why this prototype of a new Dominion Contract website exists, how its floor finder decides, how it changed, "
     "and what going live would take."),
    ("404.html", None, "Page not found | Dominion Contract", "This page doesn't exist."),
]

BUSINESS = {
    "@context": "https://schema.org",
    "@type": "HomeAndConstructionBusiness",
    "name": "Dominion Contract",
    "description": "Commercial flooring contractor: carpet, resilient, tile, wood and athletic flooring.",
    "foundingDate": "1984",
    "telephone": "+1-757-855-1976",
    "faxNumber": "+1-757-855-8409",
    "email": "receptionist@dominioncontract.com",
    "address": {"@type": "PostalAddress", "streetAddress": "7400 Central Business Park Dr.",
                "addressLocality": "Norfolk", "addressRegion": "VA", "postalCode": "23513", "addressCountry": "US"},
    "areaServed": ["Southeastern Virginia", "Northeastern North Carolina"],
    "url": "https://www.dominioncontract.com/",
    "sameAs": ["https://www.instagram.com/dominioncontract/", "https://www.linkedin.com/company/dominion-contract"],
}

HEAD = """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{desc}">
  <meta name="robots" content="noindex">
  <meta property="og:type" content="website">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{desc}">
  <meta property="og:image" content="{site}img/og-image.png">
  <meta property="og:url" content="{site}{file}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#0f1f3a">
  <link rel="icon" href="img/mark.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,300..800&family=Montserrat:wght@300;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/site.css">
  <script>document.documentElement.classList.add("js");</script>
{scripts}
  <script type="application/ld+json">{ld}</script>
</head>
<body class="page-{slug}">
<a class="visually-hidden" href="#main">Skip to content</a>
"""

SCRIPTS = r"""  <script>
    // Page-to-page motion: moving right along the menu slides the new page in from the right, moving left from the left
    (function () {
      var order = ["index", "products", "projects", "about", "careers", "contact"];
      function pos(u) { var m = new URL(u).pathname.match(/([\w-]+)\.html$/), i = m ? order.indexOf(m[1]) : 0; return i < 0 ? order.length : i; }
      addEventListener("pagereveal", function (e) {
        var a = window.navigation && navigation.activation;
        if (!e.viewTransition || !a || !a.from || !a.entry) return;
        e.viewTransition.types.add(pos(a.entry.url) < pos(a.from.url) ? "back" : "forward");
      });
    })();
  </script>
  <script type="speculationrules">{"prefetch": [{"where": {"href_matches": "*.html"}, "eagerness": "moderate"}]}</script>"""

HEADER = """<header class="site-header">
  <div class="wrap">
    <a class="logo" href="index.html" aria-label="Dominion Contract home">
      <img src="img/mark.svg" alt=""><span><b>DOMINION</b> <i>CONTRACT</i></span>
    </a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
    <nav class="nav" id="nav" aria-label="Main">
{links}
      <span class="nav-ink" aria-hidden="true"></span>
    </nav>
    <div class="header-cta">
      <a class="phone" href="tel:7578551976"><small>Call the office</small>757-855-1976</a>
      <a class="btn btn-amber" href="contact.html#quote">Request a quote</a>
    </div>
  </div>
</header>
"""

TAIL = """<script src="js/site.js"></script>
</body>
</html>
"""


# Stock photos from Unsplash (free to use under the Unsplash License), shown from Unsplash's image CDN.
# They stand in for Dominion's own job photos until new ones are taken; project cards say so.
# key: (Unsplash image id, alt text, photo page)
PHOTOS = {
    "office":    ("photo-1594235046256-90e5572fd5f9", "Open office with carpet tile, glass-walled rooms and a potted fig", "6182SnH84II"),
    "carpet":    ("photo-1676474987690-2fc0582a07ec", "Gray carpet tile under rows of office chairs", "QLhqloXuSQw"),
    "corridor":  ("photo-1716703435417-f8687d87516c", "Bright office corridor with a striped floor and yellow glass walls", "gFKcJNeNvhw"),
    "rtile":     ("photo-1693600411508-d7e9a9fef63a", "School hallway with blue lockers and a polished resilient floor", "yRqSdeq9_gg"),
    "rsheet":    ("photo-1777269749032-d8d458ae594d", "Clinic corridor with a seamless sheet floor and waiting benches", "Pk-KuizxQv8"),
    "tile":      ("photo-1583953458882-302655b5c376", "Long lobby with large-format polished tile and tall windows", "VLHNfKF1Uec"),
    "hardwood":  ("photo-1575204015311-0fe377370780", "Long room with a light hardwood floor and windows down one side", "610ZXDQRt0Y"),
    "athletic":  ("photo-1609513677385-5d2b049d9431", "Wood-paneled sports hall with a hardwood court and goals", "PXcx8cT3ojI"),
    "gym":       ("photo-1771909720886-a90afd1b37f5", "Indoor arena with a sports floor, court markings and red seating", "okCrVJ6hI7o"),
    "lounge":    ("photo-1776361984994-089a9df800f6", "Bright lounge with soft seating and a light floor", "Y8iPobrCbJc"),
    "classroom": ("photo-1580582932707-520aed937b7b", "Empty classroom with desks on a polished floor", "PDRFeeDniCk"),
    "hallway":   ("photo-1495433923968-85c6751d2df6", "Clean white corridor with a light resilient floor", "7ttdoSqHlrI"),
    "installer": ("photo-1731185752376-a4cf3e8556fa", "Installer kneeling to set a floor tile", "VYn_OPplC34"),
    "crew":      ("photo-1772209415876-76ea6cbc2f0c", "Crew in safety vests finishing a large commercial floor", "lXJp_XFNJ9U"),
}


def photo(key, sizes="(max-width: 700px) 100vw, 50vw", eager=False):
    pid, alt, _ = PHOTOS[key]
    own = ROOT / "img" / "photos" / f"{key}.jpg"        # a real Dominion photo, once taken, replaces the stock one
    if own.exists():
        lazy = 'fetchpriority="high"' if eager else 'loading="lazy"'
        return f'<img class="ph" src="img/photos/{key}.jpg" alt="{alt}" {lazy} decoding="async">'

    url = f"https://images.unsplash.com/{pid}?auto=format&fit=crop&q=70"
    srcset = ", ".join(f"{url}&w={w} {w}w" for w in (640, 1000, 1500, 2000))
    lazy = 'fetchpriority="high"' if eager else 'loading="lazy"'
    return (f'<img class="ph" src="{url}&w=1000" srcset="{srcset}" sizes="{sizes}" alt="{alt}" '
            f'{lazy} decoding="async">')


def build():
    swatches = json.loads((SRC / "swatches.json").read_text())
    names = ["carpet", "resilient-tile", "resilient-sheet", "tile", "hardwood", "athletic"]
    footer = (SRC / "footer.html").read_text()
    for file, _, title, desc in PAGES:
        slug = file.removesuffix(".html")
        links = "\n".join(
            f'      <a href="{f}"' + (' aria-current="page"' if f == file else "") + f">{label}"
            + ('<span class="nav-mark" aria-hidden="true"></span>' if f == file else "") + "</a>"
            for f, label, *_ in PAGES if label)
        body = (SRC / f"{slug}.body.html").read_text()
        for name, svg in zip(names, swatches):          # {{swatch:carpet}} -> the drawn sample
            body = body.replace("{{swatch:" + name + "}}", svg)
        # {{photo:key}} or {{photo:key|wide}} (full-width) or {{photo:key|hero}} (page banner, loads first)
        def ph(m):
            key, _, mode = m.group(1).partition("|")
            if mode == "hero":
                return photo(key, "100vw", eager=True)
            return photo(key, "100vw" if mode == "wide" else "(max-width: 700px) 100vw, 50vw")
        body = re.sub(r"\{\{photo:([\w|]+)\}\}", ph, body)
        # {{n:pages}} and friends: counts taken from the build itself, for the "About this prototype" page
        counts = {"pages": sum(1 for f, label, *_ in PAGES if label) + 1,   # menu pages plus the home page
                  "photos": len(PHOTOS),
                  "clients": (SRC / "projects.body.html").read_text().count("<li data-m"),
                  "sources": len(list(SRC.glob("*.body.html")))}
        body = re.sub(r"\{\{n:(\w+)\}\}", lambda m: str(counts[m.group(1)]), body)
        ld = json.dumps(dict(BUSINESS), separators=(",", ":"))
        html = (HEAD.format(title=title.replace("&", "&amp;"), desc=desc, site=SITE, file=file, ld=ld, slug=slug, scripts=SCRIPTS)
                + HEADER.format(links=links) + "\n" + body + "\n\n" + footer + "\n" + TAIL)
        (ROOT / file).write_text(html)
        print("built", file)


if __name__ == "__main__":
    build()
