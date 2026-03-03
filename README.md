TramiAcademia – Guías de uso y estructura de la API

TramiAcademia es una plataforma de aprendizaje para usuarios y editores, que permite gestionar tareas, tests, logros, artículos y videos de manera organizada y visual.

Todos los artículos, videos, tests y tareas se relacionan a través de una Categoría, que representa el área de capacitación del usuario dentro de la empresa.

🔧 API – Estructura – Modelos principales
1. Usuarios

Representa a los usuarios del sistema y sus roles.

nombre (string)

nombreCompleto (string)

roles (enum: usuario, editor)

contraseña (string, encriptada)

2. Logros

Registra los logros obtenidos al interactuar con la plataforma.

Eventos: finalizar test, completar un todo, leer un artículo, ver un video completo

Campos: nombre, usuarioId, fecha, icono

3. Empresa

Información de las empresas que gestionan el contenido.

nombre (string)

imagen (URL)

4. Categoría

Área de capacitación donde se organiza el contenido.

nombre (string)

categoríaPadre (_id opcional)

jerarquía (número, por defecto 0)

empresa (referencia a Empresa)

5. Artículo

Contenidos educativos en HTML con historial de versiones.

titulo (string)

texto (HTML con imágenes y estilos)

fechaEdición (Date)

autor (Usuario)

categoríaId (Categoría)

Funcionalidad: se edita con CKEditor, que permite insertar imágenes y videos embebidos.

6. Todo (Checklist)

Gestión de listas de tareas por usuario.

titulo (string)

tareasBase (array de referencias a Tareas)

categoríaId (Categoría)

Cada usuario obtiene su propia copia de tareas que puede marcar como completadas.

7. Tareas

Estado individual de cada tarea por usuario.

usuarioId (Usuario)

tareaId (tarea base)

completada (boolean)

8. Video

Contenidos multimedia.

urlYouTube (string)

titulo (string)

categoríaId (Categoría)

9. Test

Evaluaciones con preguntas y logros asociados.

Características:

Máximo 10 preguntas por test, cada una con 3 opciones.

Aprobación con al menos 8 respuestas correctas.

Intentos ilimitados.

Al completarlo, otorga logros configurables para el usuario.

# Guías de uso (Usuarios y Editores)
.ENV EXAMPLE (Guárdalo como api/.env.)
# Puerto del servidor
PORT=8080

# Conexión a MongoDB
MONGODB_URI=mongodb://localhost:27017/trami_academia

# Ruta a archivos estáticos del front (relativa a la carpeta api/)
PUBLIC_HTML=./front/browser

# JWT / Autenticación
SECRET_KEY=cambia_esta_clave_super_secreta
ADMIN_USER=admin

LLOGUEARSE : auto-login por query params en login.component.ts.
user=macopi (case-insensitive) no exige empresa y procede con user/pass; para otros usuarios, sigue requiriendo empresa.
Backend ya permite omitir empresa en login solo para macopi.
Uso:
Para macopi: http://localhost:4200/login?user=macopi&pass=12345

Para otros: http://localhost:4200/login?user=juan&pass=12345&empresa=TramiDeudas


**Nota:** Estos usuarios son para pruebas iniciales. Se recomienda crear nuevos usuarios para uso real.

---

## 📚 Guías de uso


### 👤 Guía rápida para usuarios

Completá tus tareas pendientes (Checklist).

Al terminar, realizá el test.

Al aprobar el test, obtendrás nuevos logros.

Accesos clave

✅ Checklist: /usuario/todo

📝 Tests: /usuario/test

🏆 Logros: /usuario/logro

🎥 Video y artículos: accesibles desde el dashboard y menús

Cómo leer las tarjetas

Icono + título en color

Título principal en negro y subtítulo en gris

Cada card es clickeable (stretched-link) con botón “Ir a …”

Buenas prácticas

Ver/leer el contenido antes del test

Completar todas las tareas del checklist asignadas a la categoría en la que te estás capacitando

Revisar “Tests pendientes” y “Tests realizados” en la vista de Tests

