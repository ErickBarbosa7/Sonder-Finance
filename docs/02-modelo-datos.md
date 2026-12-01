# 02 · Modelo de datos (MVP)

Convenciones: tablas en inglés, plural, snake_case. PK `id` (bigint). `created_at`, `updated_at` en todas. Montos `decimal(14,2)`. Moneda MXN fija en MVP.

## Tablas

### Identidad y organización
| Tabla | Campos clave |
|-------|-------------|
| `users` | name, email (único), password, phone, `type` (`company` \| `supplier`) |
| `companies` | name, legal_name, rfc, address, logo_path |
| `company_user` | company_id, user_id, department_id, is_active |
| `departments` | company_id, name, manager_user_id |
| roles / permissions | spatie con `team_id = company_id` |

### Proveedores
| Tabla | Campos clave |
|-------|-------------|
| `suppliers` | name, legal_name, rfc, email, phone, address, categories (json), status |
| `supplier_user` | supplier_id, user_id |
| `company_supplier` | company_id, supplier_id, status (`invited`, `active`, `rejected`), invited_at, accepted_at |

### Solicitudes
| Tabla | Campos clave |
|-------|-------------|
| `purchase_requests` | company_id, department_id, requester_id, folio (`SOL-00025`), title, justification, priority, needed_by, status, total_estimated |
| `purchase_request_items` | purchase_request_id, description, quantity, unit, estimated_unit_price |
| `attachments` | morph (`attachable_type`, `attachable_id`), path, original_name, mime, size, uploaded_by |

### Abastecimiento
| Tabla | Campos clave |
|-------|-------------|
| `rfqs` | company_id, purchase_request_id, folio, due_at, notes, status |
| `rfq_supplier` | rfq_id, supplier_id, status (`invited`, `viewed`, `quoted`, `declined`) |
| `quotations` | rfq_id, supplier_id, status, subtotal, tax, total, delivery_days, payment_terms, valid_until, notes |
| `quotation_items` | quotation_id, purchase_request_item_id, unit_price, quantity, notes |

### Órdenes
| Tabla | Campos clave |
|-------|-------------|
| `purchase_orders` | company_id, supplier_id, quotation_id (nullable), purchase_request_id, folio (`OC-00012`), status, subtotal, tax, total, expected_at, pdf_path |
| `purchase_order_items` | purchase_order_id, description, quantity, unit, unit_price |
| `goods_receipts` | purchase_order_id, received_by, received_at, notes, status |
| `goods_receipt_items` | goods_receipt_id, purchase_order_item_id, quantity_received |

### Transversal
| Tabla | Uso |
|-------|-----|
| `status_histories` | morph; from_status, to_status, user_id, comment. Registro de cada cambio de estado |
| `comments` | morph; user_id, body |
| `notifications` | tabla nativa de Laravel |

## Estados (enums PHP)

| Entidad | Estados | Transiciones permitidas |
|--------|---------|------------------------|
| PurchaseRequest | `draft`, `pending`, `approved`, `rejected`, `changes_requested`, `cancelled`, `in_sourcing`, `ordered`, `completed` | draft→pending; pending→approved/rejected/changes_requested; changes_requested→pending; approved→in_sourcing→ordered→completed; draft/pending→cancelled |
| Rfq | `open`, `closed`, `awarded`, `cancelled` | open→closed→awarded |
| Quotation | `draft`, `submitted`, `selected`, `discarded`, `expired` | draft→submitted→selected/discarded |
| PurchaseOrder | `issued`, `accepted`, `in_progress`, `delivered`, `closed`, `cancelled` | issued→accepted→in_progress→delivered→closed |
| GoodsReceipt | `partial`, `complete`, `with_issues` | — |
| CompanySupplier | `invited`, `active`, `rejected` | invited→active/rejected |

Cada transición: valida en la clase del enum (`canTransitionTo()`), guarda `status_histories`, dispara evento para notificación.

## Reglas de negocio
1. Solicitud se envía solo con al menos 1 ítem y cantidades > 0.
2. Solicitante no puede aprobar su propia solicitud.
3. Proveedor solo cotiza RFQ donde está invitado y antes de `due_at`.
4. Cotización `submitted` no se edita; se retira y se envía otra antes del cierre.
5. Orden de compra nace de cotización seleccionada o de compra directa aprobada.
6. Recepción parcial no cierra la orden; se cierra cuando todo está recibido.
7. Empresa A nunca accede a datos de empresa B (test obligatorio).
