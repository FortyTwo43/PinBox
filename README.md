# PinBox

**Tu pizarrón personal sincronizado para dejar de mandarte mensajes a ti mismo por WhatsApp.**

---

## El problema que resuelve

Casi todos tenemos un **"chat propio" en WhatsApp** donde nos enviamos de todo durante el día: un enlace que queremos leer después, una cuenta bancaria o CLABE, una dirección, un código temporal o una captura de pantalla tomada desde la computadora para abrirla en el celular.

Ese hábito funciona al principio, pero falla rápido por tres razones:

1. **Todo se entierra en una línea de tiempo infinita**: lo importante de hace dos semanas queda sepultado bajo decenas de notas descartables.
2. **No hay contexto visual ni categorías**: mezclas datos bancarios, links de trabajo, notas de clases y capturas en el mismo hilo, perdiendo tiempo haciendo scroll o buscando palabras que no recuerdas cómo escribiste.
3. **Las apps de notas tradicionales son demasiado pesadas para capturas de 3 segundos**: abrir una app compleja, crear un documento y elegir carpetas tiene demasiada fricción cuando solo quieres soltar un dato rápido.

## La solución: PinBox

PinBox combina la **velocidad de un chat** con la **memoria espacial de un pizarrón físico**:

- **Captura en un respiro**: suelta un enlace, dato o pega una imagen con `Ctrl+V` desde la barra superior y guárdalo en la categoría correcta con un solo `Enter`.
- **Categorías como notas pegadas**: cada categoría vive sobre un lienzo arquitectónico de puntos como una nota pegada con su propio color, contador y vista previa, para ubicar tu información de un vistazo.
- **Acceso inmediato a tus datos**: abre cualquier categoría en un panel lateral deslizable sin perder de vista tu pizarrón; fija tus notas frecuentes arriba, copia textos con un clic, abre enlaces directamente o amplía imágenes guardadas.
- **Sincronizado en tiempo real**: todo lo que guardas, fijas o eliminas en la computadora aparece al instante en tu celular (y viceversa).

---

## Funcionalidades implementadas

- **Autenticación y privacidad por cuenta (Supabase Auth + RLS)**:
  - Registro e inicio de sesión con correo y contraseña.
  - Creación automática de la categoría base **`General`** al registrarte para empezar a guardar datos de inmediato.
  - Políticas de **Row-Level Security (RLS)** en base de datos y Storage para que cada usuario acceda únicamente a su propia información.
- **El Pizarrón de notas pegadas**:
  - Barra superior de captura rápida con selector de categoría personalizado (con indicador de color) y soporte de teclado.
  - Creación de categorías personalizadas con paleta curada de papelería o selector de color hexadecimal libre.
  - Borrado de categorías con confirmación y limpieza en cascada de sus notas e imágenes.
- **Panel Lateral de Categoría (Drawer)**:
  - Barra de entrada directa para guardar notas o imágenes en la categoría abierta sin cambiar de vista.
  - Ordenamiento automático: notas fijadas primero (`is_pinned DESC`) y luego por fecha más reciente (`created_at DESC`).
  - Acciones rápidas por elemento: **Fijar/Desfijar**, **Copiar al portapapeles**, **Abrir enlace** (detección automática de URLs `http`/`https`), **Ver imagen** y **Eliminar**.
- **Pegado y guardado de imágenes con Supabase Storage**:
  - Soporte para pegar capturas o imágenes con **`Ctrl+V`** en la barra rápida, en el panel lateral o desde cualquier parte del pizarrón.
  - Subida desde archivo y arrastrar y soltar (*drag & drop*) en formatos `PNG`, `JPEG`, `WebP` y `GIF` (hasta `5 MB`).
  - Almacenamiento en bucket privado (`pinbox-images`) con URLs firmadas, visor ampliado (*Lightbox*) y borrado automático en Storage al eliminar una nota o categoría.
- **Sincronización en tiempo real (Supabase Realtime)**:
  - Suscripción a `postgres_changes` en `categories` e `items` con indicador de estado **"En vivo"** y limpieza de canal (`removeChannel`) al desmontar.

---

## Stack tecnológico

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Lucide Icons.
- **Backend y Base de Datos**: Supabase (PostgreSQL, Auth, Row-Level Security, Storage, Realtime).
- **Pruebas**: Vitest.

---

## Arquitectura de datos en Supabase

- **`public.categories`**: `id`, `user_id`, `name`, `color`, `created_at`.
- **`public.items`**: `id`, `user_id`, `category_id` (`ON DELETE CASCADE`), `content`, `image_path`, `is_pinned`, `created_at`.
- **`storage.buckets`**: bucket privado `pinbox-images` con políticas RLS por carpeta `<user_id>/...`.
- **Realtime**: tablas `public.categories` y `public.items` publicadas en `supabase_realtime`.

---

## Instalación y uso local

1. **Clonar e instalar dependencias**:
   ```bash
   npm install
   ```

2. **Configurar variables de entorno**:
   Copia `.env.example` a `.env.local` y coloca las credenciales de tu proyecto en Supabase:
   ```env
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_ANON_KEY=tu-publishable-o-anon-key
   ```

3. **Ejecutar en desarrollo**:
   ```bash
   npm run dev
   ```

4. **Ejecutar pruebas unitarias y build de producción**:
   ```bash
   npm test
   npm run build
   ```

---

## Estructura del proyecto

```text
src/
├── components/
│   ├── BrandMark.tsx           # Identidad visual de PinBox
│   ├── CategoryDrawer.tsx      # Panel lateral deslizable con entrada directa
│   ├── ImageLightbox.tsx       # Visor ampliado de imágenes guardadas
│   ├── ItemRow.tsx             # Tarjeta de nota (fijar, copiar, enlace, imagen, eliminar)
│   ├── NewCategoryModal.tsx    # Modal para crear categorías con color
│   ├── ProtectedRoute.tsx      # Protección de rutas autenticadas
│   ├── QuickCaptureBar.tsx     # Barra superior de captura rápida + Ctrl+V + selector custom
│   └── StickyCategoryCard.tsx  # Categoría presentada como nota pegada en el pizarrón
├── constants/
│   └── colors.ts               # Paleta curada de colores de categoría
├── context/
│   └── AuthContext.tsx         # Estado de sesión, login, registro (+ categoría General)
├── lib/
│   ├── storage.ts              # Subida, URLs firmadas y limpieza en Supabase Storage
│   └── supabase.ts             # Cliente tipado de Supabase
├── pages/
│   ├── AuthPage.tsx            # Vistas de Login y Registro
│   ├── BoardPage.tsx           # Pizarrón principal + Realtime + atajo global Ctrl+V
│   └── LandingPage.tsx         # Portada de presentación
├── types/
│   └── database.ts             # Tipos TypeScript generados desde Supabase
└── utils/
    ├── images.ts               # Validación y extracción de imágenes del portapapeles
    ├── items.ts                # Ordenamiento de ítems (fijados + cronológico)
    ├── links.ts                # Detección segura de URLs HTTP/HTTPS
    └── realtime.ts             # Reductores idempotentes para eventos Realtime
```
