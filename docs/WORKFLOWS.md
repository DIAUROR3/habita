# Flujos y permisos

## Revisión de propiedades

```mermaid
stateDiagram-v2
  [*] --> DRAFT: Agente crea
  DRAFT --> IN_REVIEW: Agente envía
  IN_REVIEW --> RETURNED: Supervisor devuelve con observaciones
  RETURNED --> IN_REVIEW: Agente corrige y reenvía
  IN_REVIEW --> APPROVED: Supervisor aprueba
  APPROVED --> [*]
```

El agente edita solo borradores o devueltas propias y elimina lógicamente solo borradores propios. El supervisor ve expedientes enviados y revisados. Las transiciones de envío y revisión se ejecutan en transacciones. La escritura comprueba el estado esperado, y al aprobar fija fecha de publicación. El historial guarda actor, estados, fecha y observaciones. El catálogo solo publica aprobadas con fecha y sin baja.

## Visitas

```mermaid
stateDiagram-v2
  [*] --> PENDING: Visitante consiente y solicita
  PENDING --> CONFIRMED: Agente confirma turno futuro disponible
  PENDING --> REJECTED: Agente rechaza
  CONFIRMED --> CANCELLED: Agente cancela
  CONFIRMED --> COMPLETED: Agente registra la visita realizada
  REJECTED --> [*]
  CANCELLED --> [*]
  COMPLETED --> [*]
```

El visitante elige un turno disponible para una propiedad aprobada. El formulario solicita contacto y consentimiento. El servidor vuelve a verificar la fecha, la propiedad y el turno antes de guardar. La ventana es de hasta 30 días, de 09:00 a 18:00 en America/La_Paz, con turnos de 30 minutos y último inicio a las 17:30. El almacenamiento y las comparaciones usan instantes UTC.

El agente consulta peticiones de sus propiedades, confirma si el horario sigue libre y puede contactar manualmente. Dos solicitudes pendientes de personas distintas pueden compartir turno. En la confirmación y solicitud, la transacción bloquea la fila del agente y vuelve a consultar conflictos entre todas sus propiedades. La cancelación libera el turno si sigue siendo futuro. Registrar una visita realizada exige que haya concluido el intervalo. El portal solo confirma recepción.

## Permisos

| Acción | Visitante | Agente | Supervisor |
| --- | --- | --- | --- |
| Consultar catálogo y detalle público | Aprobadas | Aprobadas | Aprobadas |
| Suscribirse mediante registro público | Sin registro | Sin registro | Sin registro |
| Consultar propiedades privadas | — | Propias en cualquier estado vigente | En revisión, devueltas y aprobadas |
| Crear, editar o eliminar | — | Crear, editar borradores y devueltas propias y eliminar borradores propios | — |
| Enviar a revisión | — | Borradores y devueltas propias | — |
| Aprobar o devolver | — | — | Solo en revisión |
| Consultar historial | — | De propiedades propias | De propiedades enviadas o revisadas |
| Gestionar el contacto comercial | — | Su propio teléfono comercial | — |
| Consultar horario y solicitar visita | Aprobadas | Portal público | Portal público |
| Consultar datos de visitantes y cambiar estado de visitas | — | De sus propiedades | — |

Las comprobaciones de rol y pertenencia se ejecutan en servidor. No se envían correos ni mensajes automáticos. [API](API.md)
