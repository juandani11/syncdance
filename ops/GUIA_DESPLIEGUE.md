# Guía de despliegue de SyncDance en producción

Esta guía cubre el despliegue completo en un servidor Linux con Docker
Compose: qué datos hacen falta, **cómo obtener cada uno** (dominio, secretos,
Firebase, correo, firma del APK…), dónde se guardan, cómo se completan y cómo
se comprueba que funcionan. El manual operativo del día a día (logs, semilla,
copias, restauración) está en [README.md](README.md); esta guía lo complementa.

Al terminar tendrás:

- `https://TU-DOMINIO` con la landing, el panel web y la API bajo HTTPS
  automático (Caddy).
- Un superadministrador propio de producción (no existe `admin/admin`).
- Catálogo estándar y de canto instalado.
- Copias diarias de base y archivos, con copia externa y prueba de restauración.
- Un APK de release firmado con clave propia, publicado desde el panel.
- Push de Firebase y correo de recuperación configurados y comprobados.

> **Regla de oro:** los secretos viven solo en el servidor
> (`.env.prod`, `backend/secrets/`) y en tu gestor de contraseñas. Nunca en
> git, en capturas ni en el chat. `.gitignore` ya excluye `.env*`,
> `backend/secrets/`, `mobile/android/key.properties`, `*.apk` y `*.jks` no se
> versiona porque vive fuera del repositorio.

## 1. Qué se despliega

```text
Internet
   │ 80/443
   ▼
Caddy (HTTPS automático; único puerto expuesto)
   ▼
web (nginx: Angular + proxy /api, /admin, /static)
   ▼
backend (Django + gunicorn; migra y ejecuta la semilla al arrancar)
   ├──► PostgreSQL 16 (datos, sin puerto público)
   └──► Redis 7 ──► celery (referencias, correo, push)
                      ▲
                      └── celery-beat (recordatorios, reintentos cada 5 min)
backup (copia diaria de PostgreSQL y del volumen media en ./backups)
```

| Servicio | Imagen / construcción | Función |
| --- | --- | --- |
| `caddy` | `caddy:2-alpine` | HTTPS automático; publica 80 y 443 |
| `web` | `frontend/Dockerfile` | Landing, panel Angular y entrada a Django |
| `backend` | `backend/Dockerfile` | API Django, admin, migraciones y semilla |
| `celery` | `backend/Dockerfile` | Videos maestros, correo y envío de push |
| `celery-beat` | `backend/Dockerfile` | Tareas periódicas (una sola instancia) |
| `postgres` | `postgres:16-alpine` | Base de datos |
| `redis` | `redis:7-alpine` | Cola y resultados de Celery |
| `backup` | `postgres:16-alpine` | Copia cada `BACKUP_INTERVAL_HOURS` en `./backups` |

Requisitos mínimos: servidor Linux con Docker Engine y el plugin `docker
compose` (Compose v2), **4 GB de RAM** (MediaPipe procesa un video a la vez),
2 vCPU y disco suficiente para videos, referencias y APKs (40 GB es un buen
punto de partida). Un dominio propio con registro DNS al servidor y puertos
80/443 abiertos.

## 2. Inventario: qué información necesitas y cómo se obtiene

### 2.1 Secretos y credenciales

