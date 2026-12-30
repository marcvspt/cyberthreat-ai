# CyberThreat AI

> Proyecto creado para la [Hackaton Midudev + CubePath 2026](https://github.com/midudev/hackaton-cubepath-2026), lee mi propuesta en la [Issue #178](https://github.com/midudev/hackaton-cubepath-2026/issues/178). Puedes probar el proyecto en [https://ctai.marcvspt.tech](https://ctai.marcvspt.tech).

Analiza indicadores de compromiso (IoC) con múltiples fuentes de inteligencia de amenazas y obtiene un veredicto razonado en español o inglés mediante modelos de IA a través de OpenRouter.

Consulta [CONTRIBUTING.md](CONTRIBUTING.md) para preparar contribuciones, verificar los cambios y seguir la convención de mensajes de commit.

**[Probar la aplicación](https://ctai.marcvspt.tech)**

## Qué puedes hacer

- Consultar un IoC por análisis: IPv4, IPv6, dominio, MD5, SHA1 o SHA256.
- Combinar información de VirusTotal, AbuseIPDB, Robtex y PolySwarm según el tipo de indicador.
- Recibir la respuesta de IA en tiempo real mediante Server-Sent Events (SSE), con Markdown renderizado por Streamdown.
- Revisar la evidencia de cada fuente y cancelar un análisis en curso desde el formulario.
- Seleccionar un modelo y ver el modelo que OpenRouter ha utilizado realmente, cuando lo informa.
- Configurar claves propias desde la interfaz, con fallback a las claves del servidor.
- Consultar advertencias por fuente cuando una consulta falla o no encuentra datos.
- Apoyar el proyecto desde el botón «Apóyame» de la navegación, que abre un menú con enlaces a Buy Me a Coffee y GitHub Sponsors.

| Indicador | Fuentes consultadas | Tipo mostrado en la UI |
| --- | --- | --- |
| IPv4 / IPv6 | VirusTotal, AbuseIPDB | `IPv4`, `IPv6` |
| Dominio | VirusTotal, Robtex | `domain` |
| MD5 / SHA1 / SHA256 | VirusTotal, PolySwarm | `hash/md5`, `hash/sha1`, `hash/sha256` |

## Interfaz e imágenes

En pantallas de menos de 48 rem, el menú hamburguesa agrupa la guía, GitHub, «Apóyame» y el selector de idioma. Se cierra al pulsar Escape o tocar fuera del menú.

![CyberThreat AI, analizador de IP, dominios y hashes](public/social.png)

El formulario detecta el formato con el mismo validador que la API. Los ejemplos rellenan el campo sin hacer consultas. Los indicadores inválidos se corrigen antes del envío y el campo se conserva al terminar. La guía en `/es/guide` o `/en/guide` explica las fuentes, la confianza y los límites de la IA. En `/es/privacy` o `/en/privacy` se describe el tratamiento de los datos. Estas páginas se sirven desde Astro sin hidratar React.

El informe muestra la hora local de inicio, las métricas y las advertencias. Al terminar, destaca el veredicto y la confianza estimada por la IA si siguen el formato esperado. El resto del texto se conserva, incluso cuando el modelo responde con otro formato. Se puede copiar el indicador, copiar el informe con su evidencia, descargar el resultado en JSON y repetir la consulta con la configuración actual. Una nueva consulta consume cuota. Si el navegador bloquea el portapapeles, la interfaz selecciona el texto en un campo de solo lectura para copiarlo manualmente. Los informes pueden incluir información sensible.

El encabezado usa `src/assets/icon.svg` y el nombre como texto. Para sincronizar los favicons SVG e ICO (16, 32 y 48 px), el icono de iOS (180 px) y las imágenes sociales de 1200 × 630 px en español (`social.png`) e inglés (`social-en.png`), ejecuta `pnpm run assets:brand` desde la raíz con las dependencias instaladas. El generador usa el icono, `src/assets/signal.svg` y el motor Sharp resuelto desde Astro. La generación es manual y queda fuera de la instalación, el desarrollo, el build y CI. Revisa los archivos de `public/` antes de versionarlos.

### Indicadores de ejemplo

Los botones «Probar con» usan los valores de `src/lib/catalog/ioc-examples.ts`.

- MD5, SHA-1 y SHA-256 corresponden al [archivo de prueba EICAR](https://www.eicar.org/download-anti-malware-testfile/), un archivo inocuo diseñado para activar los antivirus.
- `test-malware.testpanw.com` simula la categoría de malware en las [pruebas DNS de Palo Alto Networks](https://docs.paloaltonetworks.com/dns-security/administration/configure-dns-security/dns-security-test-domains).
- [Trellix documentó en su informe sobre Scattered Spider](https://www.trellix.com/blogs/research/scattered-spider-the-modus-operandi/) la IPv4 `67.43.235.122` para acceso remoto y la IPv6 `2a01:4f8:200:1097::2` de un servicio de transferencia usado para extraer datos. Son referencias históricas. Su titularidad y reputación pueden cambiar.

Los proveedores pueden devolver resultados distintos o carecer de datos para estos ejemplos. Úsalos solo como indicadores de consulta, sin visitar el dominio ni conectarte a las IP.

## Desarrollo local

### Requisitos

- Node.js **26 o superior**, según `engines.node` en `package.json`.
- pnpm en la versión fijada en `packageManager` de `package.json` para desarrollo y CI.
- Claves de los proveedores que quieras utilizar. Robtex no requiere clave en el flujo actual.

### Instalación y configuración

1. Instala las dependencias desde la raíz del repositorio:

   ```sh
   pnpm install
   ```

2. Copia [.env.example](.env.example) como `.env` en la raíz y sustituye los marcadores de las cuatro claves para usar los servicios. Para las pruebas y el build local puedes conservar los valores ficticios. La cuota de ejemplo permite cinco solicitudes por IP en 60 segundos.

   El esquema de Astro exige siete variables privadas de servidor y un origen público (`SITE_URL`). Las claves enviadas por el usuario tienen prioridad sobre las del servidor, pero el esquema sigue exigiendo las claves del servidor.

3. Para desarrollo, conserva `SITE_URL=http://localhost:4321` y `NODE_ENV=development` en `.env`. Si el proceso no define `SITE_URL`, la configuración usa `loadEnvFile` de Node.js para cargar `.env` antes de validar el origen. Las variables ya definidas en el proceso tienen prioridad.

4. Inicia el servidor:

   ```sh
   pnpm run dev
   ```

   Abre [localhost:4321](http://localhost:4321).

### Comandos

| Comando | Propósito |
| --- | --- |
| `pnpm install` | Instalar las dependencias |
| `pnpm run dev` | Iniciar el servidor de desarrollo |
| `pnpm run build` | Compilar con el adaptador configurado y generar el sitemap |
| `pnpm run preview` | Ejecutar el comando de preview de Astro para la configuración actual |
| `pnpm run test` | Verificar normalización, errores, cancelación y SSE con respuestas simuladas |
| `pnpm run test:site` | Verificar el sitemap, las canónicas, los enlaces hreflang, las redirecciones 301, las tarjetas sociales de ambos idiomas, el icono de iOS y los favicons después de compilar |
| `pnpm run check` | Comprobar tipos con `astro check` |
| `pnpm run assets:brand` | Regenerar manualmente los recursos de `public/` desde la raíz |
| `pnpm run astro` | Acceder a la CLI de Astro |

Desde la raíz, ejecuta `pnpm run test` para las pruebas unitarias (`tests/unit/`) y de integración local (`tests/integration/`). Usan `node:test`, `node:assert/strict` y datos ficticios, sin red ni dependencia de `dist/`. Después ejecuta `pnpm run build` y `pnpm run test:site` en ese orden. Las pruebas de `tests/site/` necesitan el resultado de esa compilación.

> [!WARNING]
> `pnpm run check` ejecuta `astro check` y puede fallar con TypeScript 7. El proyecto mantiene TypeScript 7.1+ y deja esta comprobación desactivada en CI hasta validar la compatibilidad.

### Integración continua

GitHub Actions ejecuta dos flujos en cada `push` y `pull_request`.

- [Integridad del sitio](.github/workflows/ci.yml) instala las dependencias con el lockfile congelado, ejecuta las pruebas simuladas, compila con claves ficticias y verifica los dos XML del sitemap, los metadatos de las seis páginas y las imágenes de marca.
- [Seguridad](.github/workflows/security.yml) ejecuta `pnpm audit --audit-level high`, analiza el código con Bearer y busca posibles secretos con TruffleHog. El escaneo de secretos se ejecuta sin red y muestra solo el detector, el archivo y el commit de cada hallazgo.

## Configuración y persistencia

### Entorno de ejecución

Los scripts y las pruebas que se ejecutan directamente con Node.js leen las variables mediante `process.env`, por ejemplo `process.env.NODE_ENV`. Dentro de la aplicación, declara las variables con `envField` e impórtalas desde `astro:env/server` o `astro:env/client` según su contexto.

Astro valida `NODE_ENV` con `envField.enum` y lo expone al servidor mediante `astro:env/server`. Si el proceso no lo define, Astro establece `development` al ejecutar `pnpm run dev` y `production` al ejecutar `pnpm run build`. Puedes dejarlo comentado en `.env`. CI usa `test` para las pruebas. En el servidor de producción, configura `NODE_ENV=production`.

Por ahora, `NODE_ENV` no activa funciones de la aplicación. Cada futura función exclusiva de desarrollo requerirá que el servidor compruebe tanto `NODE_ENV === 'development'` como su propia bandera `DEV_*` en `true`. Las banderas se declararán con `envField.boolean` y tendrán `false` como valor predeterminado.

### Claves de API

El modal de configuración permite guardar claves de OpenRouter, VirusTotal, AbuseIPDB y PolySwarm. Por defecto, las claves nuevas se mantienen en memoria hasta recargar o abandonar la página. Si se activa «Recordar las claves en este navegador», se guardan bajo `ctai_api_keys` en localStorage. La configuración anterior se respeta. Desmarcar la opción y guardar retira la copia persistente. «Limpiar todas» solicita confirmación y elimina las claves propias. Se envían al backend mediante cabeceras durante el análisis. Son accesibles al JavaScript del mismo origen; tenlo en cuenta al usar un equipo compartido.

Las claves del servidor permanecen en variables de entorno. No incluyas valores reales en archivos versionados, capturas ni registros. Git ignora `.env` y `.env.*` salvo `.env.example`. `SITE_URL` es pública y se utiliza para generar URLs visibles en el sitio.

### Modelos

`src/lib/catalog/models.ts` centraliza la lista (`AVAILABLE_MODELS`), el valor por defecto (`DEFAULT_MODEL`) y la validación (`isAllowedModel`) para la UI y el servidor.

| ID permitido | Uso |
| --- | --- |
| `openrouter/auto` | Modelo por defecto |
| `openrouter/free` | Selección de modelos gratuitos de OpenRouter |
| `nvidia/nemotron-3-ultra-550b-a55b:free` | Modelo seleccionable |
| `google/gemma-4-26b-a4b-it:free` | Modelo seleccionable |
| `liquid/lfm-3-1.7b:free` | Modelo seleccionable |

Si `model` no se envía o no está permitido, el servidor utiliza `openrouter/auto`. Esta tabla refleja la lista configurada en el proyecto, no una garantía de disponibilidad del proveedor.

La selección se guarda bajo `ctai:selected-model` y se recupera después del montaje para mantener coherente la hidratación SSR. Si el valor guardado no está permitido o falla la lectura, se conserva el default. Si falla la escritura, la selección sigue disponible en memoria durante la sesión del componente.

### Rate limit

`/api/ctai` usa `RateLimiterMemory` de `rate-limiter-flexible`, configurado en `src/pages/api/ctai.ts`:

| Variable | Significado | Valor de ejemplo |
| --- | --- | --- |
| `RATE_LIMIT_POINTS` | Solicitudes permitidas por IP durante la ventana | `5` |
| `RATE_LIMIT_DURATION` | Duración de la ventana en segundos | `60` |

Ambos valores deben ser enteros positivos. El contador se consume antes de validar el IoC, por lo que las solicitudes inválidas también cuentan. El estado reside en memoria de cada proceso: se reinicia con el proceso y no se comparte entre instancias.

La IP se toma de `APIContext.clientAddress`, que el adaptador de Netlify configura con `context.ip`. Si el adaptador no entrega una IPv4 o IPv6 válida, las solicitudes sin dirección comparten el límite `unknown`. Antes de desplegar detrás de un proxy en otro runtime, comprueba que el adaptador reciba la IP real de una fuente de confianza. Si el servicio requiere un límite global entre varias instancias, el contador debe compartirse entre ellas.

## API

### Estado del servicio

```http
GET /api/health
```

Devuelve `200` y `Content-Type: application/json`:

```json
{ "status": "ok" }
```

Este endpoint confirma que la ruta responde; no comprueba las claves ni la disponibilidad de los proveedores externos.

### Analizar un indicador

```http
GET /api/ctai?ioc=<indicador>&model=<modelo>&lang=<es|en>
```

| Parámetro | Obligatorio | Descripción |
| --- | --- | --- |
| `ioc` | Sí | IPv4, IPv6, dominio, MD5, SHA1 o SHA256 |
| `model` | No | ID permitido; usa el default si falta o no es válido |
| `lang` | No | `es` por defecto o `en`. Define el idioma de errores, métricas, advertencias y veredicto. Otros valores devuelven HTTP 400. |

El indicador y el modelo se envían en la URL y podrían quedar en registros del servidor o del proxy. Evita enviar indicadores confidenciales. Los endpoints devuelven `X-Robots-Tag: noindex`.

Puedes enviar claves propias mediante estas cabeceras opcionales:

| Cabecera | Proveedor |
| --- | --- |
| `X-OpenRouter-Key` | OpenRouter |
| `X-VT-Key` | VirusTotal |
| `X-AbuseIPDB-Key` | AbuseIPDB |
| `X-Polyswarm-Key` | PolySwarm |

Ejemplos con `curl` (`curl.exe` en PowerShell si `curl` es un alias):

```sh
curl -N --get "http://localhost:4321/api/ctai" --data-urlencode "ioc=67.43.235.122" --data-urlencode "model=openrouter/auto"
curl -N --get "http://localhost:4321/api/ctai" --data-urlencode "ioc=2a01:4f8:200:1097::2"
curl -N --get "http://localhost:4321/api/ctai" --data-urlencode "ioc=test-malware.testpanw.com"
curl -N --get "http://localhost:4321/api/ctai" --data-urlencode "ioc=44d88612fea8a8f36de82e1278abb02f"
```

`-N` evita el buffering de salida para mostrar los eventos a medida que llegan.

### Eventos del stream

Una respuesta de análisis que inicia el stream usa `200` y `Content-Type: text/event-stream`. Las respuestas de `/api/ctai` incluyen `Cache-Control: no-store` para evitar que se almacenen en caché.

| Evento | Payload | Significado |
| --- | --- | --- |
| `meta` | `{ ioc, type, model, sources, hasEvidence, warnings? }` | Indicador normalizado, subtipo, modelo solicitado y evidencia validada por fuente |
| `model` | `{ model }` | Modelo real informado por OpenRouter |
| `chunk` | `{ content }` | Fragmento de la respuesta de IA |
| `done` | `{ done: true }` | Fin del análisis |
| `error` | `{ error, stage, errorType? }` | Error después de iniciar el stream |

Cada fuente tiene `{ name, metrics }`. Una métrica tiene `{ label, value }` con un valor numérico o booleano. Cada advertencia tiene `{ source, message, reason? }`. `stage` identifica la etapa (`ioc`, `ai` o `unknown`). `errorType`, cuando está presente, puede ser `invalid_api_key`, `model_error`, `empty_response`, `token_limit`, `content_filter`, `api_unavailable`, `not_found` o `unknown`.

Ejemplo de un evento:

```text
event: chunk
data: {"content":"**Veredicto:** Sospechoso"}

```

Las fuentes se consultan en paralelo. Cada consulta CTI dispone de 10 segundos, incluida la lectura del JSON. Se validan y extraen las métricas que utiliza el análisis, como detecciones y reputación comunitaria de VirusTotal, confianza y reportes de AbuseIPDB, PolyScore y detecciones de PolySwarm, y posiciones de popularidad de Robtex cuando están disponibles. Si alguna fuente devuelve métricas, el análisis continúa con ellas y comunica las advertencias de las demás. OpenRouter recibe la evidencia normalizada y puede concluir «Evidencia insuficiente». Si ninguna fuente aporta métricas y alguna falla, la API devuelve un error JSON con `meta` para mostrar las advertencias. Si todas indican ausencia de datos, se emiten `meta` con `hasEvidence: false` y `done`, sin consultar OpenRouter.

Cuando hay evidencia, el servidor emite `meta` al empezar la fase de IA. OpenRouter dispone de 60 segundos para conectar y generar la respuesta. Sus fallos de conexión, respuestas inválidas o cortes antes de `[DONE]` se comunican con `error`. La interfaz muestra el contenido visible de la IA como Markdown restringido a texto formateado. Los enlaces de las fuentes se cargan desde el catálogo de la aplicación. **Cancelar análisis** aborta la petición del navegador y conserva el indicador en el campo. El servidor propaga la cancelación a CTI y OpenRouter cuando el adaptador señala la desconexión. Si el adaptador cancela el stream de salida, también se aborta OpenRouter.

### Errores HTTP

Los errores anteriores al inicio del stream usan JSON. Un error durante el stream se comunica mediante el evento `error`; el estado HTTP ya es `200`.

| Estado | Situación | Respuesta de ejemplo |
| --- | --- | --- |
| `400` | Falta el indicador | `{ "error": "Falta el parámetro de IoC" }` |
| `400` | Indicador no válido | `{ "error": "Tipo de IoC desconocido" }` |
| `429` | Límite de solicitudes superado | `{ "error": "Demasiadas solicitudes", "retryAfterSeconds": 12 }` |
| `500` | Error de fuentes o de configuración antes del stream | `{ "error": "…", "stage": "ioc", "errorType": "api_unavailable" }` |

Las respuestas `429` incluyen `Retry-After`, `X-RateLimit-Limit` y `X-RateLimit-Window`. El servidor distingue un error explícito de generación (`model_error`), un cierre sin texto visible (`empty_response`), el límite de generación (`token_limit`, 700 tokens configurados) y el filtrado del proveedor (`content_filter`). La interfaz conserva la evidencia y descarta el texto parcial. No se reintenta la consulta ni se revelan mensajes internos del proveedor.

## Arquitectura

### Textos de la aplicación

La raíz redirige a `/es`. El selector ES/EN abre la página equivalente en el otro idioma. Al recargar se pierden el informe actual y las claves que solo estén en memoria. Las páginas se generan desde `src/pages/[locale]/`.

Los identificadores de eventos, modelos, proveedores y almacenamiento permanecen independientes de las etiquetas visibles. Los diccionarios de `src/lib/i18n/es.ts` y `en.ts` comparten estructura y tipos. Astro usa `getLocaleDict` y React usa `LocaleProvider` y `useLocaleDict`. El prompt y el Markdown generado por la IA se mantienen fuera del catálogo, al igual que la documentación del repositorio.

### Flujo y módulos

Astro sirve la estructura del sitio y los endpoints. La página principal hidrata `App.tsx` con `client:load`; React gestiona el formulario, las claves, la selección de modelo y la respuesta.

```text
Formulario React
    → GET /api/ctai: rate limit y validación del IoC/modelo
    → Análisis por tipo: consultas paralelas a proveedores CTI
    → OpenRouter: generación del veredicto en el idioma solicitado
    → SSE: metadatos, advertencias y respuesta progresiva en la UI
```

| Ruta | Responsabilidad |
| --- | --- |
| `src/components/` | Interfaz React y componentes Astro |
| `src/lib/ui/` | Hooks de análisis, claves y modelo y validación de metadatos del cliente |
| `src/lib/sse.ts` | Lector SSE compartido entre el navegador y el servidor |
| `src/layouts/BaseLayout.astro` | Layout, metadatos y canonical |
| `src/pages/api/ctai.ts` | Endpoint de análisis y rate limit |
| `src/pages/api/health.ts` | Endpoint de estado |
| `src/pages/robots.txt.ts` | Reglas de rastreo y enlace al sitemap |
| `src/lib/server/request.ts` | Resolución de tipo, modelo y claves de la solicitud |
| `src/lib/server/http.ts` | Respuestas JSON e IP del cliente |
| `src/lib/server/analysis.ts` | Orquestación de fuentes y detección de ausencia de datos |
| `src/lib/server/sse.ts` | Formato de eventos y flujo sin datos |
| `src/lib/server/openrouter.ts` | Consulta a OpenRouter y producción de SSE |
| `src/lib/server/prompts/analysis.ts` | Prompt del veredicto, separado del copy de interfaz |
| `src/lib/server/errors.ts` | Errores de proveedores y mensajes para el cliente |
| `src/lib/server/analysis/` | Consultas por IP, dominio y hash |
| `src/lib/server/providers/` | Consultas CTI, validación y normalización de métricas por proveedor |
| `src/lib/validation/ioc.ts` | Validación de indicadores con Zod |
| `src/lib/ui/ctai-client.ts` | Consumo SSE, cabeceras de claves y mensajes del cliente |
| `src/lib/catalog/models.ts` | Lista de modelos, default y validación compartida |
| `src/lib/site.ts` | Marca y descripción predeterminadas |
| `src/lib/links.ts` | Enlaces de encabezado, redes, recursos y licencia |
| `src/lib/types/` | Tipos separados de análisis, claves, modelos y sitio |
| `src/styles/global.css` | Estilos globales y configuración de tema |

Los imports internos usan los alias `@/pages/*`, `@/layouts/*`, `@/components/*`, `@/assets/*`, `@/styles/*` y `@/lib/*`, con extensión real explícita e imports al archivo concreto, sin barrels ni reexportaciones de conveniencia. Los tipos se importan directamente desde `src/lib/types/`; los hooks no los reexportan. Los módulos `server/` se consumen exclusivamente desde servidor; el navegador utiliza `ui/`, catálogos y tipos compartidos. Los enlaces tienen `id`, `label` y `href`, independientes de las etiquetas visibles. Las instrucciones para agentes están en [AGENTS.md](AGENTS.md).

## Stack

| Tecnología | Función |
| --- | --- |
| Astro + `@astrojs/react` | Sitio, SSR, endpoints e integración con React |
| React + TypeScript | Interfaz interactiva y tipos |
| Tailwind CSS 4 + `@tailwindcss/vite` | Estilos |
| Zod, importado desde `astro/zod` | Validación de IoCs |
| `streamdown/core` | Renderizado de Markdown bajo demanda durante el streaming, sin el analizador de HTML crudo. Vite prepara este módulo al iniciar el servidor de desarrollo mediante `optimizeDeps.include`. |
| `rate-limiter-flexible` | Límite de consultas por IP |
| `@astrojs/sitemap` | Generación del sitemap |
| `@astrojs/netlify` | Adaptador configurado para el build |
| OpenRouter | Acceso a modelos de IA |
| VirusTotal, AbuseIPDB, PolySwarm y Robtex | Inteligencia de amenazas |

Las versiones exactas y los requisitos de Node.js están en `package.json`; las dependencias resueltas están en `pnpm-lock.yaml`.

Recursos visuales: [Tabler Icons](https://tabler.io/icons), [Heroicons](https://heroicons.com/) y [SVGl](https://svgl.app/). Herramienta de apoyo al desarrollo: [GitHub Copilot](https://github.com/copilot/).

## Despliegue

El proyecto se desplegó en un VPS de [CubePath](https://cubepath.com) gestionado con Dokploy. El hackathon fue una oportunidad para probar esta herramienta más allá de una prueba de concepto personal.

La configuración actual de `astro.config.mjs` utiliza `output: 'server'` y `@astrojs/netlify`. El adaptador determina los artefactos del build; la referencia al VPS describe el despliegue realizado. Antes de reproducirlo en otro entorno, alinea el adaptador y el runtime con el destino: este repositorio no incluye un Dockerfile ni una receta completa de despliegue en Dokploy.

En Netlify, añade `SITE_URL=https://ctai.marcvspt.tech` al contexto de producción con acceso a **Builds** (usa **All scopes** si el plan lo requiere) sin marcar **Contains secret**. En cada contexto que compile el sitio, define el origen correspondiente. Usa HTTP o HTTPS sin subruta, credenciales, parámetros ni fragmentos. La barra final es opcional. Si falta el valor o es inválido, Astro detiene la carga de la configuración.

Configura las demás variables de entorno en el destino y conserva el soporte para streaming SSE en el proxy. Revisa también cómo se propaga la IP del cliente y si habrá varias instancias, ya que el rate limit actual no comparte estado.

## Sitemap y robots.txt

`@astrojs/sitemap` está configurado en `astro.config.mjs`. La opción `site` toma el origen de `SITE_URL` como base de las URLs absolutas.

| Ruta pública | Contenido |
| --- | --- |
| `/sitemap-index.xml` | Índice generado durante el build |
| `/sitemap-0.xml` | Sitemap de páginas con la configuración actual |
| `/robots.txt` | Permite el rastreo y anuncia la URL absoluta del índice |

El sitemap incluye `/es`, `/en`, `/es/guide`, `/en/guide`, `/es/privacy` y `/en/privacy`. Cada página tiene su canónica y enlaces `hreflang` para ambos idiomas y `x-default` en español. `/guia` y `/guide` redirigen a `/es/guide` con HTTP 301. `/privacidad` y `/privacy` redirigen a `/es/privacy` con el mismo código. La página 404 y los endpoints `/api/ctai`, `/api/health` y `/robots.txt` no se incluyen. `BaseLayout.astro` define las etiquetas Open Graph y Twitter Card, incluye JSON-LD de `WebApplication` en la portada y enlaza el índice con `<link rel="sitemap" href="/sitemap-index.xml" />`.

Para comprobar la generación, ejecuta `pnpm run build` y revisa ambos XML en `dist/`. El servidor de desarrollo no genera estos archivos. Después del despliegue, comprueba las seis rutas públicas.

`astro.config.mjs` lee `SITE_URL` con `getEnv` y aplica `validateEnvVariable` de `astro/env/runtime` con el mismo campo declarado en `env.schema`. Las canónicas usan `Astro.site`, robots usa el contexto y `/api/ctai` pasa `site.origin` a OpenRouter como `siteUrl` para la cabecera `HTTP-Referer`; `X-Title` usa `SITE_DATA.name`. Si falta `site`, se informa un error de configuración antes de consultar proveedores. Al cambiar el dominio, actualiza `SITE_URL`, vuelve a compilar y comprueba canónicas, robots, sitemap y referer. Consulta el [contexto de Astro](https://docs.astro.build/en/reference/api-reference/#site).

## Roadmap

- [x] Añadir pruebas simuladas para normalización, errores, cancelación y streaming.
- [x] Validar y normalizar las métricas de las fuentes externas.
- [x] Propagar la señal de cancelación de la solicitud a las consultas CTI en curso.
- [ ] Ampliar la documentación con ejemplos de respuesta de cada proveedor.
- [ ] Analizar varios IoCs separados por comas, punto y coma o saltos de línea.
- [ ] Importar lotes de indicadores desde CSV.
- [ ] Añadir cuentas de usuario e historial de búsquedas y respuestas.
- [ ] Incorporar caché de consultas y análisis recientes.
- [ ] Integrar más fuentes de inteligencia de amenazas.

### Verificaciones pendientes

- [ ] Confirmar que el sitemap generado incluye únicamente las seis páginas públicas en español e inglés.
- [ ] Revisar la interfaz en ambos idiomas en móvil, tableta y escritorio.
- [ ] Auditar el rendimiento, la accesibilidad y el SEO con Lighthouse.
- [ ] Validar con un lector de pantalla la navegación, el formulario y los avisos de progreso, error y resultado.
- [ ] Revisar el análisis completo en ambos idiomas con respuestas simuladas de CTI y OpenRouter.
- [ ] Mover `@types/react` y `@types/react-dom` a `devDependencies` cuando el propietario pueda sincronizar `pnpm-lock.yaml`.
- [ ] Validar `astro check` con TypeScript 7.1+ en los archivos `.astro`, `.ts` y `.tsx` antes de activar el paso en CI.
- [ ] Tras el despliegue, comprobar que las tarjetas sociales muestran el título, la descripción y la imagen en el idioma de cada página.
- [ ] Revisar la indexación de las seis páginas en Google Search Console.

## Licencia

Distribuido bajo [GNU General Public License v3.0](LICENSE) (`GPL-3.0-only`).
