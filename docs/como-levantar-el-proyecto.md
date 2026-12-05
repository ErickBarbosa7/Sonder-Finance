# Cómo levantar Sonder en tu computadora

Esta guía es para alguien que **no es desarrollador**. Explica qué instalar y qué escribir, paso a paso, para ver Sonder funcionando en tu computadora.

> Sonder tiene tres aplicaciones web/móviles y un servidor central:
>
> | Pieza | Para qué sirve | Carpeta |
> |-------|----------------|---------|
> | **API** | El “cerebro”: guarda datos y responde a las apps | `apps/api` |
> | **Business** | Panel de la empresa (compras, aprobaciones) | `apps/web/projects/business` |
> | **Suppliers** | Portal de proveedores | `apps/web/projects/suppliers` |
> | **Landing** | Página pública y acceso | `apps/web/projects/landing` |
> | **Mobile** | App del empleado que pide | `apps/mobile` |

No necesitas saber programar. Solo seguir los pasos y copiar los comandos.

---

## 1. Qué necesitas instalar

Instala esto una sola vez:

1. **Docker Desktop** (Windows/Mac) o **Docker Engine** (Linux).
   - Descárgalo en <https://www.docker.com/products/docker-desktop/>.
   - En Windows, abre Docker Desktop y espera a que diga “Running”.
2. **Node.js 26** (para las páginas web).
   - Descárgalo en <https://nodejs.org/>.
3. **Flutter 3.50 o superior** (para la app móvil).
   - Sigue la guía oficial: <https://docs.flutter.dev/get-started/install>.
4. **Android Studio** (para el emulador de teléfono).
   - Descárgalo en <https://developer.android.com/studio>.
   - Dentro de Android Studio, abre **Device Manager** y crea un emulador (por ejemplo, Pixel 7).
5. Un **editor de texto** cualquiera (VS Code, Cursor, etc.). Opcional.

Para comprobar que todo quedó bien, abre una terminal y escribe:

```bash
docker --version
node --version
flutter --version
```

Cada uno debe responder con un número de versión, no con un error.

---

## 2. Abre la carpeta del proyecto

Abre una terminal (en Windows: “PowerShell”; en Mac/Linux: “Terminal”) y entra a la carpeta donde descargaste Sonder. Por ejemplo:

```bash
cd ruta/a/Sonder
```

Todos los comandos de esta guía se escriben **desde esa carpeta**, salvo que se indique otra cosa.

---

## 3. Levanta el servidor (API + base de datos)

Son cuatro comandos, en orden. El primero solo se hace la primera vez.

```bash
# 1. Crea el archivo de configuración local
cp apps/api/.env.example apps/api/.env
```

```bash
# 2. Descarga y arranca los contenedores (la primera vez tarda varios minutos)
docker compose up -d --build
```

```bash
# 3. Instala las dependencias del servidor
docker compose exec api composer install
```

```bash
# 4. Genera la llave de la aplicación
docker compose exec api php artisan key:generate
```

Ahora prepara la base de datos. Si quieres **datos de ejemplo** (recomendado para probar):

```bash
docker compose exec api php artisan migrate:fresh --seed
```

Si solo quieres la base vacía:

```bash
docker compose exec api php artisan migrate
```

Comprueba que el servidor responde. Abre en el navegador:

<http://localhost:8000/api/v1/health>

Debe mostrar algo como `{"status":"ok"}`.

> **Correo de prueba:** los correos que envía la app no salen a internet. Puedes verlos en <http://localhost:8025> (Mailpit).

---

## 4. Abre las páginas web

En **otra terminal** (deja la anterior abierta), entra a la carpeta web:

```bash
cd apps/web
npm install
```

La primera vez tarda un poco. Después, para ver cada página:

```bash
# Panel de empresas
npx ng serve business
```

Abre <http://localhost:4200>.

En otra terminal más (o detén la anterior con `Ctrl + C`):

```bash
# Portal de proveedores
npx ng serve suppliers
```

Abre <http://localhost:4300>.

Y para la página pública (landing):

```bash
# Página pública, aviso de privacidad y eliminación de cuenta
npx ng serve landing --port 4201
```

Abre <http://localhost:4201>.

---

## 5. Abre la app móvil

1. Abre **Android Studio** y arranca un emulador (Device Manager → ▶).
2. En una terminal, desde la carpeta del proyecto:

```bash
cd apps/mobile
flutter pub get
flutter run
```

Flutter detectará el emulador y abrirá la app. La primera compilación tarda varios minutos.

