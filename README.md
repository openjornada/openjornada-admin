> 🇬🇧 [Read in English](README.en.md)

# OpenJornada Admin

Panel de administración web para OpenJornada - Sistema de gestión de registros de jornada laboral.

## Características

- **Autenticación segura**: Solo usuarios con rol "admin" pueden acceder
- **Gestión de trabajadores**: CRUD completo de trabajadores
  - Crear nuevos trabajadores
  - Editar información de trabajadores
  - Eliminar trabajadores (eliminación lógica)
- **Quioscos con PIN**: alta y revocación de tablets, códigos de activación y generación de PINs de trabajador
- **Visualización de registros**: Ver todos los registros de entrada/salida con filtros por fecha
  - Selector de columnas visibles, persistente por usuario admin
  - Columnas de totales por trabajador: diario, semanal (semana ISO) y mensual
- **Dashboard**: Estadísticas y accesos rápidos a funcionalidades principales
- **Informes y cumplimiento**: Informes mensuales, exportación (CSV/XLSX/PDF) y firmas
  - Informe mensual por trabajador con desglose diario
  - Informe mensual por empresa con resumen por trabajador
  - Estado de firmas mensuales de los trabajadores
  - Exportación a CSV, Excel y PDF para Inspección de Trabajo
- **Recordatorios SMS**: Gestión completa del sistema de recordatorios SMS
  - Configuración del servicio (activar/desactivar, horarios, frecuencia)
  - Plantilla de mensaje personalizable con etiquetas dinámicas
  - Historial de SMS enviados con filtros por fecha, estado y trabajador
  - Dashboard con estado del proveedor, créditos y estadísticas
  - Opt-out individual por trabajador desde la edición del perfil
- **Gestión de ausencias y vacaciones**: Aprobación y seguimiento de solicitudes (módulo opcional por empresa)
  - Lista y detalle de solicitudes con aprobar/rechazar (avisos y bloqueos de validación)
  - Calendario de equipo para ver quién está fuera y descarga de justificantes
  - Configuración de la política y su catálogo de tipos de ausencia
  - Casilla "Habilitar gestión de vacaciones" en la ficha de empresa
- **Planificación de turnos**: Cuadrante semanal por empresa (módulo opcional por empresa)
  - Tipos de turno (abreviatura, color, horario y descanso) y rejilla de lunes a domingo con asignación con un clic, horas personalizadas, segundo turno y borrado
  - Avisos de descanso inferior a 12 h y de turnos sobre ausencias aprobadas, total de horas por trabajador y filtro por centro de trabajo
  - Copia de la semana anterior, vista mensual de solo lectura y publicación a los trabajadores (con aviso por correo opcional)
  - Casilla "Habilitar planificación de turnos" en la ficha de empresa
- **Centros de trabajo**: Gestión de centros como subdivisión de una empresa
  - CRUD de centros (nombre, código, dirección) con filtro por empresa
  - Asignación opcional de cada trabajador a un centro por empresa
  - Columna "Centro" y filtro por centro en el listado de trabajadores
  - El borrado de un centro desasigna automáticamente a sus trabajadores (el histórico se conserva)

## Tecnologías

- Next.js 15.3.0 (App Router)
- React 19
- TypeScript
- Tailwind CSS 4.1.9
- Axios para comunicación con API
- React Hot Toast para notificaciones

## Requisitos previos

- Node.js 18+
- npm o yarn
- La API de OpenJornada corriendo en `http://localhost:8080`

## Instalación

1. Instalar dependencias:

```bash
npm install
```

2. Configurar variables de entorno:

Copiar `.env.example` a `.env` y configurar:

```bash
NEXT_PUBLIC_API_URL=http://localhost:8080
NEXT_PUBLIC_APP_NAME=OpenJornada
NEXT_PUBLIC_APP_LOGO=/logo.png
```

**Variables de entorno disponibles:**

- `NEXT_PUBLIC_API_URL`: URL de la API de OpenJornada (por defecto: `http://localhost:8080`)
- `NEXT_PUBLIC_APP_NAME`: Nombre de la aplicación que se muestra en la UI (por defecto: `OpenJornada`)
- `NEXT_PUBLIC_APP_LOGO`: Ruta al logo de la aplicación (por defecto: `/logo.png`). Debe estar en la carpeta `public/`

3. Ejecutar en modo desarrollo:

```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:3001`

## Scripts disponibles

