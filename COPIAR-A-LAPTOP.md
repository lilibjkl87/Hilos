# Copiar hilo-connect a otra laptop (paso a paso)

Guía para llevar el proyecto en **USB/ZIP** e instalarlo bien en la laptop de presentación.

---

## PARTE 1 — En tu PC (de donde copias)

### 1.1 Cerrar el proyecto en tu PC

Cierra terminales donde corra `npm run dev` o `npm run db:dev` (Ctrl+C).

### 1.2 Qué SÍ copiar

Copia **toda** la carpeta `hiloconecta-tienda` **incluyendo**:

- `app`, `components`, `data`, `lib`, `prisma`, `public`, `scripts`, `server`
- `package.json`, `package-lock.json`
- `prisma.config.ts`
- `.env.presentacion`
- `CUENTAS-DEMO.txt`
- `COPIAR-A-LAPTOP.md`, `INSTALACION-PRESENTACION.md`
- `public/images/` (tus fotos de Nosotros y Blog)

### 1.3 Qué NO copiar

| No copiar | Motivo |
|-----------|--------|
| `node_modules\` | Se crea con `npm install` en la laptop (muy pesado, se corrompe al cancelar) |
| `.next\` | Caché temporal |
| `.env` | Es de tu PC; en la laptop se crea desde `.env.presentacion` |
| `.presentacion-lista` | Opcional; si lo copias, el script no repetirá setup |

### 1.4 Cómo copiar

**USB:** pegar la carpeta en la memoria.

**ZIP:** clic derecho en la carpeta → Comprimir → enviar el `.zip` (sin `node_modules` dentro).

---

## PARTE 2 — En la laptop de presentación

### 2.1 Instalar Node.js (solo una vez en esa laptop)

1. https://nodejs.org → descargar **LTS**
2. Instalar con opciones por defecto
3. **Reiniciar** la laptop

Comprobar en PowerShell:

```powershell
node -v
npm -v
```

### 2.2 Pegar el proyecto en disco interno (recomendado)

**Mejor** que solo USB:

```text
C:\Users\NOMBRE\Desktop\hiloconecta-tienda
```

Si viene en ZIP: clic derecho → **Extraer todo** a Escritorio.

### 2.3 Abrir PowerShell en la carpeta

1. Abrir la carpeta en el Explorador
2. Barra de dirección → escribir `powershell` → Enter

O:

```powershell
cd C:\Users\NOMBRE\Desktop\hiloconecta-tienda
```

---

## PARTE 3 — Instalación (primera vez en esa laptop)

### Paso A — Archivo de configuración

```powershell
copy .env.presentacion .env
```

### Paso B — Dependencias (no cancelar)

```powershell
npm install
```

- Tarda **5–20 minutos**
- **No** presiones Ctrl+C
- Si antes falló: borrar `node_modules` y repetir:

```powershell
Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
npm cache clean --force
npm install
```

### Paso C — Base de datos (Ventana 1)

```powershell
npx prisma dev
```

- Primera vez: crea el servidor `default`
- La ventana **queda abierta** → no cerrar
- Esperar URL tipo `postgres://...@localhost:51214/...`

### Paso D — Tablas y datos demo (Ventana 2)

Nueva PowerShell:

```powershell
cd C:\Users\NOMBRE\Desktop\hiloconecta-tienda
npm run setup
```

### Paso E — Web + API (misma Ventana 2 o nueva)

```powershell
npm run dev
```

Abrir: **http://localhost:3000**

### Paso F — Comprobar

```powershell
npm run dev:check
```

Los tres puertos deben decir **OK**.

---

## PARTE 4 — Método automático (alternativa)

Después de `npm install` y `copy .env.presentacion .env`:

```powershell
npm run presentacion
```

Abre 2 ventanas + navegador. No cerrarlas durante la demo.

---

## PARTE 5 — Cuentas demo

Ver `CUENTAS-DEMO.txt`:

- Admin: `admin@hilo-connect.local` / `Admin1234!`
- Proveedor: `proveedor@hilo-connect.local` / `Proveedor1234!`
- Cliente: `cliente@hilo-connect.local` / `Cliente1234!`

---

## PARTE 6 — Cada presentación (ya instalado)

**Opción rápida:**

```powershell
npm run presentacion
```

**Opción manual:**

Ventana 1:

```powershell
npm run db:dev
```

Ventana 2 (esperar 10 s):

```powershell
npm run dev
```

---

## PARTE 7 — Al terminar

```powershell
npm run db:stop
```

Cerrar ventanas de PowerShell.

---

## Errores frecuentes

| Error | Solución |
|-------|----------|
| `No prisma servers found to start` | Primero `npx prisma dev`, no solo `start` |
| `TAR_ENTRY_ERROR` en npm install | Borrar `node_modules`, `npm install` completo sin cancelar |
| `node` no reconoce | Reinstalar Node y reiniciar |
| API/BD no disponible | Ventana 1 `db:dev` + Ventana 2 `npm run dev` |