> **¿Tienes un teléfono Android conectado por USB?** Activa “Depuración USB” en el teléfono y ejecuta `flutter run` igual. La app necesita apuntar a la IP de tu computadora, no a `localhost`:
>
> ```bash
> flutter run --dart-define=API_URL=http://TU_IP_LOCAL:8000/api/v1
> ```
>
> Cambia `TU_IP_LOCAL` por la IP de tu computadora (por ejemplo, `192.168.1.20`).

---

## 6. Cuentas de prueba

Si usaste `migrate:fresh --seed`, existen estas cuentas. La contraseña de todas es `password`.

| Correo | Empresa | Para qué sirve |
|--------|---------|----------------|
| `owner@sonder.test` | Constructora del Bajío | Dueño/administrador |
| `compras@sonder.test` | Constructora del Bajío | Comprador |
| `aprobador@sonder.test` | Constructora del Bajío | Aprobador |
| `empleado@sonder.test` | Constructora del Bajío | Empleado (app móvil) |
| `hotel@sonder.test` | Hotel Sierra Azul | Otra empresa (para probar que no se mezclan datos) |
| `proveedor@sonder.test` | Aceros del Centro | Portal de proveedores |
| `tuerca@sonder.test` | Ferretería La Tuerca | Proveedor con invitación pendiente |

---

## 7. Flujo de 5 minutos para ver que todo funciona

1. Entra a la app móvil con `empleado@sonder.test` / `password`.
2. Crea una solicitud de compra.
3. Entra a Business (<http://localhost:4200>) con `aprobador@sonder.test` y apruébala.
4. Entra con `compras@sonder.test`, crea una cotización (RFQ) e invita a `proveedor@sonder.test`.
5. Entra a Suppliers (<http://localhost:4300>) con `proveedor@sonder.test` y responde la cotización.
6. Vuelve a Business, compara y selecciona la mejor cotización.

Ese es el corazón de Sonder: **pedir → aprobar → cotizar → comparar**.

---

## 8. Problemas comunes

| Problema | Qué hacer |
|----------|-----------|
| Docker no arranca o da error de conexión | Abre Docker Desktop y espera a que esté “Running”. Vuelve a ejecutar el comando. |
| “Port 5432 is already in use” | Ya tienes otro PostgreSQL. El repo incluye `docker-compose.override.yml` que mueve el puerto a 5433. Verifica que ese archivo exista. |
| “Port 4200 is already in use” | Cierra la otra app o usa otro puerto: `npx ng serve business --port 4202`. |
| La app móvil no carga datos | El emulador usa `10.0.2.2` para llegar a tu computadora; ya está configurado. Si usas teléfono físico, usa `--dart-define=API_URL=http://TU_IP:8000/api/v1`. |
| `flutter` no se reconoce | Cierra y abre la terminal después de instalar Flutter, o agrega Flutter al PATH. |
| No llegan correos | En local los correos van a Mailpit: <http://localhost:8025>. |
| Quiero empezar de cero | `docker compose exec api php artisan migrate:fresh --seed`. |

Para apagar todo:

```bash
docker compose down
```

Y para borrar también la base de datos (se pierde todo):

```bash
docker compose down -v
```

---

## 9. Correr las pruebas (opcional)

Si quieres verificar que nada se rompió:

```bash
# Servidor
docker compose exec api ./vendor/bin/pest

# Web
cd apps/web
npx ng test business --watch=false
npx ng test suppliers --watch=false
npx ng test landing --watch=false

# Móvil
cd apps/mobile
flutter test
```

---

## 10. Glosario sencillo

| Palabra | Qué significa |
|---------|---------------|
| **API** | El servidor que guarda y entrega la información a las apps. |
| **Docker** | Una caja que trae el servidor y la base de datos ya listos, sin instalar nada más. |
| **Contenedor** | Una de esas “cajas” de Docker que está corriendo. |
| **Migración** | Un cambio ordenado en la estructura de la base de datos. |
| **Seed** | Datos de ejemplo para probar (empresas, usuarios, proveedores). |
| **Emulador** | Un teléfono falso que corre en tu computadora. |
| **Repositorio** | La carpeta del proyecto con todo su historial. |
| **Terminal** | La ventana donde escribes comandos. |
| **localhost** | “Esta misma computadora”. |
| **Puerto** | El número que identifica cada servicio (por ejemplo, 8000 para la API). |

---

## 11. ¿Y para publicar en producción?

- El despliegue de la API y las webs está en [`07-despliegue.md`](07-despliegue.md).
- La publicación de la app Android en Google Play está en [`08-publicacion-play-store.md`](08-publicacion-play-store.md).

Cualquier duda, revisa primero la sección de problemas comunes.
