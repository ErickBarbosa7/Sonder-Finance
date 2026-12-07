# Tareas 051
Rama: `feat/051-supplier-access-without-email`
- [ ] Extraer la asignación de contraseña de 047 a una pieza compartida (sin cambiar su comportamiento)
- [ ] "Entregar contraseña ahora" en el alta de proveedor y en la invitación de personas (CA-11)
- [ ] Restablecer contraseña de cuentas activas (CA-13) y revisar 047
- [ ] Que una falla de correo nunca bloquee la acción (CA-12)
- [ ] Endpoint de empresa `POST /suppliers/{supplier}/password` + pruebas
- [ ] Endpoint de equipo `POST /supplier/team/{user}/password` + pruebas
- [ ] Bloqueo por `must_change_password` en rutas del portal de proveedores
- [ ] Business: botón y modal en la tarjeta de proveedor pendiente
- [ ] Suppliers: botón y modal en Equipo
- [ ] Suppliers: pantalla "Crea tu contraseña" + guard
- [ ] Pruebas web (modal, guard)
- [ ] Actualizar `docs/03-api.md` y marcar 010 · RN-4 como ajustada
- [ ] Lint y pruebas pasan; spec a `Hecha`
