# 049 · Plan técnico

## API
Sin cambios. El valor sigue siendo `YYYY-MM-DD`.

## Business / Suppliers / UI
- `ui/src/lib/components/date-utils.ts`: funciones puras (`toKey`, `fromKey`, `addDays`, `addMonths`, `monthGrid`, `isOutOfRange`, `clampKey`). Hora local, sin desfase UTC (RN-4).
- `ui/src/lib/components/date-picker.ts`: `SdDatePicker` (`sd-date-picker`), `ControlValueAccessor`. Entradas: `min`, `max`, `placeholder`, `inputId`, `invalid`, `clearable`, `align`. Mismo patrón de popup, foco y cierre que `SdSelect`. Nombres de mes y día con `Intl` `es-MX` (RN-2). Solo tokens del tema (RN-3).
- Exportado en `ui/src/public-api.ts`.
- Migración: `new-request-page.ts`, `capture-quote-modal.ts` (Business), `rfq-page.ts` (Suppliers), `list-controls.ts` (UI, desde y hasta; "hasta" con `align="end"`).

## Mobile
Sin cambios.

## Pruebas
| CA | Prueba |
|----|--------|
| CA-1, CA-2, CA-4 | `date-picker.spec.ts` · cuadrícula es-MX, día elegido, fecha legible |
| CA-3 | `date-picker.spec.ts` y `date-utils.spec.ts` · rango `min`/`max` |
| CA-5 | `date-picker.spec.ts` · valor `YYYY-MM-DD`; `date-utils.spec.ts` · parseo |
| CA-6 | `date-picker.spec.ts` · Borrar |
| CA-7 | `date-picker.spec.ts` · flechas, Esc |
| CA-8 | `date-picker.spec.ts` · clic fuera |
| CA-9, CA-10 | Revisión manual: estados y 390/1440 px en claro y oscuro |
| CA-11 | `grep 'type="date"'` sin resultados fuera del comentario del componente |
| CA-12 | `list-controls.spec.ts` existente + `[min]`/`[max]` cruzados |
