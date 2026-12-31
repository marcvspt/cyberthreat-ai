# Guía de contribución

Gracias por contribuir a CyberThreat AI, la aplicación para analizar indicadores de compromiso con fuentes CTI y generar un veredicto en español o inglés mediante OpenRouter. Esta guía describe cómo preparar tus cambios y escribir mensajes de commit consistentes.

## Preparar una contribución

1. Consulta la [organización del proyecto](README.md#organización-del-proyecto) y revisa las rutas, contratos y pruebas que afectará tu cambio.
2. Si colaboras desde un fork, crea una rama para tu cambio y mantén cada contribución enfocada en un objetivo.
3. Implementa el cambio siguiendo la estructura, los componentes y los estilos existentes.

## Entorno y dependencias

Sigue [Desarrollo local](README.md#desarrollo-local) para instalar y arrancar el proyecto. Comprueba `engines.node` y `packageManager` en [package.json](package.json). Para verificar cambios locales utiliza las claves ficticias de [.env.example](.env.example).

Conserva `pnpm-lock.yaml` y `pnpm-workspace.yaml` coherentes con las dependencias. No edites salidas generadas en `dist/`, `.astro/`, `.netlify/` ni dependencias en `node_modules/`. No incluyas archivos `.env`, credenciales ni datos personales en commits, capturas o registros.

Cuando trabajes con un agente, el propietario ejecuta las instalaciones y los comandos del proyecto. El agente prepara los cambios e indica los comandos necesarios según [AGENTS.md](AGENTS.md).

## Convenciones del proyecto

- Escribe las rutas públicas y los nombres de archivo de las páginas en inglés y en minúsculas. Separa las palabras con guiones y centraliza los enlaces en `getLinks(locale).PAGES` de `src/lib/links.ts`.
- Mantén Astro con salida `server`, componentes Astro para la estructura e islas React para la interacción y la respuesta progresiva. La configuración actual usa el adaptador Netlify; el README describe también el despliegue realizado en un VPS con Dokploy. Revisa el adaptador y el runtime antes de proponer cambios de despliegue.
- Separa proveedores en `src/lib/server/providers/`, análisis por tipo en `src/lib/server/analysis/` y orquestación en `src/lib/server/analysis.ts`. HTTP, resolución de solicitudes, SSE, OpenRouter y prompt tienen módulos propios en `src/lib/server/`. El cliente y hooks viven en `src/lib/ui/`; no deben importar código de servidor. Reutiliza `src/lib/validation/ioc.ts` y los tipos del archivo concreto en `src/lib/types/`.
- Conserva IPv4, IPv6, dominios y hashes MD5, SHA1 y SHA256. Distingue ausencia de datos, errores críticos y advertencias por fuente para mantener el análisis parcial.
- Si cambias el streaming, revisa productor y consumidor. Conserva los eventos SSE `meta`, `model`, `chunk`, `done` y `error`, o actualiza de forma coordinada el contrato, los tipos, la UI y la documentación.
- Gestiona modelos desde `src/lib/catalog/models.ts`, incluyendo selección persistida y fallback. Actualiza ambos diccionarios en `src/lib/i18n/` y conserva el idioma de la página en los enlaces y en `lang` al consultar la API. Mantén los enlaces en `src/lib/links.ts`. Usa alias con extensión real explícita, imports al archivo concreto y estilos compartidos.
- Declara las variables con `envField` en `astro.config.mjs` e importa secretos únicamente desde `astro:env/server`. Conserva las claves propias enviadas por cabeceras y el fallback a las claves del servidor; no expongas ni registres sus valores.
- Mantén las respuestas HTTP 429 y sus cabeceras. El límite de solicitudes usa memoria por proceso y no comparte contadores entre instancias.

## Qué comprobar según el cambio

Para código, configuración o contenido publicado sigue la [secuencia de verificación](README.md#verificación). Conserva el mismo `SITE_URL` al compilar y comprobar el sitio. Ejecuta `pnpm run check` por separado para cambios de análisis o contratos. Si solo editas documentación, basta con revisar las referencias y ejecutar `git diff --check`.

| Cambio | Comprobación | Evidencia esperada |
| --- | --- | --- |
| Validación y API | Prueba formatos válidos e inválidos, idioma, límite por IP y estado local | JSON de 400 y 429 con cabeceras de espera en el 429. `/api/health` devuelve 200 sin consultar proveedores |
| Contratos CTI y mapeo | Simula respuestas de los proveedores afectados, incluidos ceros, campos inválidos y errores | Métricas normalizadas y advertencias por fuente. Casos de evidencia parcial, ausencia de datos y error crítico |
| OpenRouter y SSE | Simula éxito, fallo previo al stream, desconexión, error de generación y cancelación | Secuencia de eventos esperada y evidencia conservada sin presentar texto parcial como completo |
| Claves y modelos | Usa valores ficticios para probar cabeceras, preferencias y selección al recargar | Prioridad de claves propias, persistencia opcional y retorno al modelo predeterminado ante un ID inválido |
| Interfaz y accesibilidad | Revisa formulario, configuración, carga, error y resultado en ES y EN, móvil y escritorio. Usa teclado y comprueba el foco y los avisos | Capturas sin datos sensibles, idiomas y tamaños revisados y resultado de navegación por teclado |
| Marca | Si cambian los originales, sigue [Recursos de marca](README.md#recursos-de-marca) antes del build | Diff de los cinco recursos revisado y dimensiones, SVG e ICO comprobados por `pnpm run test:site` |
| SEO, rutas y dominio | Revisa los XML, robots, redirecciones, canónicas, `hreflang` y tarjetas. Simula OpenRouter para verificar `HTTP-Referer` y `X-Title` | Seis URL públicas con el origen previsto, enlaces localizados y cabeceras coherentes con el dominio y la marca |

Para revisar cambios visuales usa `pnpm run preview` si el adaptador admite la previsualización o `pnpm run dev` durante el desarrollo.

Coloca la lógica aislada en `tests/unit/` y las interacciones entre capas en `tests/integration/`. Comparte datos ficticios en `tests/fixtures/` y utilidades en `tests/helpers/`. Las pruebas de `tests/site/` leen un build reciente. Todas las pruebas deben funcionar sin red, proveedores reales ni credenciales reales. Para cambios únicamente de documentación, verifica rutas y contratos por inspección, sin realizar análisis reales.

## Lista de revisión legal

- [ ] Contrasta los cambios con [docs/legal.md](docs/legal.md). Actualiza fuentes, finalidad, origen, datos necesarios y opcionales, destinatarios, retención, transferencias, permisos y pendientes del titular. No incluyas datos reales en las pruebas.
- [ ] Sincroniza textos ES/EN, fecha de revisión, contacto, inventario y avisos anteriores a la recogida. Distingue información, contrato y preferencias. Justifica cada excepción antes de activar una tecnología.
- [ ] Verifica los seis alias 301 sin seguir el salto, el fragmento en Location y el cambio de idioma. Revisa las seis canónicas, alternativos, robots, XML, pie y contenido legal sin JS, teclado, foco y 320 px y escritorio en tema oscuro.
- [ ] Con perfil limpio, inspecciona red y almacenamiento antes de elegir, tras rechazar, guardar, recargar y retirar cada opción, y ante bloqueo o errores. Simula API y SSE. Comprueba que olvidar no borra la sesión y limpiar detiene el envío de claves propias. Adjunta solo evidencias anonimizadas.
- [ ] Sigue la secuencia de verificación del README y separa lo observado en local de lo pendiente en alojamiento, proxy y proveedores.

## Documentación

Actualiza [README.md](README.md) y [.env.example](.env.example) cuando cambie el esquema de entorno. Actualiza el README si cambian comandos, configuración, endpoints o comportamiento público, y [AGENTS.md](AGENTS.md) si cambian arquitectura, contratos, variables o convenciones.

Sincroniza los ejemplos HTTP y SSE con sus contratos. Si cambia el recorrido de análisis, actualiza la guía en ambos idiomas. Si cambia el tratamiento de datos, revisa también privacidad. Mantén los textos en `src/lib/i18n/es.ts` y `src/lib/i18n/en.ts` y el cuerpo legal estático en `src/lib/i18n/legal.ts`. Al mover una sección, conserva su ancla anterior y revisa los enlaces entrantes.

## Mensajes de commit

Usa un prefijo con inicial mayúscula, seguido de dos puntos, un espacio y una descripción breve en español:

```text
Prefijo: descripción del cambio
```

Conservamos `Fix:` para corregir errores y `Feature:` para añadir funcionalidad. Usa los siguientes prefijos según el propósito principal del cambio:

| Prefijo | Cuándo usarlo | Ejemplo |
| --- | --- | --- |
| `Fix:` | Corregir un error de comportamiento o presentación. | `Fix: corrige la validación de dominios` |
| `Feature:` | Añadir una funcionalidad. | `Feature: agrega una fuente de inteligencia` |
| `Refactor:` | Reorganizar código sin cambiar su comportamiento. | `Refactor: simplifica el consumo de eventos SSE` |
| `Style:` | Ajustar el formato del código, como espacios o indentación. | `Style: unifica la indentación de componentes` |
| `UI:` | Modificar el diseño o la presentación visual. | `UI: ajusta el espaciado del encabezado` |
| `Docs:` | Añadir o actualizar documentación. | `Docs: agrega la guía de contribución` |
| `Test:` | Añadir o modificar pruebas. | `Test: cubre los indicadores inválidos` |
| `Perf:` | Mejorar el rendimiento. | `Perf: reduce el tamaño de las imágenes` |
| `Build:` | Modificar dependencias o configuración de compilación. | `Build: actualiza las dependencias de Astro` |
| `CI:` | Modificar automatizaciones de integración o despliegue. | `CI: agrega la validación de producción` |
| `Chore:` | Realizar mantenimiento que no encaje en los anteriores. | `Chore: actualiza los archivos ignorados` |
| `Revert:` | Deshacer un cambio anterior. | `Revert: revierte el cambio del menú` |

Puedes indicar el área entre paréntesis cuando ayude a identificar el cambio:

```text
Feature(sources): agrega un proveedor CTI
Fix(streaming): corrige el cierre del análisis
Docs(readme): actualiza los requisitos de Node
```

- Escribe descripciones concretas, como «corrige la validación de IPv6», en lugar de «varios cambios».
- Usa verbos como «agrega», «corrige», «actualiza» o «elimina» y evita el punto final en el título.
- Usa `Style:` para formato del código y `UI:` para cambios visuales. Si corriges un defecto visual, usa `Fix:`.
- Separa cambios independientes en commits distintos. Si un cambio necesita varios archivos, pueden formar parte del mismo commit.
- Para explicar una decisión o un cambio incompatible, añade detalles en el cuerpo del commit después de una línea en blanco.

Estos prefijos son la convención del proyecto. Mantén `Fix:` y `Feature:` en lugar de alternarlos con `fix:` y `feat:`.

## Entrega

- Revisa `git status`, los cambios preparados y sin preparar y los archivos nuevos. Ejecuta `git diff --check`.
- Indica qué comprobaste, los resultados y cualquier verificación pendiente.
- Abre un pull request que explique qué cambia, por qué y cómo lo verificaste. Incluye capturas si modificas la interfaz y enlaza el issue relacionado cuando exista.
