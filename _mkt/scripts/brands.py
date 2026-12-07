"""Configuración pública del tablero: landings y catálogo de eventos del sitio.
Las notas internas (píxeles, públicos, errores, mejoras, historial) NO están aquí: llegan en la
variable privada MKT_NOTAS de Cloudflare (o en _mkt/notas.json, que no se sube a GitHub)."""

true, false, null = True, False, None  # el bloque de abajo está en formato JSON

BRANDS = {
    'terrazasdelfraile': {
        "name": "Terrazas del Fraile",
        "owner": "Inmobiliaria El Roble",
        "domain": "terrazasdelfraile.cl",
        "dashboard": "mkt.terrazasdelfraile.cl",
        "accent": "#3f6b4a",
        "meta_account": "608410704425880",
        "campaign_regex": "(?i)terrazas|tdf",
        "currency": "CLP",
        "landings": [
            {
                "url": "/",
                "purpose": "Portada",
                "index": true
            },
            {
                "url": "/el-proyecto",
                "purpose": "El Proyecto + preguntas frecuentes",
                "index": true
            },
            {
                "url": "/masterplan",
                "purpose": "Masterplan 360° y disponibilidad",
                "index": true
            },
            {
                "url": "/simulador-credito-directo",
                "purpose": "Simulador de crédito directo",
                "index": true
            },
            {
                "url": "/marina-lago-frio",
                "purpose": "Marina Lago Frío",
                "index": true
            },
            {
                "url": "/centro-de-ski",
                "purpose": "Centro de Ski El Fraile",
                "index": true
            },
            {
                "url": "/bosque-nativo",
                "purpose": "Bosque nativo",
                "index": true
            },
            {
                "url": "/contacto",
                "purpose": "Contacto",
                "index": true
            }
        ],
        "events": [
            [
                "Visitas",
                [
                    [
                        "PageView ★",
                        "Cada página.",
                        "Público 'todos los visitantes'."
                    ],
                    [
                        "ViewContent ★",
                        "Inicio, El Proyecto, Masterplan, Simulador.",
                        "Interesados; optimizar tráfico."
                    ],
                    [
                        "VerProyecto · VerMasterplan · VerSimulador · VerMarina · VerCentroSki · VerBosqueNativo · VerPatagonia · VerContacto",
                        "Al abrir cada página.",
                        "Qué atributo atrae más (ski, lago, bosque)."
                    ]
                ]
            ],
            [
                "Intención y contacto",
                [
                    [
                        "Contact ★",
                        "Clic en WhatsApp, correo o teléfono.",
                        "Evento clave; público 'TDF | Interesados 90d'."
                    ],
                    [
                        "ClicWhatsApp · ClicCorreo · ClicTelefono",
                        "Canal elegido.",
                        "Preferencia de contacto."
                    ],
                    [
                        "FindLocation ★ · ComoLlegar",
                        "Clic en 'Cómo llegar'.",
                        "Evalúa visitar el terreno."
                    ],
                    [
                        "ClicSimulador · ClicCTA · ClicRedSocial",
                        "Clics en botones.",
                        "Qué llamados funcionan."
                    ],
                    [
                        "DescargaBrochure",
                        "Descarga el brochure.",
                        "Interés alto."
                    ]
                ]
            ],
            [
                "Simulador",
                [
                    [
                        "CustomizeProduct ★ · SimuladorUsado",
                        "Elige modalidad de crédito.",
                        "Interés financiero real."
                    ],
                    [
                        "SimulacionWhatsApp",
                        "Envía la simulación por WhatsApp.",
                        "El público de mayor valor."
                    ]
                ]
            ],
            [
                "Formularios",
                [
                    [
                        "FormularioIniciado",
                        "Empieza a llenar el formulario.",
                        "Público 'empezó y no envió'."
                    ],
                    [
                        "FormularioEnviado",
                        "Pulsa enviar.",
                        "Control de envíos."
                    ],
                    [
                        "Lead ★ · LeadTerrazas",
                        "Formulario enviado con éxito.",
                        "Conversión principal."
                    ],
                    [
                        "FormularioError",
                        "Falló el envío.",
                        "Alerta técnica."
                    ]
                ]
            ],
            [
                "Interés y lectura",
                [
                    [
                        "VerPrecios · VerSimuladorSeccion · VerFormulario",
                        "La sección aparece en pantalla.",
                        "Públicos por interés."
                    ],
                    [
                        "Scroll25 · Scroll50 · Scroll75 · Scroll90",
                        "Recorrió ese % de la página.",
                        "Separar visitas reales de rebotes."
                    ],
                    [
                        "Tiempo30s · Tiempo90s · Tiempo3min",
                        "Permaneció ese tiempo en la página.",
                        "Calidad del tráfico de cada campaña."
                    ],
                    [
                        "VisitanteComprometido",
                        "Más de 90 segundos en la página.",
                        "Público tibio para remarketing y similares."
                    ],
                    [
                        "VideoReproducido · Video50 · VideoCompleto",
                        "Avance en videos.",
                        "Público de quienes vieron videos."
                    ]
                ]
            ]
        ],
        "remarketing_regex": "(?i)remarketing|rmk"
    },
}