🖋 Guía para editores

El panel del editor te permite preparar el aprendizaje por categoría y ver el impacto en el Dashboard.

**Flujo recomendado para preparar una categoría**

1) Crear estructura
- Empresas (por nombre)
- Categorías y subcategorías (asociadas a empresa por nombre)

2) Cargar contenido
- 🎥 Videos: se ven antes de rendir el test
- 📄 Artículos: lectura previa para complementar

3) Evaluación y progreso
- 🧪 Tests: preguntas, opciones y respuesta correcta; asociar a la categoría
- 📋 Checklist: tareas que describen el recorrido ("Ver video: …", "Leer artículo: …", "Realizar test: …")
- 🏆 Logros: los usuarios los reciben automáticamente al aprobar el test

**Cómo navega un usuario por categoría**
- Desde el menú lateral elige una categoría → ve Videos, Artículos, Tests y Avance de tareas
- Debe ver/leer el contenido y luego rendir el test; al aprobar, obtiene el logro y su checklist avanza

**Dashboard del editor (solo lo relevante)**
- Crear: accesos directos para crear Artículos, Videos, Checklists y Tests
- Gestionar: acceso a Categorías, Logros y Tareas
- Resumen: conteos claves del contenido creado y, cuando aplique, desglose por empresa

**Buenas prácticas**
- Primero estructura (Empresas/Categorías), luego contenido y tests
- Nombra videos/artículos/tests con títulos claros (facilita checklists y reportes)
- Mantén activos solo los tests vigentes (los usuarios no ven inactivos)

🔧 Instalación y ejecución

Backend (API)

1) Ir a la carpeta `api`

```bash
cd api
npm install
```

2) Crear `.env` (ejemplo mínimo)

```
PORT=8080
MONGODB_URI=mongodb://localhost:27017/tramiacademia
SECRET_KEY=cambia-esto
PUBLIC_HTML=../app/dist/app/browser
```

3) Iniciar API

```bash
npm start
# Servirá en http://localhost:8080 y expondrá rutas bajo /api
```

Frontend (Angular)

1) Ir a la carpeta `app`

```bash
cd app
npm install
```

2) Iniciar Angular

```bash
npm start
# Abrirá http://localhost:4200
```

Configuración de API (Frontend)

- Centralizado en `app/src/environments/environment.ts`:

```
export const environment = {
  apiBaseUrl: 'http://localhost:8080/api'
};
```

- Los servicios usan `environment.apiBaseUrl`. Para cambiar la URL, edita ese archivo o define variantes por entorno con reemplazos en `angular.json`.

Notas de integración

- El backend aplica CORS para `http://localhost:4200` y expone la API en `http://localhost:8080/api`.
- Los servicios Angular usan `environment.apiBaseUrl` (por defecto `http://localhost:8080/api`).
- Para servir el frontend desde la API en producción, asegúrate de que `PUBLIC_HTML` apunte a la carpeta de build (`app/dist/app/browser`).

🧩 CKEditor en Angular

Este proyecto usa CKEditor 5 para Angular (no React).

Instalación:

```bash
cd app
npm install --save @ckeditor/ckeditor5-angular @ckeditor/ckeditor5-build-classic
```

Uso básico:

- Importar `CKEditorModule` y usar el componente en las vistas. Ya está integrado en `app/src/app/components/articulo/articulo.component.ts` junto con una configuración que permite subir imágenes en Base64 (sin servicios externos) y herramientas de edición comunes.

🔐 Autenticación

- Endpoint: `POST http://localhost:8080/api/auth/login`
- Body esperado (auto‑registro si el usuario no existe y se envía `empresaId` válido):

```json
{ "user": "macopi", "pass": "ASD12A", "empresaId": "<ObjectId>" }
```

- Respuesta: `{ token: "<JWT>" }` o `{ message, token }` en auto‑registro.
- Enviar el token en `Authorization: Bearer <token>` para acceder al resto de recursos.

Roles y permisos

