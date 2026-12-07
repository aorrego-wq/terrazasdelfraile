"""Arma dist/ (index.html + app.js + styles.css + data.json) a partir de:
  data/raw/meta_*.json      (Meta Ads vía Windsor)
  data/raw/leads.json       (planilla 'Leads web', si está configurada)
  data/raw/ga4.json         (GA4 vía Windsor, cuando exista)
  data/raw/audit_crawl.json               (revisión técnica de los sitios)
  scripts/brands.py                       (contexto: píxeles, eventos, errores, mejoras)
"""
import json, os, re, shutil, sys, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from brands import BRANDS

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data", "raw")
DIST = os.path.join(ROOT, "dist")
TEMPLATE = os.path.join(ROOT, "template")

CONV = "actions_onsite_conversion_messaging_conversation_started_7d"


def load(name):
    p = os.path.join(RAW, name)
    if not os.path.exists(p):
        return []
    d = json.load(open(p, encoding="utf-8"))
    return d.get("data", d) if isinstance(d, dict) else d


def n(v):
    return v if isinstance(v, (int, float)) else 0


def pick(rows, rx):
    r = re.compile(rx)
    return [x for x in rows if r.search(x.get("campaign") or "")]


PRIVADAS = {"pixels": [], "pixel_rules": [], "ga4": {"status": "sin_notas"}, "audiences": [], "findings": [], "done": []}


def notas():
    """Notas internas: variable MKT_NOTAS (base64 de JSON comprimido) o _mkt/notas.json local."""
    import base64, gzip
    v = os.environ.get("MKT_NOTAS", "").strip()
    if v:
        return json.loads(gzip.decompress(base64.b64decode(v)).decode("utf-8"))
    p = os.path.join(ROOT, "notas.json")
    if os.path.exists(p):
        return json.load(open(p, encoding="utf-8"))
    print("Sin MKT_NOTAS: el tablero se arma sin píxeles, errores ni mejoras.")
    return {}


def build(key, cfg):
    cfg = {**cfg, **PRIVADAS, **notas()}
    acct = "meta"
    rx = cfg["campaign_regex"]
    daily = [{
        "d": r["date"], "c": r["campaign"], "cs": r.get("campaign_status"), "as": r.get("adset_name"),
        "bud": n(r.get("adset_daily_budget")), "ast": r.get("adset_effective_status"),
        "ad": r.get("ad_name"), "st": r.get("ad_effective_status"),
        "s": n(r.get("spend")), "i": n(r.get("impressions")), "r": n(r.get("reach")), "cl": n(r.get("clicks")),
        "lc": n(r.get("link_clicks")), "conv": n(r.get(CONV)), "fr": n(r.get("actions_onsite_conversion_messaging_first_reply")),
        "lead": n(r.get("actions_lead")), "lpv": n(r.get("actions_landing_page_view")),
        "vc": n(r.get("actions_offsite_conversion_fb_pixel_view_content")), "plead": n(r.get("actions_offsite_conversion_fb_pixel_lead")),
        "vv": n(r.get("actions_video_view")),
    } for r in pick(load(f"{acct}_daily.json"), rx)]

    def brk(fname, dim, short):
        return [{"d": r["date"], "c": r["campaign"], short: r.get(dim) if isinstance(dim, str) else None,
                 "s": n(r.get("spend")), "i": n(r.get("impressions")), "lc": n(r.get("link_clicks")), "conv": n(r.get(CONV)),
                 **({"g": r.get("gender")} if fname.endswith("agegender.json") else {})}
                for r in pick(load(fname), rx)]

    age = brk(f"{acct}_agegender.json", "age", "a")
    region = brk(f"{acct}_region.json", "region", "rg")
    platform = brk(f"{acct}_platform.json", "publisher_platform", "p")

    leads_raw = load("leads.json")
    leads = {"status": "ok" if os.path.exists(os.path.join(RAW, "leads.json")) else "no_configurado", "rows": leads_raw}
    ga4_rows = load("ga4.json")
    ga4 = dict(cfg["ga4"])
    if ga4_rows:
        ga4.update(status="ok", rows=ga4_rows)

    crawl = json.load(open(os.path.join(RAW, "audit_crawl.json"))) if os.path.exists(os.path.join(RAW, "audit_crawl.json")) else {}
    audit = crawl.get(key, {})

    brand = {k: v for k, v in cfg.items() if k not in ("campaign_regex",)}
    dates = sorted({x["d"] for x in daily})
    out = {
        "brand": brand,
        "generated_at": datetime.datetime.now().strftime("%Y-%m-%d %H:%M"),
        "data_from": dates[0] if dates else None, "data_to": dates[-1] if dates else None,
        "meta": {"daily": daily, "age": age, "region": region, "platform": platform},
        "leads": leads, "ga4": ga4, "audit": audit,
    }
    d = DIST
    shutil.rmtree(d, ignore_errors=True)
    os.makedirs(d, exist_ok=True)
    for f in os.listdir(TEMPLATE):
        shutil.copy(os.path.join(TEMPLATE, f), os.path.join(d, f))
    json.dump(out, open(os.path.join(d, "data.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    # Ningún buscador debe indexar los tableros
    open(os.path.join(d, "robots.txt"), "w").write("User-agent: *\nDisallow: /\n")
    open(os.path.join(d, "_headers"), "w").write("/*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-store\n  Referrer-Policy: no-referrer\n")
    print(f"{key}: {len(daily)} filas diarias, {len(leads_raw)} leads, {os.path.getsize(os.path.join(d, 'data.json'))//1024} KB")


if __name__ == "__main__":
    for k, c in BRANDS.items():
        build(k, c)
