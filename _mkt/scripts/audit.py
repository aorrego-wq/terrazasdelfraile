"""Revisión técnica diaria de los sitios: estado de cada página del sitemap y de las landings,
enlaces rotos, archivos pesados, imágenes sin texto alternativo y presencia del píxel."""
import re,subprocess,json,sys,os,urllib.parse,concurrent.futures as cf
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from brands import BRANDS
SITES={k:"https://"+c["domain"] for k,c in BRANDS.items()}
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/142 Safari/537.36"
def get(u):
    r=subprocess.run(["curl","-s","-L","-A",UA,"-m","25","-w","\n%{http_code} %{size_download} %{url_effective}",u],capture_output=True)
    out=r.stdout.decode('utf-8','ignore'); body,_,meta=out.rpartition('\n'); 
    p=meta.split(' '); return body,int(p[0] or 0),int(float(p[1] or 0)),p[2] if len(p)>2 else u
def head(u):
    r=subprocess.run(["curl","-s","-o","/dev/null","-L","-A",UA,"-m","25","-w","%{http_code} %{size_download}",u],capture_output=True)
    p=r.stdout.decode().split(); return int(p[0]) if p else 0, int(float(p[1])) if len(p)>1 else 0
res={}
for k,base in SITES.items():
    sm,_,_,_=get(base+"/sitemap.xml"); pages=re.findall(r'<loc>([^<]+)</loc>',sm)
    for l in BRANDS[k]['landings']:
        u=base+l['url']
        if u not in pages and u+'/' not in pages: pages.append(u)
    host=urllib.parse.urlparse(base).netloc
    links={}; pinfo=[]
    for p in pages:
        html,code,size,_=get(p)
        refs=set(re.findall(r'(?:href|src|poster)="([^"#]+)"',html))|set(re.findall(r"url\('([^']+)'\)",html))
        for r in refs:
            if r.startswith(('mailto:','tel:','javascript:','data:')): continue
            u=urllib.parse.urljoin(p,r)
            links.setdefault(u,set()).add(p)
        imgs=re.findall(r'<img\b[^>]*>',html)
        pinfo.append(dict(url=p,code=code,kb=round(size/1024),imgs=len(imgs),noalt=sum(1 for i in imgs if not re.search(r'alt="[^"]*"',i)),
            nolazy=sum(1 for i in imgs if 'loading="lazy"' not in i), pixel=('fbq(' in html or 'pixel.js' in html), forms=html.count('<form')))
    checks={}
    with cf.ThreadPoolExecutor(12) as ex:
        for u,(c,s) in zip(links, ex.map(head, links)): checks[u]=(c,s)
    bad=[(u,c,sorted(links[u])[:2]) for u,(c,s) in checks.items() if c>=400 or c==0]
    heavy=[(u,round(s/1024)) for u,(c,s) in checks.items() if urllib.parse.urlparse(u).netloc==host and s>500*1024]
    res[k]=dict(pages=pinfo,nlinks=len(links),bad=bad,heavy=sorted(heavy,key=lambda x:-x[1])[:12])
RAW=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'data','raw'); os.makedirs(RAW,exist_ok=True)
json.dump(res,open(os.path.join(RAW,'audit_crawl.json'),'w'),indent=1,default=list)
for k,v in res.items():
    print(f"\n===== {k}: {len(v['pages'])} páginas, {v['nlinks']} enlaces/recursos revisados")
    for p in v['pages']: print(f"  {p['code']} {p['kb']:4}KB img:{p['imgs']:2} sinAlt:{p['noalt']} sinLazy:{p['nolazy']:2} pixel:{p['pixel']} forms:{p['forms']} {p['url'].replace(SITES[k],'')}")
    print("  ROTOS:"); [print('   ',c,u,'<-',[x.replace(SITES[k],'') for x in fr]) for u,c,fr in v['bad']] or print('    ninguno')
    print("  PESADOS (>500KB):"); [print('   ',kb,'KB',u) for u,kb in v['heavy']] or print('    ninguno')
