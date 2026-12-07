#!/bin/sh
# Lo ejecuta Cloudflare Pages en cada publicación (directorio raíz: _mkt, salida: dist).
set -e
python3 scripts/fetch.py
python3 scripts/audit.py || echo "Revisión técnica falló; se publica igual."
python3 scripts/build.py