| Dato | Variable / archivo | Cómo se obtiene | Cómo se comprueba |
| --- | --- | --- | --- |
| Clave secreta de Django | `DJANGO_SECRET_KEY` en `.env.prod` | Generarla: `python3 -c "import secrets; print(secrets.token_urlsafe(50))"`. No reutilizar la de desarrollo. | `gunicorn` arranca (si falta o es débil, Django no inicia). Cambiarla invalida todas las sesiones y JWT. |
| Contraseña de PostgreSQL | `POSTGRES_PASSWORD` en `.env.prod` | Generarla con el mismo comando. Sin `$`, `#`, comillas ni espacios. | `docker compose ... exec backend python manage.py dbshell` conecta; `backup` hace copia. |
| Correo del superadministrador | `SEED_ADMIN_EMAIL` | Un correo que controles y no esté registrado antes en la plataforma. | `manage.py shell -c "..."` muestra `is_superuser=True` (ver paso 7). |
| Usuario del superadministrador | `SEED_ADMIN_USERNAME` | Eliges un nombre; si queda vacío se usa el correo. | Inicio de sesión en `https://TU-DOMINIO/ingresar`. |
| Contraseña inicial del superadministrador | `SEED_ADMIN_PASSWORD` | La eliges. Django exige: mínimo 8 caracteres, no común, no solo números y no demasiado parecida al correo o usuario. | El arranque del backend no falla con `SEED_ADMIN_PASSWORD no sirve`. Cámbiala al primer ingreso. |
| Clave API de Brevo (correo) | `BREVO_API_KEY` en `.env.prod` | Panel de Brevo → **SMTP & API → API keys → Generate a new API key (v3)**. Se muestra una sola vez. | `manage.py sendtestemail` llega al destinatario y el log de `celery` no muestra rechazo. |
| Remitente verificado | `MAIL_FROM` | Un correo o dominio verificado en Brevo (**Senders, Domains & Dedicated IPs**). | Brevo acepta el envío de prueba; un remitente sin verificar devuelve 400/401. |
| Nombre visible del remitente | `MAIL_FROM_NAME` | Lo eliges, p. ej. `SYNCDANCE`. | Se ve en la bandeja del destinatario. |
| Credenciales SMTP (alternativa a Brevo) | `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `EMAIL_USE_TLS` | Panel del proveedor SMTP (por ejemplo, credenciales SMTP o contraseña de aplicación). | `sendtestemail` con `MAIL_PROVIDER=smtp`. |
| Clave de servicio de Firebase | `backend/secrets/firebase-admin.json` y `FIREBASE_CREDENTIALS=/app/secrets/firebase-admin.json` | Consola de Firebase → configuración del proyecto → **Cuentas de servicio → Generar nueva clave privada**. Descarga un JSON; renómbralo a `firebase-admin.json`. | `fcm.is_configured()` devuelve `True`; un evento genera una notificación en el teléfono. |
| Configuración pública de Firebase para Android | `mobile/android/app/google-services.json` | Consola de Firebase → configuración del proyecto → tus apps Android → descargar `google-services.json`. **Ya está en el repositorio** para el proyecto `syncdance-d6457` (paquetes `ai.syncdance.syncdance_mobile` y `.dev`). Solo se reemplaza si creas otro proyecto Firebase. | `flutter build apk --release` compila sin error de `google-services` y la app obtiene token. |
| Clave de firma del APK | `~/syncdance-release.jks` + `mobile/android/key.properties` | Se crea una vez con `keytool` (paso 9). El `.jks` y sus contraseñas se guardan **fuera del repositorio y con copia de seguridad**. | `scripts/build_release.ps1` acepta la clave y publica un APK que actualiza al instalado. |
| Acceso SSH al servidor | Clave `~/.ssh/id_ed25519` del equipo de despliegue | `ssh-keygen -t ed25519`; se copia la pública al servidor o al panel del proveedor. | `ssh deploy@IP` entra sin contraseña. |
| Acceso a Git | Clave SSH de despliegue o token de solo lectura | Configuración de GitHub → SSH and GPG keys, o token fine-grained de lectura. | `git fetch` en el servidor funciona. |
| Credenciales de copia externa | Configuración de `rclone`/`restic`/bucket | Panel del almacenamiento elegido (S3, Backblaze B2, Google Drive, otro servidor). | `rclone ls remote:` lista el destino y la copia aparece tras el primer envío. |

### 2.2 Dominio, red y servidor

| Dato | Dónde se obtiene | Cómo se comprueba |
| --- | --- | --- |
| Dominio | Registrador (Namecheap, Cloudflare Registrar, GoDaddy, etc.). Evita subdominios de proveedores que Let's Encrypt no certifica (p. ej. `*.amazonaws.com`; en Azure sí sirve `<nombre>.<región>.cloudapp.azure.com`). | `nslookup TU-DOMINIO` o `dig +short TU-DOMINIO`. |
| Registro DNS A | Zona DNS del dominio → nuevo registro `A` con nombre `@` (y opcional `www`) apuntando a la IP pública. Si usas Cloudflare, empieza en **DNS only** o en **Full (strict)**; el modo Flexible rompe HTTPS. | El A devuelve la IP del servidor. |
| Correo para avisos de certificado | `ACME_EMAIL` en `.env.prod`: un buzón que leas (avisos de vencimiento de Let's Encrypt). | Caddy arranca y emite el certificado; `docker compose ... logs caddy`. |
| IP pública del servidor | Panel del VPS (Azure, AWS, Hetzner, DigitalOcean, etc.). | `curl -4 ifconfig.me` desde el servidor coincide. |
| Puertos abiertos | Panel del proveedor (security group / NSG / firewall) y `ufw`/`firewalld` del servidor: 22 (idealmente restringido a tu IP), 80 y 443. | `curl -I http://TU-DOMINIO` y `https://TU-DOMINIO` desde fuera. |
| Usuario y host SSH | Panel del proveedor o usuario creado en el servidor. | `ssh deploy@IP`. |

### 2.3 Parámetros que se eligen (no se obtienen de terceros)

