# Instrucciones para agentes

<a id="proyecto-y-entorno"></a>

## Contexto del proyecto

CyberThreat AI es una aplicación en español e inglés para analizar indicadores de compromiso con proveedores CTI y generar un veredicto vía OpenRouter. Utiliza Astro con salida `server`, adaptador Netlify, React, TypeScript estricto y Tailwind CSS mediante Vite. Consulta el [README](README.md) para el uso y [Desarrollo local](README.md#desarrollo-local) para preparar el entorno.

## Antes de editar

- Revisa `git status`, los diffs preparados y sin preparar y los archivos nuevos relacionados con la tarea.
- Lee el README y los archivos afectados antes de editar. Conserva los cambios previos del usuario y limita los cambios al objetivo solicitado.
- Mantén las instrucciones y las decisiones de implementación coherentes con las tecnologías y versiones declaradas en `package.json`, `astro.config.mjs` y el código actual. Revisa esos archivos antes de asumir convenciones de otra versión o introducir herramientas nuevas.

## Responsabilidades y comandos

- El usuario ejecuta todos los comandos de pnpm, incluidos `install`, `add`, `update`, `run`, `build`, `dev`, `preview`, `exec` y `dlx`. El agente solo debe indicar el comando exacto necesario y explicar para qué sirve; no debe ejecutarlo ni sustituirlo por npm, yarn u otra herramienta para realizar la misma acción. Cualquier instalación de dependencias o herramientas también la realiza el usuario.
- Desde la raíz usa `pnpm install` para instalar, `pnpm run dev` para desarrollo, `pnpm run preview` para previsualizar y `pnpm run astro` para la CLI. Conserva TypeScript 7.1+ y `@types/node`. El comando local `pnpm run check` ejecuta `astro check`. Mantén el paso comentado en CI hasta validar su compatibilidad con TypeScript 7.1+.
- No hay script de lint configurado. Distingue las comprobaciones realizadas de las pendientes.
- Conserva los comandos nativos de Astro con sus opciones actuales. Solo el propietario decide si personalizarlos. Consulta la [tabla de comandos](README.md#comandos) para sus requisitos y efectos.
- No hagas commits, publiques, despliegues ni realices envíos externos sin autorización explícita.

<a id="organización-del-código"></a>

## Organización y manifiesto

- Trabaja con Node.js >= 26.0.0 y la versión de pnpm indicada en `package.json`. La versión de pnpm se define solo en `packageManager` de `package.json`. Conserva `pnpm-lock.yaml` y `pnpm-workspace.yaml`.
- Conserva configuraciones y manifiestos en la raíz, operaciones manuales de Node en `scripts/<ámbito>/`, originales en `src/assets/` y recursos de URL estable en `public/`. No hay base de datos local de aplicación.
- Mantén `package.json` con dos espacios y salto final. Sigue `orderManifest` de [templates-astro](https://github.com/marcvspt/templates-astro) para ordenar `name`, `version`, `private` si existe, `description`, `license`, `type`, `packageManager`, `engines`, `scripts`, `dependencies` y `devDependencies`. Conserva los campos adicionales, ESM, versiones exactas y clasificación. Ordena cada grupo de dependencias con `Object.keys(...).sort()`.
- Ordena los scripts existentes según `dev`, `build`, `preview`, `start`, `check`, `lint`, `lint:fix`, `format`, `format:check`, `test`, `test:site`, `test:e2e`, `db:seed:dev`, `db:seed:prod` y `db:seed:key`. Después van los propios en orden alfabético y al final `astro`. Omite los ausentes.

### Rutas, módulos e imports

- `src/pages/index.astro` redirige a `/es` con HTTP 301. `src/pages/[locale]/` prerenderiza las portadas con `App.tsx` y `client:load`, la guía y la página legal en ambos idiomas. Usa `BaseLayout.astro`, rutas y archivos en inglés y minúsculas con guiones entre palabras, y `getLinks(locale).PAGES` de `src/lib/links.ts`.
- `src/components/` contiene la interfaz. `src/lib/ui/` reúne los hooks de análisis, persistencia de claves y modelo, y la validación de metadatos. `src/lib/sse.ts` lee SSE en el navegador y el servidor. El renderizador de Markdown se carga bajo demanda cuando hay texto generado.
- `src/pages/api/ctai.ts` gestiona el endpoint GET, el rate limit por IP y las respuestas JSON/SSE; `src/pages/api/health.ts` expone el estado.
- `src/lib/server/request.ts` resuelve modelos, tipo de IoC y claves; `http.ts` gestiona JSON e IP del cliente; `analysis.ts` orquesta las fuentes y detecta ausencia de datos; `sse.ts` formatea eventos y el flujo sin datos; `openrouter.ts` produce la respuesta de IA. El prompt vive en `src/lib/server/prompts/analysis.ts`. Importar cada archivo directamente; no crear barrels ni importar módulos `server/` desde el navegador.
- `src/lib/validation/ioc.ts` centraliza la validación con Zod importado desde `astro/zod`. No mantener expresiones regulares paralelas ni validadores heredados sin consumidores.
- `src/lib/server/analysis/` coordina consultas por IP, dominio o hash. `src/lib/server/providers/` consulta, valida y normaliza métricas de CTI y contiene el guard compartido. Conserva esa separación. OpenRouter recibe el indicador, su tipo, métricas normalizadas y advertencias propias en un mensaje separado de las instrucciones.
- `src/lib/types/` separa contratos de análisis y streaming (`analysis.ts`), claves (`api-keys.ts`), modelos (`model.ts`) y sitio/enlaces (`site.ts`). Importar tipos del archivo concreto, sin reexportarlos desde hooks o módulos de ejecución. `src/lib/catalog/models.ts` centraliza `AVAILABLE_MODELS`, `DEFAULT_MODEL` e `isAllowedModel`, compartidos por UI y servidor.
- `src/lib/site.ts` contiene `SITE_DATA` con la marca y descripción predeterminadas. `src/lib/links.ts` reúne enlaces del encabezado, redes, recursos externos y licencia mediante el contrato `id`, `label`, `href`. No duplicar URLs en componentes ni el dominio en los datos del sitio. `src/styles/global.css` mantiene los estilos globales.
- `src/lib/i18n/locale.ts` resuelve `es` y `en`. Mantén sincronizados los diccionarios tipados `es.ts` y `en.ts`. Usa `getLocaleDict` en Astro y `useLocaleDict` dentro de `LocaleProvider` en React. Los códigos, IDs y cabeceras son independientes del idioma. Conserva los prompts en `src/lib/server/prompts/analysis.ts`.
- Usa siempre los alias configurados en `tsconfig.json`: `@/pages/*`, `@/layouts/*`, `@/components/*`, `@/assets/*`, `@/styles/*` y `@/lib/*`. Incluye la extensión real explícita e importa el archivo concreto, sin barrels ni resolución implícita de directorios. No uses rutas relativas para código interno de `src/`, incluidos tipos y estilos; la configuración ejecutada fuera de Astro conserva rutas relativas compatibles con Node. Los paquetes externos y módulos de Astro conservan sus nombres originales. Respeta el estilo del archivo que edites.

<a id="claves-y-configuración"></a>

## Variables de entorno

- Dentro de Astro, declara y valida las variables mediante `env.schema` y `envField` en `astro.config.mjs`. Impórtalas desde `astro:env/server` o `astro:env/client` según su contexto. No uses `process.env`, `import.meta.env` ni lecturas manuales de `.env` en la aplicación. Nunca expongas secretos al cliente.
- Mantén `NODE_ENV` obligatorio en `env.schema` mediante `envField.enum` de servidor con acceso `secret` y valores `development`, `test` y `production`. Para cada función exclusiva de desarrollo de la aplicación, declara una bandera `DEV_*` con `envField.boolean({ context: 'server', access: 'secret', default: false })`. Importa ambas variables desde `astro:env/server` y habilita la función solo si `NODE_ENV === 'development'` y su bandera es `true`. Añade cada bandera cuando exista la función correspondiente.
- No publiques ni registres valores de `.env`, claves del usuario o cabeceras de autenticación. No muevas secretos del servidor a módulos importados por el cliente.
- No versionees `dist/`, `.astro/`, `.netlify/`, `node_modules/` ni archivos de entorno privados. Mantén `.env` y `.env.*` ignorados salvo `.env.example`, que debes sincronizar con `env.schema` usando valores ficticios.

### Scripts auxiliares

- Fuera de Astro usa módulos ESM, rutas relativas a `import.meta.url` y APIs nativas de Node.js. Lee el entorno del proceso con `process.env`. No importes `astro:env/*`. Documenta la ayuda y los errores de argumentos.
- Si un auxiliar necesita un archivo, fija su ruta en `package.json`. El usuario, CI y otros scripts invocan `pnpm run <script>` con argumentos funcionales únicamente. Evita solicitar o buscar la ruta en el código. Distingue destinos con `:dev` y `:prod` solo cuando proceda. Aplica también esta regla a futuros `security:*`.
- Todos los scripts personalizados de `package.json` deben empezar con `node --env-file=<archivo>`. Conserva los comandos nativos de Astro sin cambios.
- Usa `.env.example` para `test`, `assets:brand`, `ci` y `security`. Usa `.env` para `test:site` con el mismo `SITE_URL` del build. GitHub Actions copia el ejemplo a `.env` antes de verificar el sitio. Las variables del proceso tienen prioridad.

## Base de datos y API

- Cuando sea necesario actualizar la base de datos de producción, entrega las consultas SQL directamente en el chat, en un bloque de código `sql` listo para que el usuario lo revise y ejecute. No generes archivos para entregar esas consultas, incluidos archivos `.sql` o de migración, ni las ejecutes en producción por tu cuenta.

### Solicitudes, claves y límites

- Mantén la interfaz y el análisis en español e inglés. `/api/ctai` admite `lang=es` (predeterminado) y `lang=en`. Rechaza otros valores con HTTP 400.
- Conserva el soporte para IPv4, IPv6, dominios, MD5, SHA1 y SHA256, y los subtipos mostrados en la UI.
- `useApiKeys` mantiene las claves nuevas en memoria por defecto. Se guardan en localStorage solo si el usuario lo elige, se respetan las preferencias existentes y se envían por cabeceras `X-OpenRouter-Key`, `X-VT-Key`, `X-AbuseIPDB-Key` y `X-Polyswarm-Key`. Conserva el fallback a las claves del servidor.
- El rate limit usa `RateLimiterMemory` de `rate-limiter-flexible` en `/api/ctai`, con `RATE_LIMIT_POINTS` y `RATE_LIMIT_DURATION` como enteros positivos en `env.schema`. Usa `APIContext.clientAddress` del adaptador y un contador `unknown` cuando falta una dirección válida. El estado es local a cada proceso. Al cambiar el runtime o el número de instancias, verifica el origen de la IP y si se necesita un contador compartido. Conserva las respuestas 429 y sus cabeceras.
- Evita consultas reales a proveedores para verificar cambios de documentación; pueden consumir cuota o generar cargos.

### Análisis y streaming

- Si modificas el streaming, revisa productor y consumidor. `meta` contiene `sources` y `hasEvidence`, `model` identifica el modelo real, `chunk` transporta el contenido visible, `done` cierra el análisis y `error` informa fallos de IA después de `meta`. Mantén coordinados los eventos, tipos, UI y documentación.
- Conserva los plazos de las consultas externas, incluida la lectura de sus cuerpos. Las consultas CTI tienen 10 segundos cada una y OpenRouter tiene 60 segundos en total. Propaga la señal de la solicitud a ambas etapas y cancela OpenRouter si se cancela el stream de salida. Distingue `model_error`, `empty_response`, `token_limit` y `content_filter` sin presentar informes incompletos como terminados. Si el stream de OpenRouter se corta antes de `[DONE]`, emite `error`. Filtra los errores de proveedores y limita el Markdown generado a texto formateado. La interfaz crea los enlaces a fuentes desde el catálogo propio.
- Conserva las advertencias por fuente y el comportamiento de análisis parcial; distingue ausencia de datos de errores críticos.
- Guarda el modelo solo si el usuario activa la opción de recordarlo. Mantén separada la preferencia de claves. Revisa privacidad y términos en ambos idiomas al cambiar el tratamiento de datos.
- Al cambiar modelos, revisa la lista compartida, la selección persistida y el fallback del servidor.

<a id="convenciones-y-contratos"></a>

## Implementación

<a id="coherencia-con-las-tecnologías-y-el-despliegue"></a>

### Renderizado, interfaz y accesibilidad

- Respeta la arquitectura de Astro: páginas y endpoints en `src/pages/`, componentes `.astro` para la estructura del sitio e islas React para la interacción. Mantén las directivas de hidratación y la separación entre código de servidor y cliente.
- Prioriza Astro SSR para el renderizado, la obtención de datos y la lógica que puedan resolverse en el servidor cuando tenga sentido para la funcionalidad. Prefiere componentes `.astro` para contenido que no necesita interacción en el navegador y limita la hidratación y el JavaScript enviado al cliente a lo necesario. Usa islas React para estado interactivo, APIs del navegador y actualización progresiva de la respuesta SSE; conserva esas capacidades al decidir qué mover al servidor.
- Utiliza Tailwind CSS 4 mediante `@tailwindcss/vite` y los estilos existentes en `src/styles/global.css`; no introduzcas configuración propia de otra versión sin que el cambio lo requiera.
- Mantén los hooks y componentes compatibles con React y SSR; accede a APIs del navegador después del montaje o desde acciones del usuario cuando corresponda.
- Mantén la UI coherente entre todas las secciones de la aplicación: reutiliza los componentes, estilos y tokens del tema existentes para colores, tipografía, espaciado, botones, formularios, paneles y mensajes de estado. Conserva patrones de interacción, estados de carga y error, accesibilidad y comportamiento responsive consistentes. Antes de añadir o modificar una sección, revisa las secciones relacionadas y evita introducir variantes visuales o componentes duplicados sin una necesidad funcional.
- Comprueba navegación por teclado, foco visible y avisos accesibles de progreso, error y resultado en ambos idiomas.

### Contrato legal

- Una página prerenderizada por idioma en `src/pages/[locale]/legal.astro`, legible sin JS. Conserva un main y H1, resumen, fecha editorial real, responsable y contacto, índice, H2 enfocables en orden `terms`, `privacy`, `cookies`, H3 equivalentes, inventario y regreso. Mantén `LEGAL_IDS`, `LEGAL_REVIEW`, `OPERATOR` y `getLinks(locale).LEGAL_LINKS` en `src/lib/links.ts`, textos largos en `src/lib/i18n/legal.ts` y etiquetas en ambos diccionarios. Reutiliza LegalLinks en el índice y todos los pies. Conserva el fragmento al cambiar idioma.
- Mantén los seis alias legales como endpoints 301 directos con fragmento en Location, fuera del sitemap. Verifica los handlers, HTML y proxy. No reintroduzcas el generador dinámico de dos páginas ni dupliques redirecciones en el adaptador.
- Revisa [la matriz](docs/legal.md), textos y avisos previos al cambiar campos, finalidades, modelos, proveedores, claves, almacenamiento, límites, registros, alojamiento, jurisdicción o identidad. No afirmes bases, contratos ni plazos sin evidencia. Mantén inventario y preferencias en `src/lib/ui/preferences.ts`. Documenta la necesidad por finalidad. Antes de añadir usos sujetos a consentimiento, bloquea lecturas, escrituras y peticiones hasta la elección y prueba rechazo, retirada y errores. No confundas olvidar con dejar de enviar.
- Ejecuta la revisión de CONTRIBUTING con datos ficticios y sin consultas reales. La validación del titular y del despliegue sigue siendo necesaria antes de publicar.

### Sitemap y SEO

- `astro.config.mjs` registra `@astrojs/sitemap` y define `site` desde `SITE_URL`, variable pública obligatoria de servidor. Antes de disponer de `astro:env/server`, usa `getEnv` y `validateEnvVariable` de `astro/env/runtime` con el campo del esquema. Define el origen HTTP o HTTPS sin subruta. Si falta `SITE_URL` en el proceso, `astro.config.mjs` usa `loadEnvFile` de Node para cargar `.env` si existe, sin sobrescribir el entorno. El sitemap se genera durante `pnpm run build`.
- `src/pages/robots.txt.ts` anuncia `/sitemap-index.xml` usando `site`; `BaseLayout.astro` enlaza el índice y define metadatos, canónicas, tarjetas sociales y JSON-LD de la portada. El sitemap incluye únicamente `/es`, `/en`, `/es/guide`, `/en/guide`, `/es/legal` y `/en/legal`. Revisa canónicas y alternativos `hreflang` por idioma. Mantén `noindex` en las API y la 404.
- El layout genera canónicas mediante `Astro.site`; robots usa el contexto; `/api/ctai` pasa `site.origin` a `createOpenRouterStream` como `siteUrl` para el referer. El título enviado a OpenRouter usa `SITE_DATA.name`. La ausencia de `site` genera un error de configuración antes de consultar proveedores. Al cambiar el dominio, actualizar `SITE_URL`, recompilar y comprobar canónicas, robots, sitemap y referer.
- Para regenerar los recursos de marca desde `src/assets/icon.svg` y `src/assets/signal.svg`, utiliza `pnpm run assets:brand` desde la raíz. Mantén `scripts/assets/brand.mjs` como operación manual fuera de instalación, dev, build y CI y revisa los resultados en `public/`. El pie incluye marca, redes, navegación, proyecto y licencia, sin listado de tecnologías.
- No edites manualmente los XML generados ni incluyas endpoints de API en el sitemap.

### Despliegue

- El README describe un despliegue en un VPS de CubePath con Dokploy y el dominio `https://ctai.marcvspt.tech`; la configuración actual de Astro utiliza el adaptador Netlify. Distingue el despliegue documentado del adaptador configurado: no deduzcas que el sitio está alojado en Netlify solo por el adaptador. Si una tarea depende del entorno de producción, contrasta la configuración disponible y aclara cualquier discrepancia antes de hacer cambios que dependan de ella.
- Al cambiar Node.js, contrasta `engines.node` con los dos workflows y `build.environment.NODE_VERSION` en `netlify.toml`. Este valor se aplica al build de Netlify.

<a id="verificación-y-documentación"></a>

## Pruebas y validación

- `pnpm run test` reúne lógica aislada en `tests/unit/` e integración local entre capas en `tests/integration/` con `node:test` y `node:assert/strict`, sin depender de `dist/`. Comparte datos ficticios en `tests/fixtures/` y soporte en `tests/helpers/`. `register-aliases.mjs` resuelve `@/` hacia `src/` y bloquea `fetch` sin simular. Prohibido usar red, proveedores o credenciales reales en las pruebas.
- `pnpm run test:site` lee un build reciente. Usa el mismo `SITE_URL` en el entorno del proceso para compilar y verificar. Revisa `tests/site/site.test.mjs` al cambiar rutas, sitemap, redirecciones, metadatos localizados o imágenes de marca. Mantén cada caso bajo un único comando y actualiza los patrones entre comillas dobles si cambia la estructura.
- Mantén `--import ./tests/helpers/register-aliases.mjs` y los patrones `"tests/unit/**/*.test.ts"` y `"tests/integration/**/*.test.ts"` en `test`. Reserva `"tests/site/**/*.test.mjs"` para `test:site`.
- En cada push y pull request, `.github/workflows/ci.yml` instala con lockfile congelado y ejecuta `pnpm run test`, `pnpm run build` con claves ficticias y `pnpm run test:site` en ese orden. Mantén los análisis de dependencias, código y secretos en `.github/workflows/security.yml`.
- Mantén `scripts/ci/ci.mjs` y `scripts/ci/security.mjs` sincronizados con los pasos, variables ficticias e imágenes de los workflows. El propietario ejecuta `pnpm run ci` para instalar con lockfile congelado y verificar el sitio, y `pnpm run security` para auditar dependencias y analizar código y secretos con Git y Docker en modo Linux. Conserva la comprobación del motor, el análisis local de archivos sin commit y el filtrado de resultados de TruffleHog sin red.
- Para cambios de código o configuración, indica al usuario que ejecute desde la raíz `pnpm run test`, `pnpm run build` y `pnpm run test:site`, en ese orden. Para cambios de análisis o contratos, indica también `pnpm run check` por separado. Si el usuario comparte la salida, distingue los errores previos de los introducidos. Informa qué comprobaciones quedan pendientes.
- Para cambios de documentación, comprueba que rutas, comandos y comportamiento descritos coincidan con el código, y ejecuta `git diff --check`.
- Si cambia el sitemap, comprueba los XML generados y las URLs del dominio configurado. Para cambios de interfaz, revisa la pantalla y los estados de carga, error y respuesta cuando sea posible.

## Documentación y entrega

- Actualiza el README cuando cambien configuración, comandos, endpoints o comportamiento público. Resume los cambios, la verificación realizada y cualquier limitación pendiente.
- Actualiza también este `AGENTS.md` en la misma tarea cuando haya cambios importantes en arquitectura, tecnologías, versiones que afecten las instrucciones, organización de archivos, comandos, contratos de API/SSE, variables de entorno, rate limit o despliegue. Corrige o elimina instrucciones obsoletas y mantén la coherencia entre este archivo, el README y la implementación. No es necesario modificarlo por cambios menores que no afecten las instrucciones.

### Contribuciones y mensajes de commit

- Seguir [CONTRIBUTING.md](CONTRIBUTING.md) para preparar contribuciones y redactar mensajes de commit; esa guía define el formato, los prefijos y la separación de cambios independientes.
- Al entregar cambios, incluir siempre una recomendación de mensaje de commit para los cambios de la tarea. Si se solicita cubrir todos los cambios pendientes, revisar `git status`, los diffs preparados y sin preparar y los archivos nuevos no ignorados antes de redactarla.
- Recomendar un mensaje no autoriza realizar el commit ni publicar cambios.