- `usuario`: acceso de lectura a contenido asignado por empresa/categoría.
- `editor`: además puede crear/editar/eliminar `empresa`, `categoria`, etc. (verifica middleware `authorizeRoles`).

🌐 Endpoints principales

Base: `http://localhost:8080/api`

- `/auth/login` (POST) – login/auto‑registro y obtención de token.
- `/empresa` (GET) – lista; (POST/PUT/DELETE) – requiere rol `editor`.
- `/categoria` (GET) – lista; (POST/PUT/DELETE) – requiere rol `editor`.
- `/articulo` (GET/POST/PUT/DELETE) – CRUD de artículos; `/articulo/categoria/:categoriaId` para filtrar.
- `/logros` (GET/POST/PUT/DELETE) – CRUD de logros.
- `/usuarios` (GET/POST/PUT/DELETE) – CRUD de usuarios.
- `/tareas` (GET/POST/PUT/DELETE) – CRUD de tareas de usuario.
- `/video` (GET/POST/PUT/DELETE) – CRUD de videos.
- `/todo` (GET/POST/PUT/DELETE) – CRUD de checklists.
- `/test` (GET/POST/PUT/DELETE) – CRUD de tests y verificación.

⚠️ Recomendaciones de seguridad

- No pasar credenciales en query string. Usar el formulario de login (POST a `/auth/login`).
- Mantener `SECRET_KEY` fuera del repositorio (usar variables de entorno/secretos de despliegue).
- Configurar CORS por entorno y dominios permitidos.

🧪 Usuario de prueba

- Editor: usuario `macopi`, contraseña `ASD12A` (solo para pruebas locales). Considera cambiarla o crear cuentas de demo separadas.

📎 Notas de CRM/alta de usuarios

El alta desde la UI usa el endpoint de login para auto‑registro cuando no existe el usuario y se envía `empresaId` válido. No usar URLs con `?user=...&pass=...`; en su lugar, enviar JSON por `POST`.

📄 Ejemplo de empresaId para la base de datos

```
id: 68adbd474f649c039e6f4d4e
nombre: "Tramitex"
imagen: "https://tramitex.es/wp-content/uploads/2019/02/Tramitex-logo1-e1551132…"
__v: 0
```

🧭 Primer inicio (onboarding)

Para usuarios (rol "usuario")

1) Iniciar sesión: ir a `http://localhost:4200/login` y usar tus credenciales.
2) Dashboard: verás accesos a Checklist, Tests, Logros, Artículos y Videos.
3) Checklist: marca tareas completadas en `Usuario > Checklist`.
4) Tests: cuando termines de ver contenidos, rinde el test en `Usuario > Tests`.
5) Logros: al aprobar tests, revisa tus logros en `Usuario > Logros`.

Para editores (rol "editor")

1) Iniciar sesión con la cuenta de editor (por ejemplo de demo: `macopi / ASD12A`).
2) Crear Empresa(s): `Editor > Empresas`.
3) Crear Categorías: `Editor > Categorías` (asigna empresa y jerarquía).
4) Cargar Contenido: `Editor > Artículos` y `Editor > Videos`.
5) Crear Checklist y Tareas: `Editor > Checklist` y `Editor > Tareas`.
6) Crear Tests y Logros: `Editor > Tests` y `Editor > Logros`.
7) Ver Resumen: usa el dashboard del editor para métricas.

Cerrar sesión y sesión persistente

- El token se guarda en `localStorage` bajo la clave `auth_token`.
- Para cerrar sesión: usa la opción de salir en la UI; si hay problemas, borra `auth_token` del navegador.

Problemas frecuentes al iniciar sesión

- 401 Token no proporcionado: asegura enviar `Authorization: Bearer <token>` al consumir la API.
- 401 Credenciales incorrectas: verifica usuario/contraseña. Si usas auto‑registro, incluye `empresaId` válido.
- CORS: si el frontend no puede llamar a la API en desarrollo, confirma que la API corre en `http://localhost:8080` y que CORS permita `http://localhost:4200`.
- Base de datos: verifica `MONGODB_URI` y que MongoDB esté en ejecución.
