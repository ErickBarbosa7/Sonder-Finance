# 03 · API REST

Base: `/api/v1`. JSON. Auth: `Authorization: Bearer <token>` (Sanctum). Empresa activa: header `X-Company-Id`.

## Convenciones
- Recursos en plural kebab-case: `/purchase-requests`.
- Acciones de estado como subrecurso: `POST /purchase-requests/{id}/approve`.
- Paginación: `?page=1&per_page=20` → `{ data, meta, links }`.
- Filtros: `?filter[status]=pending&sort=-created_at&search=cemento`.
- Fechas ISO 8601 UTC. Montos como string decimal (`"21000.00"`).
- Errores:
```json
{ "message": "Los datos no son válidos.", "errors": { "items.0.quantity": ["Debe ser mayor a 0."] } }
```
| Código | Uso |
|--------|-----|
| 200/201/204 | OK / creado / sin contenido |
| 401 | Sin sesión |
| 403 | Sin permiso (policy) |
| 404 | No existe o pertenece a otra empresa (no revelar existencia) |
| 409 | Transición de estado inválida |
| 422 | Validación |

## Endpoints MVP

### Auth
| Método | Ruta | App |
|-------|------|-----|
| POST | `/auth/login` | todas |
| POST | `/auth/logout` | todas |
| GET | `/auth/me` | todas (incluye empresas y roles) |
| POST | `/auth/forgot-password`, `/auth/reset-password` | todas |
| POST | `/supplier/register` | Suppliers |

### Empresa (Business)
| Método | Ruta |
|-------|------|
| GET/PUT | `/company` |
| CRUD | `/departments` |
| CRUD | `/users` (invitar, asignar roles y departamento) |
| POST | `/users/{id}/password` (admin asigna o restablece una contraseña temporal; devuelve la generada una sola vez; no a uno mismo) |
| POST | `/suppliers/{id}/password` (admin/comprador da acceso al contacto pendiente de un proveedor que registró; spec 053) |
| POST | `/supplier/team/{id}/password` (persona del equipo del proveedor asigna o restablece a otra de su equipo; spec 053) |
| — | `deliver_password: true` en `POST /users`, `POST /suppliers` y `POST /supplier/team` crea la cuenta activa sin correo y devuelve `password` una sola vez (spec 053 · CA-11) |
| POST | `/users/{id}/resend` (reenvía invitación, 1 por minuto) · PATCH `/users/{id}/email` (corrige correo de un pendiente) |
| POST | `/auth/change-password` (quien tiene `must_change_password` crea su contraseña) |
| GET | `/dashboard` (inicio de Business: `requests`, `attention`, `setup`; spec 077 agrega `sourcing` y `orders` solo para admin y comprador, y `activity` con las últimas notificaciones) |

### Solicitudes
| Método | Ruta | Quién |
|-------|------|------|
| GET | `/purchase-requests` | Business (todas), Mobile (`?mine=1`) |
| POST | `/purchase-requests` | Mobile |
| GET/PUT/DELETE | `/purchase-requests/{id}` | dueño en draft |
| POST | `/purchase-requests/{id}/submit` | solicitante |
| POST | `/purchase-requests/{id}/approve` · `/reject` · `/request-changes` | aprobador |
| POST | `/purchase-requests/{id}/attachments` | solicitante (multipart) |
| GET/POST | `/purchase-requests/{id}/comments` | participantes |

### Proveedores (lado empresa)
| Método | Ruta |
|-------|------|
| GET | `/supplier-directory?search=` |
| GET | `/suppliers` (vinculados) |
| POST | `/suppliers/invite` (por id o por email no registrado) |

### RFQ y cotizaciones
| Método | Ruta | Quién |
|-------|------|------|
| POST | `/rfqs` | comprador |
| GET | `/rfqs/{id}` · `/rfqs/{id}/comparison` | comprador |
| POST | `/rfqs/{id}/award` `{quotation_id}` | comprador |

### Órdenes y recepción
| Método | Ruta | Quién |
|-------|------|------|
| GET/POST | `/purchase-orders` | comprador |
| POST | `/purchase-orders/draft` · PATCH/DELETE `/purchase-orders/{id}` · POST `/purchase-orders/{id}/issue` (borrador sin proveedor ni folio; solo en `draft`) | comprador/admin |
| GET | `/purchase-orders/{id}/pdf` | comprador, proveedor |
| POST | `/purchase-orders/{id}/receipts` | comprador/admin |

### Portal proveedor (`/supplier/...`)
| Método | Ruta |
|-------|------|
| GET/PUT | `/supplier/profile` |
| GET | `/supplier/invitations` · POST `/supplier/invitations/{id}/accept` |
| GET | `/supplier/rfqs` · `/supplier/rfqs/{id}` |
| POST | `/supplier/rfqs/{id}/quotation` |
| GET | `/supplier/purchase-orders` |
| POST | `/supplier/purchase-orders/{id}/accept` · `/status` |

### Notificaciones
`GET /notifications` (filtros `group=action|info`, `status=unread|read`, `page`, `per_page`; `meta.unread_action` cuenta solo las que piden acción) · `POST /notifications/{id}/read` · `POST /notifications/read-all` · `POST /notifications/read-by-path` (marca leídas las de una ruta) · `POST /devices` (token FCM, opcional)
