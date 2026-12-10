# Diseño técnico y de interfaz: PinBox (MVP)

**Fecha:** 2026-12-10  
**Estado:** Pendiente de aprobación  
**Alcance:** Parte 1 (Supabase vía MCP) y Parte 2 (Frontend en React). **Parte 3 (Realtime) excluida hasta nuevo aviso.**

---

## 1. Intención y propósito

PinBox resuelve el caos de usar el chat propio de WhatsApp como cajón de sastre. En lugar de un hilo cronológico donde los datos importantes se pierden, PinBox ofrece un **pizarrón personal sincronizado** en el que cada categoría se presenta como una **nota pegada** sobre un lienzo arquitectónico limpio.

### Objetivos
- Configurar el backend completo en un nuevo proyecto de **Supabase** (organización `builderday`) usando el MCP de Supabase: tablas `categories` e `items`, índices, RLS seguro y Auth con correo/contraseña.
- Construir el frontend en **React + Vite + TypeScript + Tailwind CSS** conectado con `@supabase/supabase-js`.
- Ofrecer una interfaz cuidada bajo la dirección **Lienzo Arquitectónico de Puntos** (papelería japonesa limpia) con **Panel Lateral deslizable (Drawer)** para la vista de categoría.

### No-objetivos (fuera de alcance ahora)
- **Supabase Realtime (`postgres_changes`)**: explícitamente pospuesto hasta que el usuario lo solicite.
- Drag & drop libre de coordenadas (x, y) persistidas en base de datos (el esquema MVP no guarda coordenadas; las notas viven en una cuadrícula orgánica sobre el lienzo de puntos).
- Adjuntar imágenes/archivos en Storage o compartir categorías entre usuarios.

### Anti-objetivos
- Que el pizarrón parezca un dashboard SaaS genérico de tarjetas planas con bordes grises sin personalidad de "nota pegada".
- Que la metáfora de nota pegada se vuelva caricaturesca, infantil o difícil de leer.
- Fricción al capturar: tener que abrir menús complejos para guardar un enlace o nota rápida.

---

## 2. Enfoques considerados y decisión

1. **Enfoque elegido — SPA React + Vite + TypeScript + Tailwind CSS + Supabase directo**:
   - *Por qué*: Cumple exactamente con el plan MVP, arranca en segundos, tipado estricto con tipos generados desde Supabase, y Tailwind permite construir el sistema de papelería/dot-grid con precisión total.
   - *Ventaja*: Cero complejidad de SSR innecesaria para un pizarrón privado autenticado.
2. **Alternativa descartada — React JS + CSS puro**:
   - Menor seguridad de tipos frente al esquema de Supabase y más verbosidad al mantener estados y responsividad.
3. **Alternativa descartada — Modal centrado para Vista de Categoría**:
   - Oculta el pizarrón detrás y hace más lento saltar de una categoría a otra; el **Drawer lateral** conserva el contexto espacial del lienzo.

---

## 3. Arquitectura de Backend (Supabase vía MCP)

### 3.1 Proyecto y Autenticación
- Crear proyecto nuevo en Supabase (`PinBox`) dentro de la organización `builderday` (`otlstslwtfcjfjcunixh`).
- Configurar Auth con proveedor Email/Password (verificando que no bloquee pruebas por confirmación obligatoria de correo si es configurable vía API/panel; documentar si requiere un clic en Dashboard).
- Obtener `Project URL` y `publishable/anon key` para `.env.local` (y proveer `.env.example`).

### 3.2 Esquema PostgreSQL (con buenas prácticas de Supabase/Postgres)

```sql
-- Tabla categories
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  color text not null default '#3b82f6',
  created_at timestamptz not null default now()
);

-- Tabla items
create table public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  content text not null check (char_length(trim(content)) > 0),
  is_pinned boolean not null default false,
  created_at timestamptz not null default now()
);

-- Índices para consultas rápidas y RLS
create index idx_categories_user_id on public.categories(user_id);
create index idx_items_user_id on public.items(user_id);
create index idx_items_category_sort on public.items(category_id, is_pinned desc, created_at desc);
```

