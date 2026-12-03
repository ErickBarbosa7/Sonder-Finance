# 039 · Plan
- API: `ETag` y `304` en `NotificationController@index` con una consulta de conteo.
- ui: servicio `LiveUpdates` (publica `kind` nuevos) y `onLiveChange(prefijos, recargar)`.
- Campana: 30 s, consulta al volver a la pestaña, alimenta `LiveUpdates`.
- Pantallas de la tabla: un `onLiveChange` cada una.