| Variable | Para qué sirve | Valor recomendado |
| --- | --- | --- |
| `SYNCDANCE_DOMAIN` | Dominio que usa Caddy para el certificado y Django para `PUBLIC_WEB_URL`. Sin esquema ni barra final. | `syncdance.tudominio.com` |
| `DJANGO_ALLOWED_HOSTS` | Hosts que Django acepta. | `TU-DOMINIO,localhost,backend` |
| `DJANGO_CSRF_TRUSTED_ORIGINS` | Orígenes HTTPS del admin/panel. | `https://TU-DOMINIO` |
| `DJANGO_SECURE_HSTS_SECONDS` | Duración de HSTS. | `86400` al empezar; `31536000` (un año) cuando el dominio sea definitivo. |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_USERNAME`, `SEED_ADMIN_PASSWORD` | Primera cuenta superadministrador. | Ver 2.1; la semilla solo crea lo que falta. |
| `LEGAL_CONTROLLER` | Nombre del responsable que aparece en `/privacidad` y `/terminos`. | Tu nombre u organización. |
| `LEGAL_CONTACT_EMAIL` | Correo de contacto de privacidad/términos. | Un buzón real. `check --deploy` avisa si falta. |
| `MAIL_PROVIDER` | Cómo sale el correo: `brevo`, `smtp` o `console`. | `brevo` en producción. |
| `CORS_ALLOWED_ORIGINS` | Orígenes de navegador distintos al dominio (normalmente ninguno). | Vacío. |
| `PUBLIC_WEB_URL` | Solo si la web pública no es `https://SYNCDANCE_DOMAIN` (proxy externo). | Omitir. |
| `GUNICORN_WORKERS` | Procesos de Django. | `3` (ajustar a CPU/RAM). |
| `CELERY_CONCURRENCY` | Videos procesados a la vez. | `1` en servidores de 4 GB. |
| `BACKUP_KEEP_DAYS` / `BACKUP_INTERVAL_HOURS` | Retención y frecuencia de copias locales. | `14` y `24`. |
| `HTTP_PORT` / `HTTPS_PORT` | Solo para pruebas locales de la pila de producción. | Omitir (80/443). |
| `DJANGO_LOG_FORMAT` / `DJANGO_LOG_LEVEL` | Logs JSON (por defecto) o texto legible. | Omitir, o `text`/`INFO` al depurar. |

### 2.4 Artefactos que no son variables de entorno

| Artefacto | Origen | Dónde termina |
| --- | --- | --- |
| `google-services.json` | Consola de Firebase (o el ya versionado). | `mobile/android/app/google-services.json` antes de compilar. |
| APK de release firmado | `mobile/scripts/build_release.ps1` (o `flutter build apk --release`). | Se sube en `https://TU-DOMINIO/panel/app`, no a git. |
| Catálogo inicial | Comandos de gestión `load_default_catalog`, `generate_standard_catalog`, `generate_singing_catalog`. | Base de datos. |
| Textos legales | `frontend/src/app/features/legal` (borrador a revisar con asesoría legal). | Se publican con la web; si cambian, sube `LEGAL_TERMS_VERSION` en `backend/config/settings/base.py`. |
| Modelo de pose del servidor | Se descarga al construir la imagen (`install_pose_model`) en `/opt/syncdance/pose_landmarker_lite.task`. | Imagen Docker. |
| Registros DNS del correo | Los indica Brevo al verificar el dominio (SPF, DKIM y DMARC recomendado). | Zona DNS. |
| Destino de copias externas | Almacenamiento fuera del servidor. | Bucket/carpeta remota. |

### 2.5 Cuentas necesarias

| Cuenta / servicio | Coste | Para qué | Datos que aporta |
| --- | --- | --- | --- |
| Registrador de dominio | Pago anual | Dominio y DNS | Dominio, registro A, DNS de correo |
| Proveedor de VPS | Pago mensual | Servidor Linux | IP, SSH, firewall |
| GitHub | Gratis | Código | Acceso de solo lectura al repositorio |
| Firebase (Google) | Gratis (FCM) | Push Android | `firebase-admin.json`, `google-services.json` |
| Brevo (o SMTP propio) | Plan gratuito con límite diario / pago | Correo de recuperación | `BREVO_API_KEY`, remitente verificado |
| Almacenamiento externo | Según proveedor | Copias fuera del servidor | Credenciales de `rclone`/bucket |
| Equipo de compilación Android | Gratis | Generar el APK | Flutter 3.44.2, JDK 17, Android SDK, `keytool` |

Servicios opcionales: monitoreo de errores (Sentry), monitoreo de
disponibilidad y almacenamiento de objetos si crecen los videos. No hacen
falta claves de IA generativa: el análisis de pose ocurre en el teléfono y
MediaPipe corre en el servidor sin claves externas.

### 2.6 Valores fijos que conviene conocer

No salen de `.env`, pero afectan la operación:

