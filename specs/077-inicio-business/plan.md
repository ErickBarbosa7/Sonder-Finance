# 077 · Plan

## API
- `App\Domain\Dashboard\Actions\BuildBusinessDashboard`: arma todo el inicio. Constantes `ATTENTION_LIMIT` (5) y `ACTIVITY_LIMIT` (8).
- `OrderStatus::inProgressValues()` y `OrderStatus::spendValues()` definen "en curso" y "gasto" (RN-2).
- `DashboardController` solo delega en la acción (RN-4).
- Respuesta `GET /api/v1/dashboard` conserva `requests`, `attention` y `setup`, y agrega:
  - `sourcing: { open, to_compare[] } | null` (null si no es admin ni comprador, CA-7).
  - `orders: { in_progress, month_spend, to_receive[] } | null`.
  - `activity[]`: últimas notificaciones de Business en la empresa activa.
- Aislamiento por empresa: global scope `BelongsToCompany` en `Rfq` y `PurchaseOrder`; notificaciones filtradas por `data->company_id`.
- Gasto del mes: órdenes con `created_at` dentro del mes actual en `config('app.timezone')` (RN-3).

## Business (Angular)
- `Dashboard` en `requests.api.ts` con los campos nuevos.
- `features/home/home.ts`: KPIs según rol, "Requiere tu atención" en tres grupos (comparar, aprobar, recibir) y "Actividad reciente".
- Sin cambios a "Primeros pasos" ni a la recarga en vivo (`onLiveChange`).

## Pruebas
- `tests/Feature/Dashboard/BusinessDashboardTest.php`: CA-1 a CA-7.
- CA-8 queda cubierto por la suscripción existente `onLiveChange(['request_', 'quotation_', 'order_'])`.
