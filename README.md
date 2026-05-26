# UIF Castex — Deploy en Netlify

## Estructura del proyecto

```
uif-castex-netlify/
├── netlify/
│   └── functions/
│       └── process.js    ← Función serverless (proxy seguro a Anthropic)
├── public/
│   └── index.html        ← Frontend completo
├── netlify.toml          ← Configuración de Netlify
└── README.md
```

---

## Deploy en Netlify (5 pasos)

### Paso 1 — Crear cuenta
Entrá a https://netlify.com y creá una cuenta gratuita con tu email.

### Paso 2 — Subir el proyecto

**Opción A — Arrastrando (la más fácil, sin GitHub):**
1. Abrí https://app.netlify.com
2. En la sección "Sites", buscá el recuadro que dice
   "Drag and drop your site folder here"
3. Descomprimí el zip y arrastrá la carpeta `uif-castex-netlify` directamente ahí
4. Netlify detecta el `netlify.toml` y configura todo automáticamente

**Opción B — Con GitHub:**
1. Subí la carpeta a un repositorio de GitHub
2. En Netlify → "Add new site" → "Import an existing project"
3. Conectá con GitHub y seleccioná el repo
4. Build settings se autocompletan desde `netlify.toml`
5. Click en Deploy

### Paso 3 — Configurar la API Key ← IMPRESCINDIBLE

Una vez deployado, andá a:
**Site settings → Environment variables → Add a variable**

Agregá:
- Key: `ANTHROPIC_API_KEY`
- Value: tu API key (empieza con `sk-ant-...`)

Guardá.

### Paso 4 — Redeploy para aplicar la variable

En **Deploys → Trigger deploy → Deploy site**.

### Paso 5 — Listo

Tu app estará en una URL tipo:
`https://nombre-random-12345.netlify.app`

Podés cambiarla en Site settings → Domain management → Custom domains
o simplemente cambiar el nombre del sitio a algo como `uif-castex`.

---

## Obtener la API Key de Anthropic

1. Entrá a https://console.anthropic.com/settings/keys
2. Click en "Create Key" → copiá la key
3. Pegala en Netlify como variable de entorno (Paso 3)

Costo estimado: centavos de dólar por operación procesada.

---

## Uso de la app

1. Subí la planilla Excel base (con columnas UIF)
2. Subí los documentos legales (PDF, imagen, texto)
3. Click en "Completar planilla UIF"
4. Revisá la preview y descargá el Excel

Los campos en amarillo ("Revisar") requieren completado manual,
principalmente montos en pesos que necesitan cotización oficial del día.

---

## Seguridad

- La API key nunca aparece en el navegador — vive en el servidor Netlify
- Los documentos se procesan en memoria y no se almacenan
- HTTPS automático en todas las URLs de Netlify