| Valor | Dónde | Nota |
| --- | --- | --- |
| `TIME_ZONE = "America/La_Paz"` | `backend/config/settings/base.py` | Cambiarlo es un cambio de código y requiere reconstruir. |
| `LEGAL_TERMS_VERSION = "2026-11-17"` | `backend/config/settings/base.py` | Subirla si cambian los textos legales. |
| JWT: acceso 15 min, refresco 30 días, rotación con lista negra | `SIMPLE_JWT` en `base.py` | El teléfono guarda solo el refresh token. |
| Límite de APK: 250 MB | `backend/apps/backoffice/services.py` | nginx acepta hasta 260 MB (`frontend/nginx.conf`). |
| `applicationId`: `ai.syncdance.syncdance_mobile` | `mobile/android/app/build.gradle.kts` | Cambiarlo crea otra app y rompe actualizaciones. |
| Android 7.0+ (API 24) | `mobile/android/app/build.gradle.kts` | iOS fuera de alcance. |
| Límites de intentos (login 10/min, registro 100/h, etc.) | `REST_FRAMEWORK` en `base.py` | Protegen cuentas y códigos de curso. |
| Paquetes Firebase: `ai.syncdance.syncdance_mobile` y `.dev` | `google-services.json` | El sufijo `.dev` es para builds debug. |

## 3. Procedimiento paso a paso

### Paso 1 — Dominio, DNS y firewall

1. Registra el dominio (o usa uno existente) y crea el registro `A` hacia la
   IP pública del servidor.
2. En el firewall del proveedor abre **80/tcp y 443/tcp** (y 22 restringido a
   tu IP). Caddy necesita ambos para el certificado y las redirecciones.
3. Espera la propagación DNS y compruébalo desde tu equipo:

   ```sh
   nslookup TU-DOMINIO
   ```

### Paso 2 — Servidor y Docker

1. Crea el VPS con Ubuntu 24.04 LTS (o Debian 12). Entra por SSH con un
   usuario con `sudo`.
2. Actualiza e instala Docker Engine y el plugin Compose (procedimiento oficial
   de Docker para tu distribución). Un ejemplo habitual:

   ```sh
   sudo apt-get update && sudo apt-get upgrade -y
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker "$USER"
   ```

   Cierra y abre la sesión SSH para que el grupo `docker` aplique.
3. Abre el firewall del sistema:

   ```sh
   sudo ufw allow OpenSSH
   sudo ufw allow 80/tcp
   sudo ufw allow 443/tcp
   sudo ufw enable
   ```

4. Comprueba: `docker --version` y `docker compose version`.
5. Clona el repositorio en el servidor:

   ```sh
   git clone https://github.com/Brayanbrx/syncdance.git
   cd syncdance
   ```

### Paso 3 — Generar secretos y preparar carpetas

En el servidor, dentro del repositorio:

```sh
python3 -c "import secrets; print(secrets.token_urlsafe(50))"   # DJANGO_SECRET_KEY
python3 -c "import secrets; print(secrets.token_urlsafe(32))"   # POSTGRES_PASSWORD
mkdir -p backend/secrets backups
chmod 700 backend/secrets
cp .env.prod.example .env.prod
chmod 600 .env.prod
```

Guarda una copia de estos valores en tu gestor de contraseñas.

> **Ojo con `POSTGRES_PASSWORD`:** PostgreSQL solo la aplica al crear el
> volumen la primera vez. Si la cambias después en `.env.prod`, el backend no
> podrá conectar. Para rotarla más adelante, cámbiala primero dentro de
> PostgreSQL (`ALTER USER syncdance PASSWORD '...'`) o restaura una copia.

### Paso 4 — Obtener las credenciales de Firebase (push)

**Con el proyecto actual `syncdance-d6457`** (recomendado si tienes acceso):

1. Entra en <https://console.firebase.google.com> y abre el proyecto
   `syncdance-d6457` (o pide acceso a quien lo administre).
2. Ve a **Configuración del proyecto → Cuentas de servicio** y pulsa
   **Generar nueva clave privada**. Se descarga un JSON.
3. Renómbralo a `firebase-admin.json` y súbelo por `scp` (o copia y pega el
   contenido en un archivo) a `backend/secrets/firebase-admin.json` en el
   servidor. Permisos: `chmod 600 backend/secrets/firebase-admin.json`.
4. `mobile/android/app/google-services.json` ya está en el repositorio y
   contiene los dos paquetes Android (`ai.syncdance.syncdance_mobile` y el
   `.dev` de depuración), así que no hay que tocar la app.

**Si creas tu propio proyecto Firebase:**

1. En Firebase crea un proyecto. En **Configuración del proyecto → Tus apps**
   añade dos apps Android con los paquetes exactos:
   `ai.syncdance.syncdance_mobile` y `ai.syncdance.syncdance_mobile.dev`.
2. Descarga el `google-services.json` que ofrece Firebase y reemplaza
   `mobile/android/app/google-services.json` en tu copia de compilación
   (no hace falta versionarlo si mantienes el proyecto original).
3. Genera la clave de servicio (pasos anteriores) y súbela al servidor como
   `backend/secrets/firebase-admin.json`.
4. Si FCM responde «API has not been used» habilita *Firebase Cloud Messaging
   API* (`cloudmessaging.googleapis.com`) en Google Cloud Console.
