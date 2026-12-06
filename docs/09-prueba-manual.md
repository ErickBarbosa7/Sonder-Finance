# 08 · Guion de prueba manual: Mobile + Business + Suppliers conectados

Objetivo: demostrar en vivo que las tres apps comparten una sola API y que un cambio en una aparece en las otras. Duración estimada: 25–30 min.

## 0. Preparación

### Local
```bash
docker compose up -d --build
docker compose exec api php artisan migrate:fresh --seed
cd apps/web && npx ng serve business      # http://localhost:4200
cd apps/web && npx ng serve suppliers     # http://localhost:4300
cd apps/mobile && flutter run             # o la versión web móvil
```
Correos (invitaciones, recuperación): Mailpit en http://localhost:8025.

### Producción
- Business: https://sonder-business.netlify.app
- Suppliers: https://sonder-suppliers.netlify.app
- Mobile web: https://app-sonder.netlify.app
- API: https://sonder-api-kt86.onrender.com (plan gratis: la primera petición tarda ~50 s; abrirla antes de la demo)

### Ventanas sugeridas
Ten abiertas al mismo tiempo, cada una con sesión distinta (usa ventanas de incógnito o perfiles distintos):
1. **Business** como comprador
2. **Business** como aprobador/admin
3. **Suppliers** como proveedor
4. **Mobile** como solicitante

### Cuentas (contraseña `password`)
| Rol | Correo | App |
|-----|--------|-----|
| Solicitante | empleado@sonder.test | Mobile |
| Aprobador | aprobador@sonder.test | Business |
| Comprador | compras@sonder.test | Business |
| Propietario/Admin | owner@sonder.test | Business |
| Proveedor activo | proveedor@sonder.test (Aceros del Centro) | Suppliers |
| Proveedor con invitación pendiente | tuerca@sonder.test | Suppliers |
| Otra empresa (aislamiento) | hotel@sonder.test | Business |

> En producción no hay seeders: crea antes la empresa, usuarios y proveedores desde la app (pasos 1 y 2) y usa tus propios correos.

---

## 1. Alta de empresa y equipo (Business)
1. En la landing, **Registrar empresa**. Completa los datos y entra.
2. **Configuración / Usuarios**: crea un usuario con rol *Solicitante*, otro *Aprobador* y otro *Comprador*.
3. **Departamentos**: confirma que existe al menos uno y asígnalo al solicitante.

✔ Esperado: cada usuario recibe su correo y puede iniciar sesión.

## 2. Proveedores: Business ↔ Suppliers
1. **Business → Proveedores**. Si la lista está vacía, comprueba el estado vacío: los botones *Nuevo proveedor* y *Explorar directorio* aparecen juntos y separados.
2. **Nuevo proveedor** con acceso al portal (correo del proveedor). Verifica que se muestra como invitación pendiente.
3. **Suppliers**: inicia sesión con el proveedor (o `tuerca@sonder.test`). En **Empresas → Invitaciones recibidas** aparece la empresa. **Aceptar**.
4. **Business → Proveedores**: el proveedor pasa a *Activo* (si la vista está abierta, se actualiza sola en ≤ 30 s).

Conexión inversa (spec 028):
5. **Business → Configuración**: activa *Visible para proveedores*, elige categorías y descripción.
6. **Suppliers → Empresas → Descubrir**: busca la empresa y envía solicitud con mensaje.
7. **Business → Proveedores → Solicitudes**: aparece con contador; **Aceptar**.
8. **Suppliers → Enviadas**: la solicitud figura como *Aceptada*.

✔ Esperado: notificación (campana) en cada lado en cada paso.

## 3. Solicitud de compra (Mobile → Business)
1. **Mobile** (empleado): **Nueva solicitud**. Agrega 2 artículos; en el segundo cambia la **Unidad** con el dropdown. Adjunta una foto. Enviar.
2. Mobile: la solicitud aparece en *Mis solicitudes* con estado *Pendiente de aprobación*.
3. **Business** (aprobador): **Aprobaciones** → abre la solicitud, verifica artículos y adjunto → **Aprobar**.
4. Mobile: el estado cambia a *Aprobada* y llega notificación.

Variante: crea una segunda solicitud y **Rechaza** con motivo; Mobile muestra el motivo.

## 4. Cotización: RFQ y comparador (Business ↔ Suppliers)
1. **Business** (comprador): **Cotizaciones → Nueva RFQ** desde la solicitud aprobada. Invita a 2–3 proveedores vinculados.
2. **Suppliers** (proveedor A): la RFQ llega a **Cotizaciones**. Envía cotización (precios, entrega, vigencia).
3. Suppliers (proveedor B, otra ventana): envía cotización distinta. Para un tercero sin portal, el comprador usa **Capturar cotización** en Business (spec 012).
4. **Business → comparador**: verifica que se ven las cotizaciones lado a lado, el mejor precio resaltado y se pueden ordenar/filtrar.
5. **Seleccionar** la ganadora.
6. Suppliers: el ganador ve *Seleccionada*; los demás ven *No seleccionada*.

✔ Esperado: el comparador se actualiza solo cuando llega una cotización nueva.

## 5. Orden de compra y recepción
1. **Business**: genera la **Orden de compra** desde la cotización ganadora. Descarga el PDF.
2. **Suppliers → Órdenes**: la orden aparece. **Aceptar**, luego actualiza el estado de entrega (*En camino*).
3. **Business → Recepciones**: registra lo recibido (completo o con faltante).
4. Suppliers: la orden refleja *Recibida* / *Con faltante*.
5. **Mobile**: la solicitud original muestra el estado final.

Orden directa (sin RFQ): **Business → Órdenes → Orden directa** a un proveedor activo.

## 6. Notificaciones y tiempo real
- Con Business y Suppliers abiertos lado a lado, repite un paso del 4 o 5 y observa:
  - punto/contador en la campana sin recargar,
  - la lista de la otra app se refresca sola (≤ 30 s).
- Marca notificaciones como leídas y confirma que el contador baja.

## 7. Aislamiento entre empresas (multiempresa)
1. Inicia sesión con `hotel@sonder.test` (otra empresa).
2. Verifica que **no** ve solicitudes, proveedores vinculados, cotizaciones ni órdenes de Constructora del Bajío.
3. Con `proveedor@sonder.test`: solo ve RFQ, órdenes y clientes de empresas con las que está vinculado; en *Descubrir* nunca ve RFC, dirección ni cifras de empresas.

## 8. Extras rápidos
- **Roles/menú**: entra como solicitante a Business y como comprador; el menú muestra solo lo permitido (spec 037).
- **Ordenar/filtrar listas**: en Proveedores usa *Ordenar* y *Fecha* (dropdowns propios); aparecen chips de filtros activos y *Limpiar filtros*.
- **Ayuda en pantalla** y **Configuración/accesibilidad** en Business y Suppliers.
- **Recuperar contraseña**: el correo llega (Mailpit en local).

## Checklist final de la demo
- [ ] Empresa, usuarios y proveedor creados
- [ ] Vínculo en ambos sentidos (invitación y solicitud)
- [ ] Solicitud creada en Mobile y aprobada en Business
- [ ] RFQ enviada, 2+ cotizaciones, comparador, selección
- [ ] Orden aceptada por proveedor y recepción registrada
- [ ] Notificaciones y refresco automático visibles
- [ ] Aislamiento con la segunda empresa comprobado