### 3.3 Seguridad (Row-Level Security)
- Activar RLS en `public.categories` y `public.items`.
- Políticas explícitas `TO authenticated` usando `(select auth.uid()) = user_id` (optimización `initPlan` recomendada por Supabase) para `SELECT`, `INSERT` (`WITH CHECK`), `UPDATE` (`USING` + `WITH CHECK`) y `DELETE`.
- **Seguridad adicional en `items`**: En `INSERT` y `UPDATE` de `items`, asegurar también que `category_id` pertenezca al mismo usuario para evitar referencias cruzadas.
- **Categoría inicial `"General"`**: Se crea automáticamente al registrarse un usuario nuevo (respaldado por lógica idempotente en el cliente tras `signUp` y/o verificación al primer ingreso si el usuario tiene 0 categorías, para garantizar que nunca quede sin `"General"`).
- Ejecutar `get_advisors` al terminar para validar cero advertencias de seguridad o rendimiento.

---

## 4. Diseño de Interfaz — "Lienzo Arquitectónico de Puntos"

### 4.1 Sistema visual
- **Fondo del pizarrón**: Blanco-hueso cálido (`#F7F7F5`) con malla de puntos sutil (`radial-gradient` `#D6D5CE`, paso `20px`).
- **Tinta principal**: Grafito profundo (`#18181B`), texto secundario (`#52525B`), bordes finos (`#E4E4E0`).
- **Tipografía**:
  - UI y títulos: `Plus Jakarta Sans` o `Instrument Sans` — corrección Impeccable: evitaremos clichés de IA y usaremos **`Bricolage Grotesque`** (para titulares expresivos con carácter de estudio) + **`Source Sans 3`** (lectura y UI muy nítida) + **`JetBrains Mono`** (para enlaces, números de cuenta, códigos y contadores).
- **Las Categorías como "Notas Pegadas"**:
  - Cada tarjeta de categoría es una **nota adhesiva arquitectónica**:
    - Papel blanco-marfil (`#FFFFFF`) o muy levemente tintado con el color de la categoría (tintado sutil ~5–8% sobre papel).
    - **Banda superior sólida** (`6px`–`8px`) o lengüeta de cinta/cabecera con el `color` hexadecimal de la categoría y un sutil pin/marca de sujeción en la parte superior central.
    - **Esquina inferior derecha doblada** (*dog-ear*) dibujada con precisión CSS para reforzar el tacto de papel pegado.
    - **Sombra de contacto corta** (`0 2px 4px rgba(24,24,27,0.06), 0 8px 20px -12px rgba(24,24,27,0.12)`) que se eleva suavemente al pasar el cursor (`hover:-translate-y-1`).
    - Muestra: nombre de la categoría, contador de notas en monospace (`0 notas`, `4 notas`), y una vista previa discreta (o indicador de notas fijadas si tiene).
  - Paleta sugerida al crear categoría (8 colores curados de papelería japonesa + opción de color hex personalizado): Azul cobalto (`#3b82f6`), Terracota (`#d95d39`), Salvia (`#2f855a`), Mostaza (`#d69e2e`), Ciruela (`#7c3aed`), Rosa arcilla (`#db2777`), Grafito (`#334155`), Turquesa (`#0d9488`).

### 4.2 Pantallas y Flujos

1. **Landing Page (`/`)**:
   - Portada limpia sobre el mismo lienzo de puntos.
   - Propuesta de valor directa: *"Deja de mandarte mensajes por WhatsApp. Organiza tus links, datos y notas en un pizarrón sincronizado."*
   - Demostración visual interactiva/estática de 3 notas pegadas reales de ejemplo (*General*, *Datos Bancarios*, *Links por leer*) para probar el concepto en el primer viewport.
   - Botones claros: **Crear cuenta gratis** (`/register`) e **Iniciar sesión** (`/login`). Si ya hay sesión activa, ofrece ir directo al pizarrón (`/board`).

2. **Login y Registro (`/login`, `/register`)**:
   - Ficha limpia centrada sobre el lienzo de puntos con el acento superior de PinBox.
   - Validación clara en español, estados de carga y mensajes de error legibles (sin códigos crudos de Supabase).
   - Al completar el registro, crea automáticamente la categoría `"General"` (`#3b82f6`) y redirige al pizarrón.