5. Recompila el APK (paso 10). Un APK antiguo sigue apuntando al proyecto
   Firebase anterior.

En ambos casos, `docker-compose.prod.yml` monta `backend/secrets` como solo
lectura en `/app/secrets` y `.env.prod` apunta
`FIREBASE_CREDENTIALS=/app/secrets/firebase-admin.json`. El JSON **nunca** se
construye dentro de la imagen (`.dockerignore` excluye `secrets/`). Sin el
archivo, la bandeja y la web funcionan igual; solo se omite el push del sistema.

### Paso 5 — Obtener la clave de correo (Brevo) o SMTP

**Brevo (recomendado):**

1. Crea una cuenta en <https://www.brevo.com> y verifica tu correo de acceso.
2. En **Senders, Domains & Dedicated IPs**:
   - Opción rápida: verifica un remitente concreto y usa ese correo en
     `MAIL_FROM`.
   - Opción completa: añade tu dominio y publica los registros DNS que Brevo
     indique (DKIM/SPF; añade DMARC si puedes). Espera la verificación.
3. En **SMTP & API → API keys** genera una clave v3 y cópiala una sola vez
   (empieza por `xkeysib-`). Esa es `BREVO_API_KEY`.
4. En `.env.prod`:

   ```dotenv
   MAIL_PROVIDER=brevo
   MAIL_FROM=TU-REMITENTE-VERIFICADO
   MAIL_FROM_NAME=SYNCDANCE
   BREVO_API_KEY=xkeysib-...
   ```

5. Si Brevo tiene activada la restricción por IP (**Authorised IPs**), añade la
   IP pública del servidor. Un 401/400 no se reintenta: el log de `celery` lo
   muestra; los 5xx y caídas de red sí se reintentan.

**SMTP propio** (por ejemplo, otro proveedor):

```dotenv
MAIL_PROVIDER=smtp
MAIL_FROM=TU-REMITENTE@ejemplo.com
EMAIL_HOST=smtp.ejemplo.com
EMAIL_PORT=587
EMAIL_HOST_USER=usuario
EMAIL_HOST_PASSWORD=contraseña-smtp
EMAIL_USE_TLS=true
```

`MAIL_PROVIDER=console` no envía correo (útil solo en pruebas). Sin
`MAIL_PROVIDER` y con SMTP mal configurado, la recuperación de contraseña
fallará al intentar enviar. Con `brevo`, si faltan la clave o `MAIL_FROM`, el
backend **no arranca** y lo dice en el log.

### Paso 6 — Completar `.env.prod`

Edita `.env.prod` con tus valores. Ejemplo mínimo completo:

```dotenv
# Dominio (Caddy y enlaces de recuperación)
SYNCDANCE_DOMAIN=syncdance.tudominio.com
ACME_EMAIL=tunombre@tudominio.com

# Django
DJANGO_SECRET_KEY=<token-urlsafe-50>
DJANGO_ALLOWED_HOSTS=syncdance.tudominio.com,localhost,backend
DJANGO_CSRF_TRUSTED_ORIGINS=https://syncdance.tudominio.com
DJANGO_SECURE_HSTS_SECONDS=86400

# Primer superadministrador
SEED_ADMIN_EMAIL=admin@tudominio.com
SEED_ADMIN_USERNAME=admin
SEED_ADMIN_PASSWORD=<contraseña-fuerte-elegida>

# PostgreSQL
POSTGRES_DB=syncdance
POSTGRES_USER=syncdance
POSTGRES_PASSWORD=<token-urlsafe-32>

# Procesos
GUNICORN_WORKERS=3
CELERY_CONCURRENCY=1

# Legal
LEGAL_CONTROLLER=Tu nombre u organización
LEGAL_CONTACT_EMAIL=privacidad@tudominio.com

# Correo
MAIL_PROVIDER=brevo
MAIL_FROM=TU-REMITENTE-VERIFICADO
MAIL_FROM_NAME=SYNCDANCE
BREVO_API_KEY=xkeysib-...

# Push
FIREBASE_CREDENTIALS=/app/secrets/firebase-admin.json

# Copias
BACKUP_KEEP_DAYS=14
BACKUP_INTERVAL_HOURS=24

CORS_ALLOWED_ORIGINS=
```

Reemplaza todos los marcadores `<...>` por tus valores reales. El dominio aparece en **tres** sitios: `SYNCDANCE_DOMAIN`,
`DJANGO_ALLOWED_HOSTS` y `DJANGO_CSRF_TRUSTED_ORIGINS`; si los cambias a
medias, el panel fallará por CSRF o Django responderá `DisallowedHost`.
`PUBLIC_WEB_URL` se deriva de `SYNCDANCE_DOMAIN`; solo defínelo si la web
pública tiene otra URL.

