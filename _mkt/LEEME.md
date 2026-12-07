# Tablero de marketing (mkt)

Se publica en **https://mkt.terrazasdelfraile.cl**, abierto y fuera de los buscadores; para pedir contraseña basta crear la variable MKT_CLAVE.
Esta carpeta empieza con `_`, así que **no** se publica en el sitio de la marca.

- Los datos (Meta Ads, leads, GA4) se descargan en cada publicación y **nunca se guardan en este repositorio** (es público).
- Proyecto de Cloudflare Pages: directorio raíz `_mkt`, comando `sh publicar.sh`, salida `dist`.
- Variables del proyecto: `WINDSOR_API_KEY`, `LEADS_URL`, `LEADS_TOKEN`.
- Se actualiza cada mañana con `.github/workflows/mkt-diario.yml` (secreto `MKT_DEPLOY_HOOK`).
- Píxeles, eventos, errores y mejoras se editan en `scripts/brands.py`.