- `npm run dev` - Ejecuta el servidor de desarrollo
- `npm run build` - Construye la aplicación para producción
- `npm start` - Inicia la aplicación en modo producción
- `npm run lint` - Ejecuta el linter

## 🐳 Imagen Docker

La imagen oficial está disponible en GitHub Container Registry:

```bash
# Última versión
docker pull ghcr.io/openjornada/openjornada-admin:latest

# Versión específica
docker pull ghcr.io/openjornada/openjornada-admin:1.0.0
```

**Plataformas soportadas:** linux/amd64, linux/arm64

### Variables de Entorno en Docker

La imagen soporta dos tipos de variables:

#### Variables Runtime (configurables en docker-compose)

Estas variables se pueden cambiar **sin reconstruir la imagen**:

| Variable | Descripción | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | URL de la API | (requerida) |
| `NEXT_PUBLIC_APP_NAME` | Nombre de la aplicación | `OpenJornada` |
| `NEXT_PUBLIC_APP_LOGO` | Ruta al logo | `/logo.png` |

```yaml
# docker-compose.yml
services:
  admin:
    image: ghcr.io/openjornada/openjornada-admin:latest
    environment:
      - NEXT_PUBLIC_API_URL=https://mi-dominio.com/api
      - NEXT_PUBLIC_APP_NAME=Mi Empresa
      - NEXT_PUBLIC_APP_LOGO=/mi-logo.png
```

#### Variables Build-time (requieren reconstruir imagen)

Estas variables se configuran en **GitHub Actions** como repository variables:

| Variable | Descripción | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_BASE_PATH` | Path base para routing (ej: `/admin`) | `` (vacío) |

Para cambiar el `basePath`, actualiza la variable en GitHub → Settings → Secrets and variables → Actions → Variables, y ejecuta el workflow.

### Cómo funciona

La imagen usa un `docker-entrypoint.sh` que reemplaza placeholders con los valores de las variables de entorno al iniciar el contenedor. Esto permite usar la misma imagen en diferentes entornos.

## Despliegue con Docker

Para desplegar en producción con Docker:

```bash
# Configurar variables de entorno
cp .env.production.example .env.production
# Editar .env.production con tus valores