No uses comillas, espacios alrededor de `=` ni `$` en los valores (Compose
interpola `$VAR`). Si generaste la contraseña con un método que incluye `$`,
vuelve a generarla. `docker compose` lee `.env.prod` como `env_file`; los
comentarios `#` al inicio de línea están permitidos.

Valida la sintaxis antes de levantar nada:

```sh
docker compose -f docker-compose.prod.yml config >/dev/null && echo "Compose OK"
```

### Paso 7 — Primer despliegue

```sh
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f backend
```

Qué debe ocurrir:

1. `postgres` y `redis` quedan `healthy`.
2. `backend` aplica migraciones, ejecuta `manage.py seed` y arranca gunicorn.
   En el log aparece el superadministrador creado (o que ya existe).
3. `web` espera a que `backend` esté sano; `caddy` obtiene el certificado.
4. `backup` empieza su bucle; `celery` y `celery-beat` se conectan a Redis.

Comprueba el health check y el HTTPS:

```sh
curl -fsS https://TU-DOMINIO/api/health/
# {"status":"ok","service":"syncdance-backend","environment":"production"}

curl -I https://TU-DOMINIO/
```

Verifica que el admin y el correo están bien configurados:

```sh
docker compose -f docker-compose.prod.yml exec backend python manage.py check --deploy
docker compose -f docker-compose.prod.yml exec backend python manage.py sendtestemail TU-CORREO@EJEMPLO.COM
docker compose -f docker-compose.prod.yml logs --tail=100 celery
```

Comprueba la semilla y Firebase:

```sh
docker compose -f docker-compose.prod.yml exec backend python manage.py shell -c \
  "from django.contrib.auth import get_user_model; U=get_user_model(); print(list(U.objects.filter(is_superuser=True).values_list('username','email')))"

docker compose -f docker-compose.prod.yml exec backend python manage.py shell -c \
  "from apps.notifications import fcm; print('FCM configurado:', fcm.is_configured())"
```

Debe imprimir el superusuario y `FCM configurado: True` (si es `False`,
revisa que el archivo exista en el servidor y que el contenedor lo vea en
`/app/secrets/firebase-admin.json`).

Entra en `https://TU-DOMINIO/ingresar` con la cuenta semilla y cámbiale la
contraseña desde la web. La semilla no vuelve a tocarla; puedes dejar
`SEED_ADMIN_PASSWORD` vacío o fuera del archivo cuando ya exista la cuenta
(el arranque no falla si el superusuario ya existe).

### Paso 8 — Instalar el catálogo

Sin esto, **Cantar** queda vacía y **Bailar** no tiene rutinas. Los comandos
son idempotentes y repetibles:

```sh
docker compose -f docker-compose.prod.yml exec backend python manage.py load_default_catalog
docker compose -f docker-compose.prod.yml exec backend python manage.py generate_standard_catalog
docker compose -f docker-compose.prod.yml exec backend python manage.py generate_singing_catalog
```

El segundo y el tercero generan referencias y pueden tardar; siguen en
`celery`. Vigila `docker compose -f docker-compose.prod.yml logs -f celery
backend`. En el panel (`/panel`) y en la landing deben aparecer las rutinas.

### Paso 9 — Firmar y compilar el APK

Se hace en un equipo de desarrollo con Flutter 3.44.2, JDK 17 y Android SDK.
La clave se crea **una sola vez** y se conserva para siempre: Android solo
actualiza una app firmada con la misma clave. Si se pierde, los alumnos deben
desinstalar y pierden el historial local no sincronizado.

**Crear la clave (PowerShell en Windows):**

```powershell
keytool -genkey -v -keystore $env:USERPROFILE\syncdance-release.jks `
  -keyalg RSA -keysize 2048 -validity 10000 -alias syncdance
```

En Linux/macOS:

```sh
keytool -genkey -v -keystore ~/syncdance-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias syncdance
```

Guarda el `.jks` y sus contraseñas en tu gestor de contraseñas y en una copia
fuera del computador. Crea `mobile/android/key.properties` (ignorado por git):

```properties
storeFile=C:/Users/<usuario>/syncdance-release.jks
storePassword=<contraseña>
keyAlias=syncdance
keyPassword=<contraseña>
```

**Compilar y publicar** (el servidor debe ser HTTPS; el script se niega si no
lo es, si falta `key.properties` o si el código no supera al último publicado):

```powershell
cd mobile
./scripts/build_release.ps1 -Server https://TU-DOMINIO -Version 1.0.0 -Build 1
```

- `Version` es la versión visible (`x.y.z`); `Build` es el `versionCode` y debe
  subir en cada APK.
- Para APKs más livianos por arquitectura: añade `-SplitPerAbi` (la mayoría de
  teléfonos usa `app-arm64-v8a-release.apk`; el panel acepta un solo APK por
  versión, así que sube solo el que elijas).
- El script imprime tamaño y SHA-256 de cada APK. El APK completo pesa ~94 MB
  e incluye el modelo de pose; el límite del servidor es 250 MB.
- Sube `build/app/outputs/flutter-apk/app-release.apk` en
  `https://TU-DOMINIO/panel/app`. La versión y el código se leen del propio
  APK; si no coinciden con lo escrito, se rechaza.
