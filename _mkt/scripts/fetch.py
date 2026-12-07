"""Descarga los datos frescos en cada publicación del tablero (Cloudflare Pages).
Variables de entorno (Cloudflare → proyecto del tablero → Settings → Variables and secrets):
  WINDSOR_API_KEY  clave de la API de Windsor.ai (nunca se escribe en el código)
  LEADS_URL        URL /exec del script 'Leads web'
  LEADS_TOKEN      token de lectura del script
Los datos NO se guardan en GitHub (el repositorio es público): viven solo en el tablero protegido."""
import json, os, sys, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from brands import BRANDS

RAW = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "raw")
KEY = os.environ.get("WINDSOR_API_KEY", "").strip()
LEADS_URL = os.environ.get("LEADS_URL", "").strip()
LEADS_TOKEN = os.environ.get("LEADS_TOKEN", "").strip()
MARCA, CFG = next(iter(BRANDS.items()))
CONV = "actions_onsite_conversion_messaging_conversation_started_7d"
QUERIES = {
    "daily": ["date", "campaign", "campaign_status", "adset_name", "adset_daily_budget", "adset_effective_status", "ad_name",
              "ad_effective_status", "spend", "impressions", "reach", "clicks", "link_clicks", CONV,
              "actions_onsite_conversion_messaging_first_reply", "actions_lead", "actions_landing_page_view",
              "actions_offsite_conversion_fb_pixel_view_content", "actions_offsite_conversion_fb_pixel_lead", "actions_video_view"],
    "agegender": ["date", "campaign", "age", "gender", "spend", "impressions", "reach", "link_clicks", CONV],
    "region": ["date", "campaign", "region", "spend", "impressions", "reach", "link_clicks", CONV],
    "platform": ["date", "campaign", "publisher_platform", "spend", "impressions", "reach", "link_clicks", CONV],
}


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "mkt-tablero/1.0"})
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.loads(r.read().decode("utf-8"))


def save(name, rows):
    json.dump({"data": rows}, open(os.path.join(RAW, name), "w", encoding="utf-8"), ensure_ascii=False)
    print(f"  {name}: {len(rows)} filas")


def fetch_meta():
    if not KEY:
        print("Sin WINDSOR_API_KEY: el tablero queda sin datos de Meta.")
        return
    acct = CFG["meta_account"]
    for qname, fields in QUERIES.items():
        params = {"api_key": KEY, "date_preset": "last_90dT", "fields": ",".join(fields + ["account_id"])}
        try:
            rows = get("https://connectors.windsor.ai/facebook?" + urllib.parse.urlencode(params)).get("data", [])
        except Exception as e:
            print(f"  ERROR {qname}: {e}")
            continue
        save(f"meta_{qname}.json", [r for r in rows if str(r.get("account_id", "")).replace("act_", "") == acct and (r.get("spend") or 0) > 0])


def fetch_leads():
    if not (LEADS_URL and LEADS_TOKEN):
        print("Sin LEADS_URL/LEADS_TOKEN: leads no configurados todavía.")
        return
    try:
        d = get(LEADS_URL + "?" + urllib.parse.urlencode({"token": LEADS_TOKEN, "sitio": MARCA}))
        save("leads.json", d.get("rows", [])) if d.get("ok") else print(f"  leads: {d.get('error')}")
    except Exception as e:
        print(f"  ERROR leads: {e}")


if __name__ == "__main__":
    os.makedirs(RAW, exist_ok=True)
    print("Meta Ads (Windsor):"); fetch_meta()
    print("Leads (planilla):"); fetch_leads()
