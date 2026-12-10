# HABITA

Portal inmobiliario boliviano con catálogo público, gestión de propiedades para agentes y revisión de publicaciones para supervisores.

## Desarrollo

Usa Node.js **24.22.1** y npm **11.19.1**. Configura las variables de la sección siguiente en tu entorno local y prepara una base PostgreSQL de desarrollo.

```sh
npm ci
npm run db:generate
npm run db:migrate
npm run dev
```

El portal local se abre en `http://localhost:3001`. La base de evaluación puede poblarse manualmente con `ALLOW_DEMO_SEED=true npm run db:seed`. Ejecuta ese comando únicamente contra una base desechable de evaluación. El seed incluye credenciales demo deliberadamente conocidas.

## Compilación y arranque

```sh
npm ci
npm run db:generate
npm run typecheck
npm run lint
npm audit
npm run build
npm start
```

El build genera el cliente Prisma mediante `prebuild`. La generación manual permite ejecutar TypeScript antes del build. El cliente permanece fuera de Git. La generación no se conecta a PostgreSQL y el build no ejecuta migraciones ni el seed. Next.js importa módulos que inicializan Prisma al compilar. Para una compilación aislada, se puede usar `DATABASE_URL=postgresql://127.0.0.1:1/habita npm run build`. El arranque operativo requiere la conexión PostgreSQL real.

El build usa Webpack. Durante la auditoría, Turbopack falló con `EPERM` al abrir el puerto interno de su proceso de CSS. Webpack completó el mismo build con el cliente generado. Los estilos usan CSS propio y el reset Preflight de Tailwind, que Webpack puede importar directamente. `npm start` escucha en `0.0.0.0` y respeta `PORT`.

## Railway

El [Dockerfile](Dockerfile) fija la versión de Node, instala con `npm ci` y conserva Prisma CLI en la imagen para el paso previo al despliegue. [La plantilla de Railway IaC](.railway/railway.ts) configura el servicio `habita`. Revisa ese nombre y el plan en el proyecto Railway correspondiente antes de aplicar la configuración. También puedes configurar los mismos valores desde el panel.

| Paso | Configuración |
| --- | --- |
| Build | Dockerfile en la raíz |
| Pre-deploy | `npm run db:deploy` |
| Start | `npm start` |
| Healthcheck | `GET /api/categories` |

Configura las variables externamente en Railway.

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | Conexión a una base PostgreSQL nueva e independiente |
| `JWT_SECRET` | Secreto aleatorio de al menos 32 caracteres |
| `APP_URL` | Origen HTTPS definitivo. Debe coincidir con el origen del navegador para las operaciones de escritura |
| `EXCHANGE_RATE_API_URL` | Endpoint HTTPS del proveedor de cotización compatible con el esquema existente |
| `PORT` | Puerto inyectado por Railway |

Usa migraciones para preparar la base de producción. Mantén `ALLOW_DEMO_SEED` sin habilitar en producción y provisiona las cuentas de producción por separado. No importes la base local, las cuentas demo ni las propiedades temporales con títulos como «Prueba M3…», «Prueba M4…» y «Casa de prueba HABITA actualizada». Algunas pruebas locales finalizaron con publicaciones aprobadas.

## Límites operativos

- La CSP conserva scripts inline de Next.js y estilos inline necesarios para la hidratación y la maquetación actual. En producción excluye `unsafe-eval`, restringe scripts y conexiones al propio origen y bloquea marcos, objetos y cambios de URI base. Una política que elimine scripts inline requiere nonces por solicitud y renderizado dinámico de las páginas afectadas.
- Las imágenes externas HTTPS se cargan en el navegador sin proxy de HABITA y sin enviar el referente de la página. El host externo puede conocer la dirección IP del visitante y cambiar, retirar o servir una imagen pesada.
- El límite de intentos de acceso vive en memoria por proceso. Se reinicia al reiniciar el servicio y cada réplica aplica su propio contador.
- El cierre de sesión borra la cookie y se comunica a las demás pestañas del navegador. Los JWT tienen vencimiento de 15 minutos desde la última actividad renovada y un máximo absoluto de 8 horas desde el inicio. Un JWT copiado previamente puede utilizarse hasta su vencimiento y renovarse dentro del límite absoluto, ya que no hay revocación centralizada.
- Crear o cambiar el precio de una propiedad requiere una cotización vigente del único proveedor configurado.


## Validaciones comerciales

HABITA mantiene rangos de demostración configurables en `src/features/properties/commercial-policy.ts`. Son políticas comerciales de la aplicación, sin carácter legal ni de referencia oficial de mercado.

| Operación | Mínimo USD | Máximo USD |
| --- | --- | --- |
| Venta | 1.000 | 50.000.000 |
| Alquiler mensual | 20 | 100.000 |
| Anticrético | 500 | 5.000.000 |

El rango depende de la operación y se aplica al equivalente USD sin redondear. Los registros anteriores se conservan como ventas en USD con el monto, los precios y la tasa histórica intactos. Las ediciones parciales validan los campos enviados. Las reglas de texto normalizan espacios y conservan los saltos de línea de la descripción.

