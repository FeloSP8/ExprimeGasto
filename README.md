# ExprimeGasto 🍋 — Control de Gastos con sabor a calle Limón

Aplicación web para **subir tu Excel del banco**, analizarlo y proponerte **ahorros** con visualizaciones claras.
Hecha con humor cítrico porque… ¡vivimos en **calle Limón**!

## ✨ Características
- 📥 **Importación de Excel/CSV** del banco (drag & drop) con validación y procesamiento automático
- 🏷️ **Categorización automática** mediante reglas regex editables desde la UI
- 📊 **Dashboard completo** con análisis mensual, tendencias y visualizaciones con Recharts/D3
- 🧾 **CRUD completo de gastos** con búsqueda, filtrado avanzado y edición en tiempo real
- 🤖 **Análisis con IA** (OpenAI GPT) para insights inteligentes sobre tus gastos
- 🎵 **Verificación de pagos compartidos** (ej: cuenta de Spotify en grupo)
- 📈 **Analíticas avanzadas**: gastos por categoría, evolución mensual, top gastos
- 🔒 **Privacidad primero**: datos locales por defecto, control total sobre tus datos
- 🍋 **Interfaz intuitiva** con diseño moderno y microcopy con humor cítrico

## 🧱 Stack Tecnológico

### Frontend
- **React 18** + **TypeScript** - Framework UI
- **Vite** - Build tool y dev server
- **TailwindCSS** - Estilos utility-first
- **Recharts** + **D3.js** - Visualizaciones de datos
- **Axios** - Cliente HTTP
- **React Router** - Navegación
- **SheetJS (xlsx)** - Procesamiento de Excel

### Backend
- **Node.js** + **Express** + **TypeScript** - API REST
- **Prisma** - ORM para PostgreSQL
- **PostgreSQL** - Base de datos relacional
- **Multer** - Manejo de uploads
- **OpenAI API** - Análisis inteligente con GPT

### DevOps
- **Docker Compose** - Contenedorización de PostgreSQL
- **ESLint** - Linter
- **TypeScript** - Type safety
- Scripts de inicio automatizados (PowerShell y Bash)

## 📁 Estructura del Proyecto
```
GastosLimon/
├── backend/                    # API REST con Express
│   ├── src/
│   │   ├── index.ts           # Punto de entrada del servidor
│   │   ├── routes/            # Rutas de la API
│   │   │   ├── upload.ts
│   │   │   ├── expenses.ts
│   │   │   ├── categories.ts
│   │   │   ├── analytics.ts
│   │   │   ├── categorizationRules.ts
│   │   │   ├── aiAnalysis.ts
│   │   │   └── spotifyCheck.ts
│   │   └── services/          # Lógica de negocio
│   │       ├── excelParser.ts
│   │       └── categorizationRules.ts
│   ├── prisma/
│   │   ├── schema.prisma      # Esquema de base de datos
│   │   └── seed.ts            # Datos de ejemplo
│   ├── uploads/               # Archivos Excel subidos (gitignored)
│   └── dist/                  # Build compilado
├── frontend/                   # Aplicación React
│   ├── src/
│   │   ├── App.tsx            # Componente principal
│   │   ├── components/        # Componentes React
│   │   │   ├── Dashboard.tsx
│   │   │   ├── ExpensesList.tsx
│   │   │   ├── FileUpload.tsx
│   │   │   ├── EditExpenseModal.tsx
│   │   │   ├── CategorizationRulesManager.tsx
│   │   │   ├── AIAnalysis.tsx
│   │   │   └── SpotifyCheck.tsx
│   │   └── main.tsx
│   └── public/
├── docker-compose.yml          # Configuración PostgreSQL
├── start.ps1                   # Script inicio Windows
├── start.sh                   # Script inicio Linux/Mac
├── stop.ps1                    # Script detención Windows
├── stop.sh                     # Script detención Linux/Mac
├── .gitignore                  # Archivos ignorados por Git
└── README.md                   # Esta documentación
```

---

## 🚀 Inicio Rápido

### Prerrequisitos
- **Node.js** 18+ y npm
- **Docker Desktop** (para la base de datos PostgreSQL)
- Git (opcional)

### 1. Instalar dependencias