- Pulsa **Publicar**. La landing ofrecerá esa versión y la app avisará a los
  alumnos con versiones anteriores al abrir Inicio.

Si no usas PowerShell, el comando equivalente es:

```sh
flutter build apk --release --build-name=1.0.0 --build-number=1 \
  --dart-define=API_BASE_URL=https://TU-DOMINIO/api
```

La URL de la API se incrusta en la compilación: una build de release sin
`https://` no intenta conectarse y muestra «Esta copia de la app no tiene
configurado el servidor». Para desarrollo, `flutter run` usa
`API_BASE_URL`/`WEB_BASE_URL` de `--dart-define` (ver README raíz).

### Paso 10 — Comprobar el push de extremo a extremo

El push real no se puede validar en este entorno (falta la clave de servicio
del proyecto y un teléfono físico con servicios de Google). En el servidor:

1. Instala el APK publicado en un teléfono Android 7+ con Google Play
   Services, inicia sesión y acepta el permiso de notificaciones (Android 13+).
2. En el servidor, comprueba que el teléfono quedó registrado:

   ```sh
   docker compose -f docker-compose.prod.yml exec backend python manage.py shell -c \
     "from apps.notifications.models import PushDevice; print(list(PushDevice.objects.values_list('platform','app_version','user__username')))"
   ```

3. Dispara un evento que genere aviso (por ejemplo, crea una tarea en un curso
   o publica una rutina en el catálogo). Debe aparecer la notificación con la
   app cerrada y en la bandeja de la app; los logs de `celery` muestran
   `push sent`.
4. Si no llega: revisa `fcm.is_configured()`, el log `push skipped:
   FIREBASE_CREDENTIALS not configured`, el permiso de notificaciones y que el
   teléfono no sea un emulador sin Google Play Services. Los errores de
   credenciales (`push credentials rejected`) no borran tokens; los tokens
   inválidos se eliminan solos.

Queda pendiente la validación física del flujo completo (permiso, recepción en
background/cerrada y deep link) según `mobile/VALIDACION_FISICA.md`.

### Paso 11 — Copias externas y prueba de restauración

El servicio `backup` escribe cada 24 h en `./backups`:

- `db-AAAAMMDD-HHMMSS.dump` (base completa en formato custom)
- `media-AAAAMMDD-HHMMSS.tar.gz` (videos, referencias, APKs)

Borra las copias de más de 14 días. **Las copias en el mismo servidor no
protegen si se pierde el servidor**: programa un envío diario fuera (otro
servidor, S3, Backblaze B2, Drive) con `rclone`, `restic` o `rsync`. Ejemplo
con `rclone` en el cron de root:

```cron
15 3 * * * rclone copy /ruta/a/syncdance/backups remoto:syncdance-backups >>/var/log/syncdance-backup.log 2>&1
```

Prueba la restauración al menos una vez al mes (no toca la base real):

```sh
docker compose -f docker-compose.prod.yml exec backup \
  sh /ops/restore.sh --verify /backups/db-AAAAMMDD-HHMMSS.dump
```