3. **El Pizarrón (`/board` — Ruta protegida)**:
   - **Header compacto**: Logo PinBox, correo del usuario y botón de cerrar sesión.
   - **Barra de captura rápida** (fija en la parte superior del área de trabajo):
     - Input principal: `"Suelta un link, dato o nota rápida..."` (soporta `Enter` para guardar al instante).
     - Selector desplegable de categoría (con indicador de color y `"General"` seleccionada por defecto).
     - Botón `"Guardar"` con feedback inmediato.
   - **Lienzo de categorías (Notas pegadas)**:
     - Cuadrícula responsiva (`1` col en móvil, `2` en tablet, `3–4` en escritorio) sobre el fondo dot-grid.
     - Cada categoría es una nota pegada clicable (más opción discreta para editar/eliminar categoría con confirmación, evitando borrar accidentalmente `"General"` o advirtiendo del borrado en cascada).
     - Tarjeta/botón **`+ Nueva categoría`** integrada con línea punteada tipo "espacio para pegar una nota" que abre un pequeño popover/modal para elegir nombre y color.

4. **Vista de Categoría — Panel Lateral deslizable (Drawer)**:
   - Se abre desde la derecha al hacer clic en una nota pegada, manteniendo el pizarrón visible (con ligero oscurecimiento detrás) y cerrable con `Esc`, clic fuera o botón cerrar.
   - **Cabecera del panel**: Barra de color de la categoría, nombre, contador de notas y acción de eliminar categoría (con confirmación).
   - **Barra de entrada directa**: Input `"Agregar directamente a [Nombre de categoría]..."` + botón `"Agregar"`.
   - **Lista de elementos**:
     - Ordenados por `is_pinned DESC, created_at DESC`.
     - Los ítems fijados aparecen arriba con badge/ícono de pin activo y borde izquierdo tintado.
     - Detección automática de URLs (`http://` / `https://`) para mostrar el botón **Abrir enlace** en nueva pestaña (`noopener noreferrer`) y renderizar el enlace de forma clara.
     - Botones rápidos por ítem: **Fijar/Desfijar**, **Copiar al portapapeles** (con feedback visual `"Copiado"`), **Abrir enlace** (si contiene URL) y **Eliminar**.
     - Estado vacío cuidado cuando la categoría aún no tiene notas.

---

## 5. Estructura del código Frontend

```text
src/
├── lib/
│   └── supabase.ts              # Cliente Supabase + tipos
├── types/
│   └── database.ts              # Tipos generados desde Supabase MCP
├── context/
│   └── AuthContext.tsx          # Manejo de sesión, signIn, signUp (+ "General"), signOut
├── utils/
│   └── links.ts                 # Detección y extracción segura de URLs
├── components/
│   ├── ProtectedRoute.tsx       # Redirección si no hay sesión
│   ├── QuickCaptureBar.tsx      # Barra superior de captura rápida
│   ├── StickyCategoryCard.tsx   # Nota pegada de categoría (banda color, dog-ear, sombra)
│   ├── NewCategoryModal.tsx     # Crear categoría (nombre + selector de color)
│   ├── CategoryDrawer.tsx       # Panel lateral deslizable con entrada directa y lista
│   └── ItemRow.tsx              # Fila de nota con fijar, copiar, abrir enlace y eliminar
├── pages/
│   ├── LandingPage.tsx
│   ├── AuthPage.tsx             # Login y Registro
│   └── BoardPage.tsx            # Vista principal del Pizarrón
├── App.tsx
└── index.css                    # Tokens de diseño, dot-grid y tipografía
```

---

## 6. Verificación planificada
- **Backend**: Verificar tablas, políticas RLS y `get_advisors` en Supabase MCP.
- **Frontend**: `npm run build` sin errores de TypeScript, pruebas unitarias con Vitest para utilidades críticas (detección de enlaces, ordenamiento `is_pinned` + `created_at`) y verificación visual/funcional del flujo completo en el navegador (Landing -> Registro -> `"General"` automática -> Captura rápida -> Nueva categoría -> Drawer -> Fijar/Copiar/Abrir enlace/Eliminar).