En los paneles, la renovación activa se inicia con clics o teclas del usuario y se limita a una solicitud cada diez segundos por pestaña. Durante el último minuto de inactividad solo el botón de continuación renueva la sesión. Consultar el estado de sesión y cargar datos en segundo plano no extiende el vencimiento.

Para ejecutar las pruebas de validación y del JWT usa `node --conditions=react-server --import tsx --test tests/*.test.ts`.


### Moneda y cotización

El formulario admite USD o BOB como moneda de origen. Al guardar se conserva exactamente el importe original a centavos y se calcula la otra moneda en el servidor con Decimal y redondeo a dos decimales, mitad hacia arriba. PostgreSQL comprueba las dos direcciones de conversión. La equivalencia del formulario es orientativa y al alternar moneda utiliza la tasa vigente. Las ediciones sin cambios de monto ni moneda conservan la tasa histórica. Una operación distinta se valida con esa misma tasa si el precio permanece igual.

El seed incluye ventas, alquileres mensuales y anticréticos. Su tasa se identifica como ilustrativa en la ficha y nunca se utiliza como cotización vigente. La moneda principal de visualización es una preferencia del navegador y ambos importes se mantienen visibles.


### Características y contacto

Las fichas pueden registrar superficie, distribución, dirección referencial y coordenadas. Si hay coordenadas, la ficha usa ese punto para abrir Maps. En los demás casos, el enlace busca ciudad y zona y muestra que la ubicación es aproximada. La dirección referencial y las coordenadas guardadas son públicas al aprobarse el inmueble.

El catálogo de servicios se instala con la migración. Los servicios seleccionados representan declaraciones del agente. Una lista vacía indica falta de información. El seed enriquece las propiedades demo al crearlas, sin sobrescribir fichas existentes. Los ejemplos no incluyen teléfonos ni coordenadas exactas.

Cada agente puede publicar o retirar su teléfono desde **Mi perfil**. El campo valida el formato del número y no verifica su titularidad ni si tiene una cuenta de WhatsApp.

### Solicitudes de visita

La ficha pública recibe solicitudes sin cuenta para propiedades aprobadas. Los turnos duran 30 minutos en `America/La_Paz`, desde las 09:00 hasta las 18:00, con un máximo de 30 días de anticipación. La configuración está en `src/features/appointments/appointment-policy.ts`. La base registra el instante UTC y la fecha de consentimiento. La confirmación pública reconoce la recepción y el agente debe confirmar la visita; el sistema no envía notificaciones.

Los datos de contacto están disponibles en **Mis visitas** solo para el agente propietario. La búsqueda usa el título de la propiedad para mantener el contacto del visitante fuera de las URLs. La respuesta pública no contiene identificadores de citas ni datos del visitante. Los índices parciales impiden duplicados pendientes o confirmados de la misma propiedad y turno por correo o teléfono normalizados. La respuesta de recepción es idéntica al repetir una solicitud. La disponibilidad pública devuelve exclusivamente turnos y estados. Las solicitudes y las transiciones toman el mismo bloqueo de la fila del agente; por eso una confirmación bloquea sus demás propiedades y una cancelación libera el turno futuro. Varias solicitudes pueden permanecer pendientes para el mismo turno. Una visita se puede marcar como realizada al terminar su turno.

La recepción pública limita el cuerpo a 8 KiB y emplea un campo señuelo y límites en memoria por instancia, propiedad y contacto. Los límites por instancia se reinician al reiniciar el proceso. Las llamadas y WhatsApp se inician manualmente. El seed no registra visitantes.

### Fotografías ilustrativas

La portada y las fichas de demostración identifican las fotos ilustrativas. Las fichas solo reciben una ilustración si pertenecen al conjunto de demostración, conservan la tasa marcada como ilustrativa y carecen de una URL de imagen. La asociación se realiza al presentar la página y no modifica el seed ni los registros de propiedades. Los archivos se sirven localmente, con recorte adaptable y optimización para la web.

| Uso | Fotografía y autoría | Licencia |
| --- | --- | --- |
| Portada | [Modern-home-dusk, vcmxnajg1](https://commons.wikimedia.org/wiki/File:Modern-home-dusk_(Creative_Commons).jpg) | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| Departamento | [Apartment, Scott Webb](https://commons.wikimedia.org/wiki/File:Apartment-1851201_960_720.jpg) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Terreno | [Vacant lot, Eric Fischer](https://commons.wikimedia.org/wiki/File:Vacant_lot_(18609809275).jpg) | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| Oficina | [Gray office building facade, Echo Grid](https://commons.wikimedia.org/wiki/File:Gray_office_building_facade_(Unsplash).jpg) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Local comercial | [Aetherius House, Hjamesberglen](https://commons.wikimedia.org/wiki/File:Aetherius_House,_shopfront.jpg) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Casa | [Living room, Jarosław Ceborski](https://commons.wikimedia.org/wiki/File:Living_room_(Unsplash).jpg) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