# Construir y ejecutar
docker-compose -f docker-compose.prod.yml up -d
```

**Características de Docker:**
- Multi-stage build para optimizar el tamaño de la imagen (~200MB)
- Next.js standalone mode habilitado
- Usuario no-root para seguridad
- Runtime environment injection via docker-entrypoint.sh
- Auto-restart en caso de fallo

Para más detalles, ver [README.Docker.md](./README.Docker.md)

## Estructura del proyecto

```
openjornada-admin/
├── src/
│   ├── app/                 # Páginas de Next.js (App Router)
│   │   ├── login/           # Página de login
│   │   ├── workers/         # Gestión de trabajadores
│   │   │   ├── new/         # Crear trabajador
│   │   │   └── [id]/edit/   # Editar trabajador
│   │   ├── time-records/    # Visualización de registros
│   │   ├── kiosks/          # Gestión de dispositivos quiosco
│   │   ├── reports/         # Informes y cumplimiento
│   │   │   ├── page.tsx     # Hub de informes
│   │   │   ├── workers/     # Informe mensual por trabajador
│   │   │   ├── companies/   # Informe mensual por empresa
│   │   │   └── signatures/  # Estado de firmas mensuales
│   │   ├── sms/            # Configuración y gestión de SMS
│   │   │   ├── page.tsx    # Configuración y plantilla
│   │   │   └── history/    # Historial de SMS enviados
│   │   ├── layout.tsx       # Layout principal
│   │   └── page.tsx         # Dashboard
│   ├── components/          # Componentes reutilizables
│   │   ├── reports/         # Componentes de informes
│   │   │   ├── StatCard.tsx        # Tarjeta KPI (default/warning/success)
│   │   │   ├── ReportFilters.tsx   # Filtros: empresa, año, mes, trabajador
│   │   │   └── ExportButtons.tsx   # Botones de exportación CSV/XLSX/PDF
│   │   ├── sms/                  # Componentes SMS
│   │   │   ├── SmsHistoryTable.tsx   # Tabla de historial
│   │   │   ├── SmsCreditsBadge.tsx   # Badge de créditos
│   │   │   └── SmsStatusBadge.tsx    # Badge de estado
│   │   ├── AppWrapper.tsx   # Wrapper con sidebar, topnav, footer
│   │   ├── Sidebar.tsx      # Barra lateral de navegación
│   │   ├── TopNav.tsx       # Barra superior
│   │   ├── Footer.tsx       # Pie de página
│   │   └── ProtectedRoute.tsx # HOC para rutas protegidas
│   ├── contexts/            # Contextos de React
│   │   └── AuthContext.tsx  # Context de autenticación
│   ├── utils/               # Utilidades
│   │   └── dateFormatters.ts # Formateo de fechas y zonas horarias
│   └── lib/                 # Configuración
│       ├── api-client.ts    # Cliente HTTP para la API
│       └── config.ts        # Configuración de la aplicación
├── public/                  # Archivos estáticos
├── .env.example             # Ejemplo de variables de entorno
└── package.json
```

## Autenticación

El sistema de autenticación funciona de la siguiente manera:

1. Usuario ingresa credenciales en `/login`
2. Se valida que el usuario tenga rol "admin" o "inspector"
3. Se almacena el token JWT en localStorage
4. Todas las rutas (excepto /login) están protegidas
5. El token se incluye automáticamente en todas las peticiones a la API
6. Si el token expira, se redirige automáticamente a /login

## Quioscos y PIN de trabajador

En **Quioscos** se crea un dispositivo asociado a una sola empresa. El código de activación se
muestra una única vez y caduca a las 24 horas; si se pierde, se puede regenerar desde la tabla.
La tablet se activa en la webapp del tenant en `/trabajadores/kiosk`. Revocar un dispositivo
cierra sus sesiones abiertas.

Desde la ficha del trabajador, un administrador puede generar o regenerar su PIN de 6 dígitos.
El PIN solo se muestra una vez; también se puede solicitar que la API lo envíe al trabajador por
email. La API almacena un HMAC, no el PIN en claro. Rotar `PIN_HMAC_SECRET` en el backend
invalida todos los PIN existentes y obliga a regenerarlos.

## Internacionalización (i18n)

El panel soporta **español, inglés y catalán** con `next-intl` (sin segmento de idioma
en la URL; fallback por clave a `es`). Los catálogos están en `messages/{es,en,ca}.json`.
El idioma de UI se resuelve como `APIUser.language ?? navegador ?? es`, se persiste con
`PATCH /api/users/me` desde el selector del cabecera y se espeja en la cookie
`NEXT_LOCALE` para el SSR. Los errores de API se traducen por `error_code`
(códigos en `openjornada-api/docs/error-codes.md`). El campo `notification_language` de
cada empresa (en su pantalla de ajuste) controla el idioma de los emails y SMS que la
API envía a sus trabajadores, independientemente del idioma de la UI del admin.
Para añadir un idioma nuevo, ver [`docs/I18N.md`](../docs/I18N.md).

## Personalización

### Branding

Puedes personalizar el nombre y logo de la aplicación mediante las variables de entorno:

1. **Cambiar el nombre de la aplicación:**
   ```bash
   NEXT_PUBLIC_APP_NAME="Mi Sistema"
   ```
   Esto cambiará el nombre en:
   - Sidebar
   - Página de login
   - Dashboard
   - Footer
   - Título del navegador

2. **Cambiar el logo:**
   ```bash
   NEXT_PUBLIC_APP_LOGO="/mi-logo.png"
   ```
   - Coloca tu logo en la carpeta `public/` del proyecto
   - El logo se mostrará en el sidebar y en la página de login
   - Tamaño recomendado: 64x64px para el login, 32x32px para el sidebar

### Colores del tema

El diseño utiliza los mismos colores que la landing page de OpenJornada:

- **Accent**: Verde (`oklch(0.65 0.2 150)`)
- Soporte para modo claro y oscuro
- Variables CSS para fácil personalización en `src/app/globals.css`

## Endpoints de la API utilizados

- `POST /api/token` - Autenticación
- `GET /api/users/me` - Obtener usuario actual
- `GET /api/workers/` - Listar trabajadores (filtro opcional `work_center_id`)
- `POST /api/workers/` - Crear trabajador
- `GET /api/workers/{id}` - Obtener trabajador
- `PUT /api/workers/{id}` - Actualizar trabajador
- `PUT /api/workers/{id}/work-center` - Asignar/limpiar el centro del trabajador para una empresa
- `POST /api/workers/bulk-work-center` - Asignar/limpiar centro para varios trabajadores a la vez
- `DELETE /api/workers/{id}` - Eliminar trabajador (soft delete)
- `POST /api/workers/{id}/pin` - Generar o regenerar el PIN de quiosco (respuesta de un solo uso)
- `GET|POST /api/kiosk-devices` - Listar y crear quioscos
- `POST /api/kiosk-devices/{id}/activation-code` - Regenerar el código de activación
- `POST /api/kiosk-devices/{id}/revoke` - Revocar el quiosco y cerrar sus sesiones
- `DELETE /api/kiosk-devices/{id}` - Eliminar lógicamente un quiosco
- `GET /api/work-centers/` - Listar centros (filtro opcional `company_id`)
- `POST /api/work-centers/` - Crear centro
- `GET /api/work-centers/{id}` - Obtener centro
- `PUT /api/work-centers/{id}` - Actualizar centro
- `DELETE /api/work-centers/{id}` - Eliminar centro (soft delete + desasignación automática)
- `GET /api/time-records/` - Listar registros
- `GET /api/time-records/worker/{id}` - Registros por trabajador
- `GET /api/reports/monthly` - Informe mensual de empresa
- `GET /api/reports/monthly/worker/{id}` - Informe mensual de trabajador
- `GET /api/reports/export/monthly` - Exportar informe mensual (CSV/XLSX/PDF)
- `GET /api/reports/integrity/{id}` - Verificar integridad de un registro
- `GET /api/sms/credits` - Créditos y estado del proveedor
- `GET /api/sms/config` - Configuración SMS de la empresa
- `PATCH /api/sms/config` - Actualizar configuración SMS
- `GET /api/sms/template` - Plantilla de mensaje
- `PUT /api/sms/template` - Actualizar plantilla
- `POST /api/sms/template/reset` - Restaurar plantilla por defecto
- `GET /api/sms/stats` - Estadísticas de envío
- `GET /api/sms/history` - Historial de SMS
- `POST /api/workers/{id}/sms/send` - Enviar SMS a trabajador
- `GET /api/absence-policies/{company_id}` - Obtener la política de ausencias de la empresa
- `PUT /api/absence-policies/{company_id}` - Crear/actualizar la política y su catálogo de tipos
- `GET /api/absence-policies/{company_id}/types` - Catálogo de tipos de la empresa
- `GET /api/absences/` - Listar solicitudes (filtros: `company_id` obligatorio, `status`, `worker_id`, `start_date`, `end_date`)
- `GET /api/absences/{id}` - Detalle de solicitud (incluye `validation_errors` si está pendiente)
- `PATCH /api/absences/{id}` - Aprobar/rechazar solicitud
- `GET /api/absences/calendar` - Calendario de equipo (vista admin)
- `GET /api/absences/attachments/{attachment_id}` - Descargar justificante
- `GET|POST /api/shift-types`, `PUT|DELETE /api/shift-types/{id}` - Tipos de turno de la empresa
- `GET /api/shift-plans` - Cuadrante de un rango (máximo 42 días) con avisos y cambios pendientes
- `PUT /api/shift-plans/cell` - Reemplazar los turnos de una celda (trabajador y día)
- `POST /api/shift-plans/copy-week` - Copiar una semana a otra (`skip` u `overwrite`)
- `POST /api/shift-plans/publish` - Publicar el rango a los trabajadores

## Desarrollo

### Agregar una nueva página

1. Crear archivo en `src/app/nueva-ruta/page.tsx`
2. Usar `AppWrapper` para incluir layout
3. La ruta estará protegida automáticamente

### Agregar endpoint a la API

1. Agregar método en `src/lib/api-client.ts`
2. Usar en componentes: `await apiClient.nuevoMetodo()`

## 📄 Licencia

GNU Affero General Public License v3.0 (AGPL-3.0) - Ver archivo LICENSE en la raíz del proyecto.

## 👨‍💻 Autor

OpenJornada es un proyecto desarrollado por **[HappyAndroids](https://happyandroids.com)**.

## 🤝 Contribuciones

Las contribuciones son bienvenidas. Por favor abre un issue antes de hacer cambios grandes.

## 🔗 Enlaces

- **Sitio web**: [www.openjornada.es](https://www.openjornada.es)
- **Desarrollado por**: [HappyAndroids](https://happyandroids.com)
- **Email**: info@openjornada.es

---

Un proyecto de [HappyAndroids](https://happyandroids.com) | [OpenJornada](https://www.openjornada.es)