El procedimiento completo de restauración (detener backend/celery, restaurar
base y media, reiniciar) está en [README.md](README.md#restaurar).

## 4. Actualizaciones y rollback

**Actualizar** (haz una copia antes; las migraciones corren solas):

```sh
docker compose -f docker-compose.prod.yml exec backup sh /ops/backup.sh
docker tag syncdance-backend:prod syncdance-backend:$(date +%Y%m%d-%H%M)
docker tag syncdance-web:prod syncdance-web:$(date +%Y%m%d-%H%M)
git pull
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml ps
curl -fsS https://TU-DOMINIO/api/health/
```

`git pull` no toca `.env.prod` ni `backend/secrets/` (no versionados). Si el
`Dockerfile` cambiara y necesitara nuevas variables, `docker compose ... config`
y el log de `backend` lo indicarán.

**Rollback de código:**

```sh
git checkout <tag-o-commit-anterior>
docker compose -f docker-compose.prod.yml up -d --build
```

Ojo: las migraciones de Django no se revierten automáticamente. Si la versión
nueva aplicó una migración incompatible, restaura la copia previa con
`restore.sh` tras detener `backend`, `celery` y `celery-beat`; si solo cambió
código sin migraciones, basta con volver al commit anterior. Para cambios
grandes, prueba primero la pila en una laptop con
`HTTP_PORT=8880 HTTPS_PORT=8443` y `SYNCDANCE_DOMAIN=localhost`.

## 5. Diagnóstico rápido

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| Caddy no obtiene certificado | DNS aún no apunta al servidor, puerto 80/443 cerrado o Cloudflare en modo que interfiere | `dig +short TU-DOMINIO`; abre 80/443 en proveedor y `ufw`; usa DNS only o Full (strict); `logs caddy` |
| `502 Bad Gateway` | `backend` no está sano | `docker compose ... ps` y `logs backend`; suele ser una variable obligatoria o la base |
| `400 Bad Request` / `DisallowedHost` | Dominio fuera de `DJANGO_ALLOWED_HOSTS` | Añádelo y `up -d backend celery celery-beat` |
| `CSRF verification failed` en el panel | Falta `https://TU-DOMINIO` en `DJANGO_CSRF_TRUSTED_ORIGINS` | Corrige y recrea `backend` |
| El backend se detiene al arrancar | `DJANGO_SECRET_KEY` ausente/débil, `MAIL_PROVIDER=brevo` sin clave o remitente, `SEED_ADMIN_PASSWORD` vacío o débil | Lee el log de `backend`: el mensaje dice cuál |
| `password authentication failed for user "syncdance"` | Cambiaste `POSTGRES_PASSWORD` después de crear el volumen | Restaura el valor anterior o cámbiala dentro de PostgreSQL y luego en `.env.prod` |
| El correo no llega | Remitente sin verificar, clave incorrecta, IP no autorizada en Brevo o DNS pendiente | `sendtestemail`; `logs celery`; revisa Senders/Domains y Authorised IPs |
| `push skipped: FIREBASE_CREDENTIALS not configured` | Falta `backend/secrets/firebase-admin.json` o el montaje | Coloca el JSON con permisos 600 y `up -d backend celery celery-beat`; `fcm.is_configured()` |
| `push credentials rejected` | Credenciales de servicio inválidas o proyecto incorrecto | Genera una clave nueva en Firebase y reemplaza el JSON |
| La app dice «no tiene configurado el servidor» | APK compilado sin `API_BASE_URL=https://...` | Recompila con el script; la build release exige HTTPS |
| La app no conecta pero el navegador sí | APK apunta a otro dominio, HTTP o certificado inválido | Revisa `--Server` al compilar; renueva el certificado (`logs caddy`) |
| `413 Request Entity Too Large` al subir APK | APK supera 250 MB o nginx | El límite del API es 250 MB; usa `-SplitPerAbi` |
| Una referencia se queda `PENDING` | `celery` caído, sin RAM o Redis desconectado | `logs celery redis`; `CELERY_CONCURRENCY=1`; comprueba RAM/swap |
| El disco se llena | Videos, referencias o copias locales | Amplía disco; mueve copias fuera; ajusta `BACKUP_KEEP_DAYS` |
| Error de puerto ocupado | 80/443 en uso (otro nginx/Apache) | Detén el servicio que ocupa el puerto o usa `HTTP_PORT`/`HTTPS_PORT` solo en pruebas |
| Hora desplazada | Zona fija `America/La_Paz` | Ajusta `TIME_ZONE` en `base.py` y reconstruye si el despliegue es para otra zona |

## 6. Lista de verificación final

- [ ] Dominio resuelve al servidor; 80/443 abiertos; HTTPS válido.
- [ ] `.env.prod` con permisos 600 y fuera de git; `docker compose ... config` válido.
- [ ] `DJANGO_SECRET_KEY` y `POSTGRES_PASSWORD` aleatorios y guardados.
- [ ] Superadministrador creado, contraseña cambiada y guardada.
- [ ] `check --deploy` sin advertencias propias; `LEGAL_CONTACT_EMAIL` definido.
- [ ] `/privacidad` y `/terminos` con el responsable correcto (revisión legal pendiente).
- [ ] Correo de recuperación probado (`sendtestemail` y flujo real).
- [ ] `backend/secrets/firebase-admin.json` presente, permisos 600 y `fcm.is_configured()` en `True`.
- [ ] Push probado en teléfono físico; pendiente validación física completa.
- [ ] Catálogo estándar y de canto instalado.
- [ ] APK firmado con clave propia, publicado en `/panel/app` y actualización desde la app comprobada.
- [ ] Copia local diaria funcionando; copia externa programada; `restore.sh --verify` correcto.
- [ ] Logs JSON revisados sin secretos ni datos personales.
- [ ] Actualizaciones y rollback documentados; imágenes etiquetadas antes de actualizar.
- [ ] `git status` limpio de secretos y artefactos (`key.properties`, `*.jks`, `backend/secrets/`, `.env.prod`).

## 7. Referencias

- Operación diaria, semilla, logs, copias y restauración: [README.md](README.md)
- Configuración de FCM y reintentos: `backend/apps/notifications/README.md`
- Firma y publicación del APK: `mobile/android/README.md`
- Documentación general y validación: `README.md` (raíz)
- Endurecimiento de la pila: `docker-compose.prod.yml`, `ops/Caddyfile`,
  `frontend/nginx.conf`, `backend/config/settings/production.py`.
