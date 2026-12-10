# Auditoría final de entrega

Ámbito local de la misión 7.6. Se revisó el código, se compiló una copia aislada y se comprobaron flujos contra un PostgreSQL desechable. La URL existente de Railway fue aportada para la entrega. La actualización final y la revisión del entorno de producción quedan pendientes.

## Matriz de cumplimiento

| Requisito obligatorio | Estado y evidencia |
| --- | --- |
| CRUD de propiedades con interfaces | Implementado. El [panel del agente](../src/app/dashboard/agente), [editor](../src/features/agent/property-editor.tsx) y [detalle del agente](../src/features/agent/property-detail.tsx) cubren alta, lectura, edición y borrado de borrador. El flujo HTTP verificó las cuatro operaciones. |
| Título obligatorio, descripción, ciudad y zona | Implementado. [Esquema](../src/features/properties/property.schema.ts), [política textual](../src/features/properties/property-text.ts) y restricciones de texto de la [migración inicial](../prisma/migrations/20261210130231_initial_schema/migration.sql). Hay pruebas unitarias de normalización, caracteres y límites. |
| Imagen principal opcional mediante URL | Implementado. [Esquema de entrada](../src/features/properties/property.schema.ts) y [componente de imagen](../src/features/public-portal/property-photo.tsx). La URL exige HTTPS y excluye credenciales. |
| Fecha de publicación registrada al aprobar | Implementado. [Servicio de revisión](../src/server/properties/review.service.ts) asigna la fecha. La publicación y la fecha se comprobaron por HTTP. |
| Nombre del agente y categoría | Implementado. La [proyección pública](../src/server/properties/property.select.ts) incluye ambos. El precio y el catálogo usan la categoría de PostgreSQL. |
| Precio en USD y equivalente en BOB | Implementado. [Prisma Decimal](../src/server/properties/property-pricing.ts), [restricción de conversión](../prisma/migrations/20261211090000_property_operations_and_currency/migration.sql) y [presentación](../src/features/properties/property-prices.tsx). Se verificaron importes por HTTP y reglas de redondeo en unitarias. |
| Listado, detalle público y búsqueda por título | Implementado. Rutas de [catálogo](../src/app/%28publico%29/propiedades/%28catalogo%29/page.tsx) y [ficha](../src/app/%28publico%29/propiedades/%5Bid%5D/page.tsx). La consulta de interfaz usa `listPublicCatalogProperties` y busca por título. Búsqueda y navegación verificadas en Playwright MCP en la misión 7.5. |
| Correo, contraseña y ausencia de registro público | Implementado. [Login](../src/app/api/auth/login/route.ts), credenciales verificadas con [bcrypt](../src/server/auth/auth.service.ts) y [conjunto de rutas](API.md). Se comprobó el acceso con ambos roles. |
| Propiedades privadas aisladas por agente | Implementado. [Servicio de propiedades](../src/server/properties/property.service.ts) restringe consultas y mutaciones por agente. La prueba local verificó que otro agente recibe 404 al consultar o editar. |
| Panel y flujo del supervisor | Implementado. [Panel](../src/app/dashboard/supervisor/page.tsx) y [servicio de revisión](../src/server/properties/review.service.ts). El flujo local incluyó devolución, corrección, reenvío y aprobación. |
| Borrador, en revisión, devuelta y aprobada | Implementado. [Enum Prisma](../prisma/schema.prisma) y [transiciones](WORKFLOWS.md). Se verificaron los cuatro estados y el historial persistido. |
| Observaciones al devolver, corrección y reenvío | Implementado. [Esquema de revisión](../src/features/properties/review.schema.ts) y comprobación HTTP de rechazo sin observaciones y devolución con observaciones. |
| Publicación exclusiva de aprobadas | Implementado. [Alcance de publicación](../src/server/properties/property.service.ts) y proyecciones explícitas. Se verificaron seis aprobadas iniciales, exclusión de borrador y devuelta, y visibilidad tras aprobar. |
| Validación frontend y backend | Implementado. El [editor](../src/features/agent/property-editor.tsx) y los [Route Handlers](../src/app/api) usan esquemas compartidos y verificación de reglas en servidor. |
| Migraciones y seeders | Verificado. Se aplicaron las cuatro [migraciones](../prisma/migrations) desde cero y se ejecutó [el seed](../prisma/seed.ts) dos veces sin cambios en el segundo pase. |
| Credenciales de demostración | Verificado. [Cuentas declaradas y acceso](../README.md#inicio-rápido-y-cuentas-de-demostración), con acceso HTTP local de dos agentes y un supervisor. |
| API de tipo de cambio en servidor | Implementado en el [servicio de tasa](../src/server/exchange-rate/exchange-rate.service.ts). Se verificó la integración HTTP y la conversión con un proveedor de prueba local. La disponibilidad real del proveedor en producción queda pendiente. |
| Next.js, React, TypeScript, PostgreSQL, Prisma y Node.js | Verificado con [lockfile](../package-lock.json), [runtime](../.node-version), [Compose](../compose.yaml) y build de producción. |
| Documentación y despliegue | Documentación completa. [Instalación](../INSTALL.md), [Dockerfile](../Dockerfile) y [Railway IaC](../.railway/railway.ts) están en el repositorio. La actualización y verificación de la URL existente se harán después de esta misión. |

**Ampliaciones.** El catálogo incluye venta, alquiler y anticrético, monto original en USD o BOB, filtros adicionales, características, comodidades, contacto comercial y ubicación referencial. Las visitas incluyen solicitud pública, agenda privada del agente, deduplicación y disponibilidad. La sesión incluye aviso de expiración y renovación con tope absoluto. La interfaz incorpora navegación responsive e imágenes ilustrativas identificadas.

## Seguridad

| Área | Control observado o comprobado |
| --- | --- |
| Sesión | [JWT HS256 y cookie](../src/server/auth/session.ts) con validación de firma, emisor, audiencia y vigencia. La cookie es HttpOnly, SameSite=Lax y Secure en producción. Se verificaron sus atributos localmente y se probaron los límites de 15 minutos y 8 horas mediante unitarias. Los eventos entre pestañas usan un marcador, no el token. |
| Roles, pertenencia e IDOR | [Autorización en servidor](../src/server/auth/authorization.ts), filtros de propiedad por agente, 404 fuera de alcance y rol exigido en mutaciones. Pruebas HTTP de acceso cruzado para propiedades y citas. |
| Mass assignment y Zod | Esquemas estrictos para escrituras y mapeo explícito al persistir. Se verificó 422 ante campos de estado enviados por el cliente. Cuerpo JSON acotado durante la lectura y errores HTTP estructurados. |
| Inyección SQL | Las consultas ordinarias usan Prisma. Los dos bloqueos SQL de [visitas](../src/server/appointments/appointment.service.ts) usan plantillas parametrizadas de `$queryRaw`. |
| XSS y medios | React imprime textos mediante interpolación. La revisión no encontró `dangerouslySetInnerHTML` en la aplicación. Las fotos externas HTTPS se cargan directamente en el navegador y conservan un fallback. |
| CSRF | [Validación de origen exacto](../src/server/security/origin.ts) para mutaciones, incluso login, logout y renovación. La renovación desde un origen distinto fue rechazada con 403. |
| Frecuencia y errores | [Límite de login por correo](../src/server/security/rate-limit.ts), [límites de visita](../src/server/appointments/appointment-rate-limit.ts) por instancia y honeypot. [Errores internos](../src/server/http/errors.ts) sin stack, cuerpo de solicitud ni datos de contacto en la respuesta o el log de la API. |
| Datos públicos | [Proyecciones explícitas](../src/server/properties/property.select.ts). Los visitantes quedan en la agenda del agente propietario. La disponibilidad solo devuelve hora y estado. La respuesta de solicitud no devuelve ID ni contacto. |
| Concurrencia | Propiedades con transacción y actualización condicionada por estado y, donde corresponde, versión temporal. Citas con bloqueo por agente e índices parciales. Dos aprobaciones concurrentes y dos confirmaciones competidoras produjeron un éxito y un conflicto en cada caso. |
| Cabeceras y dependencias | [Configuración Next.js](../next.config.ts) y respuesta real del build con CSP, HSTS, X-Frame-Options, Referrer-Policy y nosniff. `npm audit` reportó cero avisos para el lockfile en esta ejecución. |
| Secretos y archivos | Se contrastaron nombres de archivos versionados y patrones de credenciales sin mostrar valores. La plantilla de variables contiene marcadores y las contraseñas del seed son públicas y exclusivas de demostración. `.env`, el Prisma generado y el enlace local de Railway se excluyen de Git. |

### Hallazgos y riesgos

| Nivel | Estado | Evidencia e impacto |
| --- | --- | --- |
| MEDIO | Corregido | Login y varias mutaciones JSON podían leer el cuerpo completo antes de validar. [El lector compartido](../src/server/http/request.ts) acota el tamaño predeterminado a 64 KiB y [login](../src/app/api/auth/login/route.ts) a 4 KiB. Se conservan los límites de cita y se cubren los cuerpos sin `Content-Length`. |
| BAJO | Corregido | El enlace local de Railway podía aparecer como archivo nuevo. [.gitignore](../.gitignore) excluye el estado local de la CLI y conserva el IaC. [.dockerignore](../.dockerignore) excluye la configuración local del editor del contexto de la imagen. |
| ALTO | Condicionado al uso real | Las cuentas de demostración tienen contraseñas públicas y el supervisor puede ver propiedades de varios agentes. Mantén el entorno de evaluación separado de datos privados reales y verifica la política de cuentas antes de habilitar un entorno operativo. |
| MEDIO | Limitación conocida | Los límites de frecuencia son por instancia, se reinician con el proceso y no protegen la lectura pública de disponibilidad. En operación, un control compartido o de borde mitigaría abuso, ráfagas de consultas y distribución de intentos. |
| MEDIO | Limitación conocida | El cierre de sesión retira la cookie y una copia previa del JWT puede conservar su vigencia hasta expirar. La revocación inmediata requeriría estado de sesión. |
| MEDIO | Limitación conocida | Las citas conservan datos de contacto y no disponen de un plazo automático de retención. Antes de admitir datos reales define acceso operativo, retención y eliminación. |
| MEDIO | Riesgo operativo | El proveedor de cambio es único y la vigencia real queda pendiente de comprobar en Railway. Las fotos externas dependen de terceros y pueden mostrar el fallback si no cargan. |
| BAJO | Limitación conocida | La CSP conserva `unsafe-inline` para el arranque de Next.js y estilos existentes. Una política con nonces requeriría integrar su propagación y revisar el renderizado. |
| BAJO | Aviso comprobado | `npm ci` emitió aviso de fin de soporte de ESLint 9.39.5. Se conserva la versión fijada en esta entrega. |

## Verificación reproducible

| Ejecución | Resultado |
| --- | --- |
| `npm ci --include=dev` en copia limpia | Correcto con Node 24.22.1 y npm 11.19.1. |
| `npm run typecheck`, `npm run lint`, `git diff --check` | Correctos. |
| `npm audit` | 0 avisos según el resultado del registro consultado. |
| `npm run db:validate` | Esquema válido. |
| `npm run build` | Correcto con Webpack, Prisma 7.10.1 y URL ficticia. El build local también arrancó con puerto explícito y respondió al healthcheck. |
| Pruebas unitarias | 20 correctas en cinco archivos con la condición `react-server`. |
| SQL en PostgreSQL desechable | Cuatro migraciones. Diez propiedades de demostración, seis aprobadas. La segunda ejecución del seed conservó el contenido de las siete tablas. |
| HTTP en el build local | Acceso de ambos roles, sesión, origen, cabeceras, límites y aislamiento. Alta, envío, devolución, edición, reenvío, aprobación y publicación. Borrado lógico de borrador. Habilitación de una sola aprobación y una sola cita al competir. |
| Interfaz | La revisión de diseño de la misión 7.5 usó Playwright MCP a 1440, 820 y 390 px. La misión 7.6 comprobó el login correcto y el rechazo de credenciales inválidas con Playwright MCP, y revisó el ancho del formulario en las mismas resoluciones. Las capturas públicas proceden de la misión 7.5. |

Para reproducir, usa las [instrucciones de instalación](../INSTALL.md) y un contenedor nuevo de PostgreSQL con puerto local distinto del entorno de trabajo. Ejecuta la validación, las migraciones y el seed dos veces. En SQL, comprueba `SELECT status, count(*) FROM properties GROUP BY status;` antes de crear datos de prueba. El resultado inicial debe contener seis aprobadas, dos borradores, una devuelta y una en revisión. Arranca el build apuntando a esa base y, con [las cuentas de evaluación](../README.md#inicio-rápido-y-cuentas-de-demostración), sigue los casos de [API](API.md) y [flujos](WORKFLOWS.md). Usa un proveedor local con el formato `tc_oficial` válido para esa fecha si necesitas repetir una conversión sin depender de la red.

El [procedimiento de Railway](../INSTALL.md#actualización-de-la-instalación-existente-en-railway) conserva la base existente y deja el seed fuera del despliegue automático. El plan incluye revisar por separado si las fichas demo preexistentes requieren completar características o el indicador ilustrativo. Esta auditoría no realiza esa actualización.
