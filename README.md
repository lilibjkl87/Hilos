# hilo-connect — Tienda textil en línea

Marketplace textil multi-proveedor (MVP escolar): catálogo desde base de datos, sucursales, checkout simulado, paneles de proveedor y administrador.

## Presentación en otra laptop (rápido)

Guía completa: **[INSTALACION-PRESENTACION.md](./INSTALACION-PRESENTACION.md)**  
Cuentas demo: **[CUENTAS-DEMO.txt](./CUENTAS-DEMO.txt)**

```powershell
# En la laptop de presentación (con Node.js instalado):
npm run presentacion
```

O: `powershell -ExecutionPolicy Bypass -File scripts/iniciar-presentacion.ps1`

## Requisitos

- Node.js 18+
- npm

## Primera vez (setup)

```bash
npm install
copy .env.example .env   # Windows — o crea .env con DATABASE_URL del proyecto
npm run db:dev           # inicia Postgres local (Prisma Dev)
npm run setup            # schema + datos demo
npm run dev              # Next.js :3000 + API :4000
```

Abre [http://localhost:3000](http://localhost:3000).

Comprobar servicios:

```bash
npm run dev:check
```

Health: [http://localhost:3000/api/health](http://localhost:3000/api/health) debe mostrar `"database": true`.

## Cada día que trabajes

**Terminal 1** (base de datos — si ya está corriendo, Prisma lo indicará):

```bash
npm run db:dev
```

**Terminal 2** (web + API):

```bash
npm run dev
```

Para apagar la base de datos: `npm run db:stop`

## Cuentas demo (tras `npm run setup`)

| Rol | Correo | Contraseña |
|-----|--------|------------|
| Admin | `admin@hilo-connect.local` | `Admin1234!` |
| Proveedor (aprobado) | `proveedor@hilo-connect.local` | `Proveedor1234!` |
| Cliente | `cliente@hilo-connect.local` | `Cliente1234!` |
| Proveedor pendiente | `proveedor-pendiente@hilo-connect.local` | `Pendiente1234!` → aprobar en `/admin` |

El seed carga **70 productos textiles**, **3 sucursales internas**, **5 pedidos de ejemplo** y las imagenes locales de categorias/productos (graficas admin y ventas proveedor).

## Estado del MVP (escolar)

| Área | Estado |
|------|--------|
| Catalogo, filtros, detalle | Listo (API + PostgreSQL, 70 productos demo) |
| Carrito / favoritos | Listo (localStorage) |
| Checkout simulado + stock | Listo |
| Cuenta cliente + pedidos | Listo |
| Panel proveedor (sucursales, productos, inventario, ventas) | Listo |
| Panel admin (aprobar proveedores, KPIs, gráficas) | Listo |
| Blog / nosotros / ayuda / contacto | Contenido estático (contacto = demo) |
| Producción | Requiere API (`npm run start:api`) + `DATABASE_URL` aparte de `next start` |

## Scripts útiles

| Script | Descripción |
|--------|-------------|
| `npm run dev` | Next + API en paralelo |
| `npm run dev:web` | Solo Next (:3000) |
| `npm run dev:api` | Solo API (:4000) |
| `npm run db:dev` | Postgres local (Prisma) |
| `npm run db:stop` | Detiene Postgres local |
| `npm run db:push` | Aplica schema |
| `npm run db:seed` | Datos demo |
| `npm run setup` | `db:push` + `db:seed` |
| `npm run db:check` | Prueba conexión Prisma |
| `npm run dev:check` | Puertos 51214 / 4000 / 3000 |

## Producción

```bash
npm run build
npm start
```

(Requiere `DATABASE_URL` y API desplegada o integrada según tu entorno.)

## Estructura

- `app/` — Páginas (Next.js App Router)
- `server/` — API Express (puerto 4000)
- `prisma/` — Schema y seed
- `components/` — UI
- `lib/` — Cliente API, catálogo, auth
- `data/` — Contenido estático (blog, textos de categorías)

## Rutas principales

| Ruta | Descripción |
|------|-------------|
| `/` | Inicio y productos destacados desde API |
| `/productos` | Catálogo con filtros |
| `/checkout` | Pago simulado |
| `/cuenta` | Login / registro |
| `/proveedor` | Panel proveedor |
| `/admin` | Panel administrador |

## Problemas frecuentes

| Síntoma | Solución |
|---------|----------|
| `API_OFFLINE` / puerto 4000 | `npm run dev` (no solo `next dev`) |
| `database: false` en `/api/health` | `npm run db:dev` |
| `prisma dev` ya está corriendo | Normal; sigue con `npm run dev` |
| Puerto 4000 ocupado | `netstat -ano \| findstr :4000` y `taskkill /PID … /F` |
