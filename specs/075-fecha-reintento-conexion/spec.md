# 075 · El directorio dice cuándo se puede volver a pedir conexión

**Estado:** Aprobada (Erick, 2026-12-07) · **Apps:** API, Suppliers · **Depende de:** 028

## Objetivo
Tras un rechazo o una baja, el proveedor debe esperar 30 días para volver a pedir conexión (028 · CA-6). El directorio de empresas mostraba "Pedir conexión" igual, y solo al intentarlo la API respondía 422 con la fecha. Que la fecha se vea antes de intentarlo.

## Criterios de aceptación
**CA-1** Dado el directorio de empresas, Entonces cada empresa trae `retry_at` (fecha YYYY-MM-DD) si el proveedor aún debe esperar, o `null` si ya puede pedir.
**CA-2** Dado una empresa con `retry_at`, Entonces en lugar del botón se ve "Podrás pedirlo el 6 de enero" (con la fecha que toque) y una explicación al pasar el mouse.
**CA-3** Dado que pasaron los 30 días, Entonces vuelve a aparecer "Pedir conexión".

## Reglas de negocio
- RN-1 La regla de 30 días no cambia; la fecha sale del mismo cálculo que el mensaje de error.

## Fuera de alcance
- La empresa puede volver a invitar en cualquier momento (067, 069); eso no cambia.