**Backend:**
```bash
cd backend
npm install
```

**Frontend:**
```bash
cd frontend
npm install
```

### 2. Configurar variables de entorno

Crea los archivos `.env` a partir de los ejemplos (si existen) o crea los siguientes:

**Backend** (`backend/.env`):
```env
DATABASE_URL="postgresql://gastoslimon:gastoslimon123@localhost:5432/exprimegasto?schema=public"
PORT=5175
NODE_ENV=development
UPLOAD_DIR=./uploads
MAX_FILE_SIZE_MB=10
OPENAI_API_KEY=tu_api_key_aqui  # Opcional, para análisis con IA
```

**Frontend** (`frontend/.env`):
```env
VITE_API_URL=http://localhost:5175
VITE_APP_NAME=ExprimeGasto
```

> 💡 **Nota:** Si cambias las credenciales de PostgreSQL en `docker-compose.yml`, actualiza `DATABASE_URL` en `backend/.env`.  
> 🔑 **OpenAI API Key**: Opcional, pero necesario para usar la función de análisis con IA. Obtén tu clave en [platform.openai.com/api-keys](https://platform.openai.com/api-keys).

### 3. Arrancar la base de datos

Desde la raíz del proyecto:
```bash
docker-compose up -d
```

Esto levanta PostgreSQL en el puerto `5432`. Para verificar:
```bash
docker ps
```

### 4. Configurar Prisma

**Opción A - Usar migraciones (recomendado para producción):**
```bash
cd backend
npm run prisma:generate
npm run prisma:migrate
# Cuando pida nombre de migración, usa: init
```

**Opción B - Sincronizar esquema directamente (más rápido para desarrollo):**
```bash
cd backend
npx prisma db push
```

> 💡 **Nota:** `db push` sincroniza el esquema directamente sin crear migraciones. Úsalo en desarrollo. Para producción, usa `migrate`.

**Opcional - Poblar datos de ejemplo:**
```bash
npm run seed
```

> ⚠️ **Nota sobre errores de base de datos:** Si ves errores en los logs de PostgreSQL sobre "database gastoslimon does not exist", puedes crear esa base de datos ejecutando:
> ```bash
> docker exec gastoslimon-db psql -U gastoslimon -d postgres -c "CREATE DATABASE gastoslimon;"
> ```
> La app usa `exprimegasto`, pero algunas herramientas pueden intentar conectarse a `gastoslimon`.

### 5. Arrancar la aplicación

#### Opción A: Scripts automáticos (recomendado)

**Windows:**
```powershell
.\start.ps1
```

**Linux/Mac:**
```bash
chmod +x start.sh
./start.sh
```

Los scripts automatizan:
- ✅ Verificación de Docker
- ✅ Inicio de PostgreSQL
- ✅ Configuración de Prisma
- ✅ Ejecución de migraciones
- ✅ Inicio del backend y frontend

#### Opción B: Manual

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

El backend estará disponible en `http://localhost:5175`

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

El frontend estará disponible en `http://localhost:5173` (o el puerto que Vite asigne)

### 6. Verificar que todo funciona

- **Backend**: `http://localhost:5175` → Debería mostrar `{"message":"🍋 ExprimeGasto API...","version":"1.0.0"}`
- **Frontend**: `http://localhost:5173` → Interfaz de la aplicación
- **Prisma Studio** (opcional): `cd backend && npm run prisma:studio` → Interface visual para la BD

### 🛑 Detener la aplicación

#### Con scripts (si usaste start.ps1 o start.sh)
**Windows:**
```powershell
.\stop.ps1
```

**Linux/Mac:**
```bash
./stop.sh
```

#### Manualmente
```bash
# Detener Docker (detiene PostgreSQL)
docker-compose down

# O si quieres eliminar los datos también:
docker-compose down -v

# Detener procesos Node manualmente si es necesario
# (Ctrl+C en las terminales donde corren backend/frontend)
```

---

# 📄 Formato de Excel del banco (edición calle Limón) 🍋

El Excel de ejemplo (`Movimientos_30_10_2025.xlsx`) contiene **dos bloques en la misma hoja**:

## 1) MOVIMIENTOS PENDIENTES
**Encabezados:** `Fecha` · `Descripción` · `Importe` · `Divisa`  
**Notas:**
- Operaciones aún **no contabilizadas**.
- `Importe` con signo (gasto negativo, ingreso positivo).
- Fecha en **DD/MM/YYYY**.

## 2) MOVIMIENTOS (contabilizados)
**Encabezados:** `Fecha contable` · `Fecha valor` · `Descripción` · `Importe` · `Saldo` · `Divisa`  
**Notas:**
- `Importe` con signo; `Saldo` tras el movimiento.
- Fechas en **DD/MM/YYYY**.

### Normalización a nuestro esquema

```ts
type BankRow = {
  source: "pendiente" | "contabilizado";
  bookingDate: string;  // ISO (YYYY-MM-DD) -> Fecha contable o Fecha (pendiente)
  valueDate?: string;   // ISO (YYYY-MM-DD) -> solo en contabilizados
  description: string;
  amount: number;       // EUR; negativos = gasto
  currency: "EUR";
  balance?: number;     // solo en contabilizados
  raw?: Record<string, unknown>;
};
```

**Mapeo de campos**
- **Pendientes** → `Fecha`→`bookingDate`, `Descripción`→`description`, `Importe`→`amount`, `Divisa`→`currency`, `source="pendiente"`.
- **Contabilizados** → `Fecha contable`→`bookingDate`, `Fecha valor`→`valueDate`, `Descripción`→`description`, `Importe`→`amount`, `Saldo`→`balance`, `Divisa`→`currency`, `source="contabilizado"`.

**Normalizaciones**
- Fechas **DD/MM/YYYY → ISO**.
- Decimales con **punto** (se convierte `,`→`.` si apareciera).
- `amount` redondeado a 2 decimales y con el **signo** del banco.

### Limpieza y alias útiles
- Compactar espacios en `Descripción`, mayúsculas coherentes.
- Alias sugeridos (editables por el usuario):
  - `WEB CRTM` → Transporte
  - `CAJERO EURONET` → Efectivo/Retirada
  - `RECIB /COMERCIALIZADORA...` → Hogar > Energía
  - `PAGO BIZUM A ...` → Transferencias p2p
  - `TRANSF /...` → Transferencias bancarias
  - `WWW.AMAZON.*`/`ZARA`/`COSTCO` → Comercio

### Reglas de categorización (starter kit)
```json
[
  { "match": "(?i)mercadona|carrefour|alcampo|bm\s", "category": "Supermercado" },
  { "match": "(?i)zara|primark|corte\s?ingles", "category": "Ropa y complementos" },
  { "match": "(?i)costco", "category": "Supermercado" },
  { "match": "(?i)expsanbernardino|expconde|parkin|ora\b", "category": "Transporte/Parking" },
  { "match": "(?i)web\s?crtm|metro|bus|renfe", "category": "Transporte" },
  { "match": "(?i)euronet|cajero", "category": "Efectivo" },
  { "match": "(?i)recib\s?/comercializadora|endesa|iberdrola|naturgy", "category": "Hogar > Energía" },
  { "match": "(?i)netflix|spotify|icloud|prime", "category": "Suscripciones" },
  { "match": "(?i)bizum", "category": "Transferencias p2p" },
  { "match": "(?i)transfer|transf\s?/", "category": "Transferencias bancarias" }
]
```

> ⚠️ Estas reglas son **sugerencias**; la UI permite **editarlas** y la app aprende de tus correcciones.

---

## ✅ Validaciones al importar
- Rechazar filas sin fecha o sin descripción.
- `Divisa` ≠ `EUR`: marcar para revisión.
- Límite de tamaño de archivo y número de filas configurable.
- Generar **reporte de errores** (CSV/JSON descargable) con la línea original.

---

## 📈 Resumen del Excel de ejemplo
- **Rango contabilizado:** **2025-08-01 → 2025-10-30**
- **Total movimientos:** **227**  (contabilizados: **223**, pendientes: **4**)
- **Distribución:** **191 gastos** / **36 ingresos**
- **Suma neta del periodo:** **-3998.05 €**

---

## 🔌 API REST

Base URL por defecto: `http://localhost:5175`

### Endpoints Principales

#### Upload y Procesamiento
| Método | Ruta | Descripción | Parámetros |
|--------|------|-------------|------------|
| `POST` | `/upload` | Sube y procesa Excel/CSV del banco | `file` (multipart/form) |

**Ejemplo:**
```bash
curl -F "file=@Movimientos_30_10_2025.xlsx" http://localhost:5175/upload
```

#### Gastos (Expenses)
| Método | Ruta | Descripción | Query Params |
|--------|------|-------------|--------------|
| `GET` | `/expenses` | Lista paginada de gastos con filtros | `page`, `limit`, `type` (gastos/ingresos), `source`, `categoryId`, `month`, `year` |
| `POST` | `/expenses` | Crea nuevo gasto/ingreso | Body JSON |
| `PATCH` | `/expenses/:id` | Edita gasto existente | Body JSON |
| `DELETE` | `/expenses/:id` | Elimina gasto | - |

**Ejemplos:**
```bash
# Listar gastos del mes actual
GET /expenses?type=gastos&month=10&year=2025

# Listar ingresos sin categoría
GET /expenses?type=ingresos&categoryId=null
```

#### Categorías
| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/categories` | Lista todas las categorías con conteo de gastos |
| `POST` | `/categories` | Crea nueva categoría |
| `PATCH` | `/categories/:id` | Edita categoría |
| `DELETE` | `/categories/:id` | Elimina categoría |

#### Analíticas
| Método | Ruta | Descripción | Query Params |
|--------|------|-------------|--------------|
| `GET` | `/analytics/summary` | Resumen general (totales, balance) | - |
| `GET` | `/analytics/by-category` | Gastos agrupados por categoría | `period` (all/month/year), `month`, `year` |
| `GET` | `/analytics/monthly` | Evolución mensual de gastos e ingresos | `months` (default: 12) |
| `GET` | `/analytics/top-expenses` | Top N gastos más grandes | `limit` (default: 10) |

**Ejemplos:**
```bash
# Resumen del mes actual
GET /analytics/summary

# Gastos por categoría del mes
GET /analytics/by-category?period=month&month=10&year=2025

# Evolución de últimos 6 meses
GET /analytics/monthly?months=6
```

#### Reglas de Categorización
| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/categorization-rules` | Lista todas las reglas (ordenadas) |
| `POST` | `/categorization-rules` | Crea nueva regla regex |
| `PATCH` | `/categorization-rules/:id` | Edita regla |
| `DELETE` | `/categorization-rules/:id` | Elimina regla |

#### Análisis con IA
| Método | Ruta | Descripción | Requisitos |
|--------|------|-------------|------------|
| `POST` | `/ai-analysis` | Analiza gastos con OpenAI GPT | `OPENAI_API_KEY` en .env, Body: `{ "query": "..." }` |

**Ejemplo:**
```bash
curl -X POST http://localhost:5175/ai-analysis \
  -H "Content-Type: application/json" \
  -d '{"query": "¿Cuáles son mis mayores gastos este mes?"}'
```

#### Spotify Check (Funcionalidad específica)
| Método | Ruta | Descripción | Query Params |
|--------|------|-------------|--------------|
| `GET` | `/spotify-check` | Verifica pagos compartidos de Spotify | `months` (default: 12) |

Detecta automáticamente:
- Cobros de Spotify en gastos
- Pagos de personas en grupo (entre días 20-22 del mes)
- Calcula cuotas esperadas y estado de pagos

---

### Códigos de Respuesta

- `200` - Éxito
- `400` - Error de validación
- `404` - Recurso no encontrado
- `500` - Error del servidor
- `429` - Rate limit (OpenAI)
- `401` - API key inválida (OpenAI)

---

## 🔐 Variables de entorno
### `backend/.env.example`
```env
DATABASE_URL="postgresql://user:password@localhost:5432/exprimegasto?schema=public"
PORT=5175
NODE_ENV=development
UPLOAD_DIR=./uploads
MAX_FILE_SIZE_MB=10
```

### `frontend/.env.example`
```env
VITE_API_URL=http://localhost:5175
VITE_APP_NAME=ExprimeGasto
```

---

## 🗃️ Modelo de Datos (Prisma)

```prisma
model Expense {
  id           String    @id @default(cuid())
  date         DateTime  // Fecha contable (booking date)
  valueDate    DateTime? // Fecha valor (solo contabilizados)
  description  String    // Descripción del movimiento
  amount       Decimal   @db.Decimal(12, 2) // Positivo=ingreso, Negativo=gasto
  currency     String    @default("EUR")
  method       String?   // Método de pago
  balance      Decimal?  @db.Decimal(14, 2) // Saldo tras movimiento
  source       String    // "pendiente" | "contabilizado"
  isAdjusted   Boolean   @default(false) // Si está anulado/compensado
  adjustedById String?   // ID del gasto que lo ajustó
  expenseType  String?  // "obligatorio" | "capricho" - Gastos recurrentes vs discrecionales
  notes        String?  // Notas adicionales del usuario
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt

  categoryId   String?
  category     Category? @relation(fields: [categoryId], references: [id])
}

model Category {
  id       String    @id @default(cuid())
  name     String    @unique
  icon     String?   // Ícono opcional
  color    String?   // Color para UI
  expenses Expense[]
}

model CategorizationRule {
  id        String   @id @default(cuid())
  match     String   @unique // Patrón regex para matching
  category  String   // Nombre de categoría asignada
  order     Int      @default(0) // Orden de aplicación (mayor prioridad primero)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

### Relaciones
- `Expense` → `Category` (many-to-one): Un gasto pertenece a una categoría
- `Category` → `Expense[]` (one-to-many): Una categoría tiene muchos gastos
- `CategorizationRule`: Reglas independientes para categorización automática

---

## 🧪 Scripts NPM

### Backend (`backend/package.json`)
```bash
npm run dev              # Inicia servidor en modo desarrollo (hot reload)
npm run build            # Compila TypeScript a JavaScript
npm run start            # Inicia servidor en modo producción
npm run lint             # Ejecuta ESLint
npm run test             # Ejecuta tests con Vitest
npm run seed             # Pobla base de datos con datos de ejemplo
npm run prisma:generate  # Genera cliente Prisma
npm run prisma:migrate   # Ejecuta migraciones de Prisma
npm run prisma:studio    # Abre Prisma Studio (interface visual para BD)
```

### Frontend (`frontend/package.json`)
```bash
npm run dev      # Inicia servidor de desarrollo (Vite)
npm run build    # Compila para producción
npm run preview  # Preview de build de producción
npm run lint     # Ejecuta ESLint
```

### Scripts de Proyecto (raíz)
- `start.ps1` / `start.sh` - Inicio automático completo
- `stop.ps1` / `stop.sh` - Detención de servicios

---

## ♿ Accesibilidad & i18n
- Contraste AA, foco visible, navegación por teclado.
- Textos preparados para i18n (es/en).

## 🗺️ Roadmap

### ✅ Implementado
- [x] Importación de Excel/CSV del banco
- [x] Categorización automática con reglas regex
- [x] Gestión de reglas desde UI
- [x] Dashboard con analíticas
- [x] CRUD completo de gastos
- [x] Análisis con IA (OpenAI)
- [x] Verificación de pagos compartidos (Spotify Check)
- [x] Visualizaciones con gráficos
- [x] Filtros avanzados

### 🔄 En desarrollo / Planeado
- [ ] Presupuestos por categoría y alertas
- [ ] Detección automática de suscripciones recurrentes
- [ ] Informe mensual exportable (PDF/Excel)
- [ ] Autenticación y multiusuario
- [ ] Exportación de datos (backup)
- [ ] App móvil (React Native)
- [ ] Integración con bancos (APIs)
- [ ] Predicciones de gastos con ML

## 🍋 Microcopy (porque calle Limón)
- “**Exprimiendo** tu Excel para servirte el **zumo** de insights.”
- “Si un gasto te da **acidez**, te lo marcamos con una rodajita roja.”
- “Cada **gajo** del gráfico son **10%** de tu presupuesto.”

## 📦 Despliegue

### Requisitos para Producción
1. **Base de datos PostgreSQL** accesible
2. **Variables de entorno** configuradas correctamente
3. **Node.js 18+** instalado
4. **Build de frontend** compilado

### Pasos
```bash
# 1. Build del frontend
cd frontend
npm run build

# 2. Build del backend
cd ../backend
npm run build

# 3. Configurar .env en producción
# (usar credenciales seguras, no las de desarrollo)

# 4. Ejecutar migraciones
npm run prisma:migrate deploy

# 5. Iniciar servidor
npm start
```

### Variables de Entorno en Producción
Asegúrate de cambiar:
- `DATABASE_URL` con credenciales de producción
- `NODE_ENV=production`
- `OPENAI_API_KEY` (si usas análisis con IA)
- Considera usar variables seguras (no hardcodeadas)

---

## 🐛 Troubleshooting

### Error: "database gastoslimon does not exist"
La app usa `exprimegasto`, pero si ves este error:
```bash
docker exec gastoslimon-db psql -U gastoslimon -d postgres -c "CREATE DATABASE gastoslimon;"
```

### Error: Puerto 5175 en uso
Cambia el puerto en `backend/.env`:
```env
PORT=3000
```

### Error: OpenAI API Key
Si ves errores 401/429 en análisis con IA:
- Verifica que `OPENAI_API_KEY` esté en `backend/.env`
- Comprueba que tenga créditos disponibles
- Revisa límites de rate en [platform.openai.com](https://platform.openai.com)

### Migraciones de Prisma fallan
Si las migraciones no se aplican:
```bash
cd backend
npx prisma db push  # Sincroniza esquema sin migraciones
```

---

## 📤 Subir el Proyecto a Git

### Configuración Inicial del Repositorio

1. **Inicializar Git** (si aún no lo está):
```bash
git init
```

2. **Añadir todos los archivos** (excepto los del `.gitignore`):
```bash
git add .
```

3. **Hacer el primer commit**:
```bash
git commit -m "Initial commit: ExprimeGasto - Control de gastos"
```

4. **Conectar con tu repositorio remoto**:
```bash
# Si creas un nuevo repo en GitHub/GitLab/etc.
git remote add origin https://github.com/tu-usuario/tu-repositorio.git

# O con SSH
git remote add origin git@github.com:tu-usuario/tu-repositorio.git
```

5. **Subir al repositorio**:
```bash
git branch -M main  # Renombrar rama a main (si es necesario)
git push -u origin main
```

### ⚠️ Importante antes de subir

- ✅ Verifica que `.gitignore` incluya `.env`, `node_modules/`, `uploads/`, `dist/`
- ✅ No subas archivos con información sensible (credenciales, datos personales)
- ✅ Revisa que no haya API keys o passwords hardcodeadas en el código
- ✅ Los archivos Excel de ejemplo pueden subirse si no contienen datos sensibles

### Archivos que NO deben subirse
- `backend/.env` y `frontend/.env` (variables de entorno)
- `backend/uploads/*` (archivos Excel subidos)
- `node_modules/` (se instalan con `npm install`)
- `dist/` (builds compilados)
- Archivos temporales y logs

---

## 🤝 Contribuir

Este es un proyecto personal, pero si quieres colaborar:
1. Fork el repositorio
2. Crea una rama para tu feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit tus cambios (`git commit -m 'Añade nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Abre un Pull Request

---

## 📝 Notas de Desarrollo

### Estructura de Componentes Frontend
- `Dashboard.tsx` - Panel principal con métricas y gráficos
- `ExpensesList.tsx` - Lista de gastos con filtros y paginación
- `FileUpload.tsx` - Componente drag & drop para Excel
- `EditExpenseModal.tsx` - Modal para editar/crear gastos
- `CategorizationRulesManager.tsx` - Gestión de reglas regex
- `AIAnalysis.tsx` - Interfaz para consultas con IA
- `SpotifyCheck.tsx` - Verificación de pagos compartidos

### Convenciones de Código
- TypeScript estricto en todo el proyecto
- ESLint configurado para mantener calidad
- Componentes funcionales con hooks
- API RESTful siguiendo convenciones REST
- Prisma como única fuente de verdad para la BD

---

## 📜 Licencia

MIT License - Siéntete libre de usar, modificar y distribuir este proyecto.

---

## 👤 Autor

Proyecto desarrollado para control personal de gastos con sabor a calle Limón 🍋

**Versión:** 1.0.0  
**Última actualización:** 2025
