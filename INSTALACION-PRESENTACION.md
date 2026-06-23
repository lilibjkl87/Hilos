# Instalación detallada — hilo-connect (laptop de presentación)

Guía paso a paso para **Windows 10/11**. Incluye **todos los comandos** que debes escribir o pegar.

- **Primera instalación:** 15–30 minutos (depende de internet y `npm install`)
- **Cada presentación después:** 1–2 minutos (solo levantar servicios)

---

## Índice

1. [Requisitos](#1-requisitos)
2. [Instalar Node.js](#2-instalar-nodejs)
3. [Copiar el proyecto](#3-copiar-el-proyecto)
4. [Abrir PowerShell en la carpeta](#4-abrir-powershell-en-la-carpeta)
5. [Método automático (recomendado)](#5-método-automático-recomendado)
6. [Método manual (si falla el automático)](#6-método-manual-si-falla-el-automático)
7. [Comprobar que todo funciona](#7-comprobar-que-todo-funciona)
8. [Abrir la tienda y cuentas demo](#8-abrir-la-tienda-y-cuentas-demo)
9. [Cada vez que vuelvas a presentar](#9-cada-vez-que-vuelvas-a-presentar)
10. [Al terminar](#10-al-terminar)
11. [Problemas y soluciones (con comandos)](#11-problemas-y-soluciones-con-comandos)
12. [Resumen de comandos](#12-resumen-de-comandos)

---

## 1. Requisitos

| Requisito | Detalle |
|-----------|---------|
| Sistema | Windows 10 u 11 (64 bits) |
| Node.js | **LTS** v20 o v22 — https://nodejs.org |
| Internet | Solo la **primera vez** (descarga de paquetes npm) |
| Espacio en disco | ~500 MB–1 GB después de `npm install` |
| Proyecto | Carpeta `hiloconecta-tienda` (USB, ZIP o clon Git) |

**No necesitas** instalar PostgreSQL aparte: el proyecto usa **Prisma Dev** (base de datos local automática).

---

## 2. Instalar Node.js

### 2.1 Descargar e instalar

1. Abre el navegador → **https://nodejs.org**
2. Pulsa el botón **LTS** (recomendado, ej. 22.x)
3. Ejecuta el instalador `.msi`
4. Deja las opciones por defecto (incluye **npm**)
5. Al finalizar → **Reinicia la laptop** (importante)

### 2.2 Verificar en PowerShell

1. Tecla **Windows**
2. Escribe `PowerShell`
3. Abre **Windows PowerShell**

Ejecuta:

```powershell
node -v
```

**Salida esperada (ejemplo):**

```text
v22.11.0
```

Ejecuta:

```powershell
npm -v
```

**Salida esperada (ejemplo):**

```text
10.9.0
```

### 2.3 Si aparece error

```text
node : El término 'node' no se reconoce...
```

**Solución:**

1. Cierra PowerShell
2. Reinicia la laptop
3. Vuelve a probar `node -v`
4. Si sigue fallando, reinstala Node LTS marcando **"Add to PATH"**

---

## 3. Copiar el proyecto

### 3.1 Dónde dejar la carpeta

Ejemplo (cambia `TuNombre` por el usuario de Windows):

```text
C:\Users\TuNombre\Desktop\hiloconecta-tienda
```

O en documentos:

```text
C:\Users\TuNombre\Documents\hiloconecta-tienda
```

**Anota la ruta completa** — la usarás en todos los comandos `cd`.

### 3.2 Qué NO copiar (ahorra tiempo y espacio)

| Carpeta/archivo | Motivo |
|-----------------|--------|
| `node_modules\` | Se crea con `npm install` (miles de archivos) |
| `.next\` | Caché temporal de Next.js |

### 3.3 Qué SÍ debe ir en la USB/ZIP

- Carpetas: `app`, `components`, `data`, `lib`, `prisma`, `public`, `scripts`, `server`, etc.
- Archivos: `package.json`, `package-lock.json`, `CUENTAS-DEMO.txt`, `.env.presentacion`, este `.md`
- Imágenes: `public\images\nosotros\`, `public\images\blog\`, `public\images\hero\`

### 3.4 Verificar que llegó bien

En PowerShell:

```powershell
cd C:\Users\TuNombre\Desktop\hiloconecta-tienda
dir package.json
```

Debe listar `package.json` sin error.

---

## 4. Abrir PowerShell en la carpeta

**Opción A — Desde el Explorador**

1. Abre la carpeta `hiloconecta-tienda` en el Explorador de archivos
2. Clic en la **barra de dirección** (donde dice la ruta)
3. Escribe: `powershell`
4. Pulsa **Enter**

**Opción B — Comando cd**

```powershell
cd C:\Users\TuNombre\Desktop\hiloconecta-tienda
```

El prompt debe quedar así:

```text
PS C:\Users\TuNombre\Desktop\hiloconecta-tienda>
```

Todas las órdenes siguientes se ejecutan **desde esa carpeta**.

---

## 5. Método automático (recomendado)

Un solo comando prepara `.env`, dependencias, base de datos (primera vez) y abre 2 ventanas + navegador.

### 5.1 Ejecutar

```powershell
cd C:\Users\TuNombre\Desktop\hiloconecta-tienda
npm run presentacion
```

Equivalente:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\iniciar-presentacion.ps1
```

### 5.2 Qué verás en la pantalla (aproximado)

```text
=== hilo-connect — inicio para presentacion ===

Node: v22.x.x
Creado .env desde .env.presentacion          ← solo si no existía .env
Instalando dependencias (npm install)...       ← solo primera vez
Configurando base de datos y datos demo...     ← solo primera vez

Abriendo 2 ventanas:
  1) Base de datos (no cerrar)
  2) Web + API (no cerrar)

Listo. Navegador: http://localhost:3000
Cuentas: lee CUENTAS-DEMO.txt
```

### 5.3 Las 2 ventanas que se abren solas

| Ventana | Título en consola | Comando interno | No cerrar |
|---------|-------------------|-----------------|-----------|
| 1 | `BASE DE DATOS - no cierres esta ventana` | `npm run db:dev` | ✓ |
| 2 | `WEB + API - no cierres esta ventana` | `npm run dev` | ✓ |

Espera **30–90 segundos** la primera vez hasta que http://localhost:3000 cargue el catálogo.

### 5.4 Si `setup` falla la primera vez

Deja abierta manualmente la base de datos y vuelve a intentar:

**Ventana 1:**

```powershell
cd C:\Users\TuNombre\Desktop\hiloconecta-tienda
npm run db:dev
```

Espera 10 segundos.

**Ventana 2:**

```powershell
cd C:\Users\TuNombre\Desktop\hiloconecta-tienda
npm run setup
```

Luego otra vez:

```powershell
npm run presentacion
```

---

## 6. Método manual (si falla el automático)

Usa esto cuando quieras control total o el script da error.

### 6.1 Crear archivo de configuración `.env`

```powershell
cd C:\Users\TuNombre\Desktop\hiloconecta-tienda
copy .env.presentacion .env
```

Comprobar:

```powershell
dir .env
```

### 6.2 Instalar dependencias (solo primera vez)

```powershell
npm install
```

- Puede tardar **5–15 minutos**
- Verás muchas líneas; al final debe volver al prompt sin error
- Si falla, revisa internet y vuelve a ejecutar `npm install`

### 6.3 Terminal 1 — Base de datos (siempre abierta)

Abre **PowerShell nueva** →

```powershell
cd C:\Users\TuNombre\Desktop\hiloconecta-tienda
npm run db:dev
```

**Salida normal (ejemplos):**

- Servidor iniciando en puerto **51214**
- O mensaje de que el servidor **ya está corriendo** → está bien, **no cierres** la ventana

**NO cierres esta terminal** durante la presentación.

### 6.4 Terminal 2 — Configuración inicial (solo primera vez en esa laptop)

Con la Terminal 1 aún abierta, abre **otra PowerShell**:

```powershell
cd C:\Users\TuNombre\Desktop\hiloconecta-tienda
npm run setup
```

Este comando hace en cadena:

1. Asegura que Prisma Dev esté arriba
2. `npm run db:push` — crea tablas
3. `npm run db:seed` — usuarios, productos, pedidos demo

**Salida esperada al final:** mensajes de seed sin error `P1001` (no puede conectar a BD).

Si error **P1001**:

```powershell
# En Terminal 1 asegúrate de tener:
npm run db:dev
# Espera 10 segundos en Terminal 2:
npm run setup
```

### 6.5 Terminal 2 — Levantar web y API (cada presentación)

```powershell
cd C:\Users\TuNombre\Desktop\hiloconecta-tienda
npm run dev
```

**Salida esperada (colores pueden variar):**

```text
[web]  ▲ Next.js ...
[web]  - Local: http://localhost:3000
[api]  API listening on port 4000
```

**NO cierres esta terminal.**

### 6.6 Abrir el navegador

Manualmente:

```text
http://localhost:3000
```

O en PowerShell:

```powershell
start http://localhost:3000
```

---

## 7. Comprobar que todo funciona

Con las 2 (o 3) terminales abiertas, en **otra** PowerShell:

```powershell
cd C:\Users\TuNombre\Desktop\hiloconecta-tienda
npm run dev:check
```

**Salida correcta:**

```text
=== Hilo-Connect - comprobacion local ===

Puerto 51214 (Postgres / prisma dev): OK
Puerto 4000 (API Express):              OK
Puerto 3000 (Next.js):                  OK

Todo listo. Abre http://localhost:3000
```

### 7.1 Health en el navegador

Abre:

```text
http://localhost:3000/api/health
```

Debe verse JSON parecido a:

```json
{
  "ok": true,
  "database": true
}
```

Si `"database": false` → falta Terminal 1 (`npm run db:dev`).

### 7.2 Comprobar base de datos con script

```powershell
npm run db:check
```

---

## 8. Abrir la tienda y cuentas demo

### 8.1 URL principal

```text
http://localhost:3000
```

### 8.2 Cuentas (archivo `CUENTAS-DEMO.txt`)

| Rol | URL después de login | Correo | Contraseña |
|-----|----------------------|--------|------------|
| **Admin** | http://localhost:3000/admin | `admin@hilo-connect.local` | `Admin1234!` |
| **Proveedor** | http://localhost:3000/proveedor | `proveedor@hilo-connect.local` | `Proveedor1234!` |
| **Cliente** | http://localhost:3000/cuenta | `cliente@hilo-connect.local` | `Cliente1234!` |
| **Proveedor pendiente** | (aprobar en admin primero) | `proveedor-pendiente@hilo-connect.local` | `Pendiente1234!` |

### 8.3 Cómo iniciar sesión

1. Clic en **Iniciar sesión** (esquina superior)
2. Pega correo y contraseña de la tabla
3. Entra al panel según el rol

### 8.4 Ruta sugerida para exponer (5–10 min)

1. **Inicio** — catálogo, categorías, buscador  
2. **Cliente** — login → producto → carrito → checkout  
3. **Proveedor** — sucursales, productos, inventario  
4. **Admin** — aprobar proveedor pendiente, ganancias, usuarios  

---

## 9. Cada vez que vuelvas a presentar

Ya instalado (`node_modules` y `.presentacion-lista` existen):

### Opción rápida

```powershell
cd C:\Users\TuNombre\Desktop\hiloconecta-tienda
npm run presentacion
```

### Opción manual (2 terminales)

**Terminal 1:**

```powershell
cd C:\Users\TuNombre\Desktop\hiloconecta-tienda
npm run db:dev
```

**Terminal 2 (espera ~10 s):**

```powershell
cd C:\Users\TuNombre\Desktop\hiloconecta-tienda
npm run dev
```

```powershell
start http://localhost:3000
```

**No hace falta** volver a `npm install` ni `npm run setup` si ya funcionó antes.

### Refrescar solo datos demo (opcional)

```powershell
npm run db:seed
```

---

## 10. Al terminar

### 10.1 Detener base de datos

```powershell
cd C:\Users\TuNombre\Desktop\hiloconecta-tienda
npm run db:stop
```

### 10.2 Cerrar terminales

En cada ventana de PowerShell: **Ctrl + C** y confirma, o cierra la ventana.

---

## 11. Problemas y soluciones (con comandos)

### Aviso amarillo en la web: "API / BD no disponible"

```powershell
# Terminal 1
npm run db:dev
# Esperar 10 s
# Terminal 2
npm run dev
```

En el navegador: botón **Reintentar**.

---

### `database: false` en /api/health

```powershell
npm run db:dev
```

Espera 10 segundos. Comprueba:

```powershell
npm run dev:check
```

---

### `API_OFFLINE` o catálogo vacío

**Causa:** solo corriste Next, no la API.

**Mal:**

```powershell
npx next dev
```

**Bien:**

```powershell
npm run dev
```

---

### `npm install` falla o EACCES

Ejecuta PowerShell **como usuario normal** (no hace falta administrador). Reintenta:

```powershell
cd C:\Users\TuNombre\Desktop\hiloconecta-tienda
npm install
```

---

### Puerto 4000 u ocupado

Ver qué proceso usa el puerto:

```powershell
netstat -ano | findstr :4000
```

Cierra otras ventanas donde hayas corrido `npm run dev`. O reinicia la laptop.

---

### Error Prisma P1001 (can't reach database)

```powershell
# 1. Terminal 1 — dejar abierta
npm run db:dev
# 2. Esperar 10-15 segundos
# 3. Terminal 2
npm run setup
```

---

### Panel admin sin gráficas

```powershell
npm install
npm run dev
```

(El paquete `recharts` debe estar instalado.)

---

### Borrar un usuario de prueba que creaste

```powershell
npm run user:list
npm run user:delete -- correo@ejemplo.com
```

---

### Reinstalar datos demo desde cero

```powershell
npm run db:dev
```

Espera 10 s, luego:

```powershell
npm run db:push
npm run db:seed
```

---

### Volver a ejecutar configuración completa (primera vez)

Borra el marcador y vuelve a correr presentación:

```powershell
del .presentacion-lista
npm run presentacion
```

---

## 12. Resumen de comandos

### Primera vez en laptop nueva

```powershell
# 1. Verificar Node
node -v
npm -v

# 2. Ir al proyecto
cd C:\Users\TuNombre\Desktop\hiloconecta-tienda

# 3. Todo automático
npm run presentacion

# 4. Comprobar
npm run dev:check
```

### Manual equivalente (primera vez)

```powershell
cd C:\Users\TuNombre\Desktop\hiloconecta-tienda
copy .env.presentacion .env
npm install
```

Terminal 1:

```powershell
npm run db:dev
```

Terminal 2:

```powershell
npm run setup
npm run dev
```

### Cada presentación

```powershell
npm run presentacion
```

o Terminal 1 `npm run db:dev` + Terminal 2 `npm run dev`

### Al cerrar

```powershell
npm run db:stop
```

---

## Seguridad (proyecto escolar)

- No subas `.env` a repositorios públicos  
- Contraseñas de `CUENTAS-DEMO.txt` son **solo para demo**  
- Pagos y correos son **simulados**  
- No uses datos reales de clientes  

---

## Archivos de ayuda en el proyecto

| Archivo | Contenido |
|---------|-----------|
| `CUENTAS-DEMO.txt` | Usuarios y contraseñas |
| `INSTALACION-PRESENTACION.md` | Esta guía |
| `.env.presentacion` | Plantilla de configuración local |

**Soporte rápido:** si algo falla, ejecuta `npm run dev:check` y sigue las instrucciones que imprime en amarillo.
