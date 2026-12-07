// Contraseña opcional: si se define la variable privada MKT_CLAVE en Cloudflare Pages, se pide antes de mostrar el tablero.
// Sin la sesión firmada no se entrega ningún archivo, ni siquiera data.json.
const DIAS = 30;
const enc = s => new TextEncoder().encode(s);
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/[+/=]/g, c => ({'+':'-','/':'_','=':''}[c]));

async function firmador(clave) {
  const key = await crypto.subtle.importKey('raw', enc('mkt|' + clave), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return async s => b64(await crypto.subtle.sign('HMAC', key, enc(s)));
}

function pagina(error) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Tablero de marketing</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f5f6f8;font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#18212b}
form{background:#fff;border:1px solid #e3e7ec;border-radius:12px;padding:28px;width:min(340px,90vw);box-shadow:0 1px 3px rgba(16,24,40,.08)}
h1{font-size:18px;margin:0 0 4px}p{margin:0 0 16px;color:#5f6b78;font-size:13px}
input{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #cfd6de;border-radius:8px;font:inherit;margin-bottom:12px}
button{width:100%;padding:10px;border:0;border-radius:8px;background:#1f5f8b;color:#fff;font:inherit;font-weight:600;cursor:pointer}
.e{color:#c0392b;font-size:13px;margin:-4px 0 12px}</style></head><body>
<form method="post" action="/entrar"><h1>Tablero de marketing</h1><p>Acceso privado.</p>
<input type="password" name="clave" placeholder="Contraseña" autocomplete="current-password" autofocus required>
${error ? '<div class="e">Contraseña incorrecta.</div>' : ''}<button>Entrar</button></form></body></html>`;
}

const html = (body, status) => new Response(body, { status, headers: {
  'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } });

export async function onRequest({ request, env, next }) {
  const clave = env.MKT_CLAVE;
  if (!clave) {  // sin contraseña configurada: tablero abierto, pero fuera de los buscadores
    const res = await next(); const out = new Response(res.body, res);
    out.headers.set('X-Robots-Tag', 'noindex, nofollow'); out.headers.set('Cache-Control', 'no-store');
    return out;
  }
  const url = new URL(request.url);
  const firmar = await firmador(clave);

  if (url.pathname === '/salir') {
    return new Response(null, { status: 302, headers: { Location: '/', 'Set-Cookie': 'mkt=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax' } });
  }
  if (url.pathname === '/entrar' && request.method === 'POST') {
    const dada = String((await request.formData()).get('clave') || '');
    if (await firmar(dada) === await firmar(clave)) {
      const exp = String(Date.now() + DIAS * 864e5);
      return new Response(null, { status: 302, headers: { Location: '/',
        'Set-Cookie': `mkt=${exp}.${await firmar(exp)}; Path=/; Max-Age=${DIAS * 86400}; HttpOnly; Secure; SameSite=Lax` } });
    }
    await new Promise(r => setTimeout(r, 1200));
    return html(pagina(true), 401);
  }
  const m = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)mkt=(\d+)\.([\w-]+)/);
  if (m && Number(m[1]) > Date.now() && await firmar(m[1]) === m[2]) {
    const res = await next();
    const out = new Response(res.body, res);
    out.headers.set('X-Robots-Tag', 'noindex, nofollow');
    out.headers.set('Cache-Control', 'no-store');
    return out;
  }
  return html(pagina(false), 401);
}
