# Design System — PinBox

## Visual World: Lienzo Arquitectónico de Puntos

PinBox adopta una dirección inspirada en la **papelería japonesa limpia** (Muji / Midori) sobre un pizarrón arquitectónico de puntos. La interfaz prioriza la memoria espacial y la velocidad de escaneo sobre la decoración.

## Color Tokens

- **Canvas (`--canvas-bg`)**: `#F7F7F5` con malla de puntos `#D5D3CA` (`22px × 22px`).
- **Paper (`--paper-bg`)**: `#FFFFFF`
- **Primary Ink (`--ink-primary`)**: `#18181B`
- **Secondary Ink (`--ink-secondary`)**: `#52525B`
- **Muted Ink (`--ink-muted`)**: `#71717A`
- **Hairline Border (`--border-hairline`)**: `#E4E4DE`
- **Primary Accent (`--accent-cobalt`)**: `#2563EB`
- **Curated Category Swatches**:
  - Cobalto `#3b82f6` (por defecto para `"General"`)
  - Terracota `#d95d39`
  - Salvia `#2f855a`
  - Mostaza `#d69e2e`
  - Ciruela `#7c3aed`
  - Arcilla `#db2777`
  - Turquesa `#0d9488`
  - Grafito `#334155`

## Typography

- **Display / Headings (`--font-display`)**: `Bricolage Grotesque` (weights 500–700, tracking `-0.025em`).
- **Body / UI (`--font-sans`)**: `Source Sans 3` (weights 400–600).
- **Data / Links / Counters (`--font-mono`)**: `JetBrains Mono` con `font-variant-numeric: tabular-nums`.

## Signature Components

- **Sticky Category Note (`.sticky-note`)**: Tarjeta de papel blanco con banda superior sólida del color de la categoría, marca sutil de sujeción centrada, esquina inferior derecha doblada (`.sticky-note-dogear`) y sombra corta de contacto que se eleva `-3px` en hover.
- **Category Drawer**: Panel lateral deslizable desde la derecha (`max-w-lg`) con banda superior en el color de la categoría, barra de entrada directa y lista ordenada (`is_pinned DESC, created_at DESC`), manteniendo visible el pizarrón detrás.
- **Quick Capture Bar**: Barra superior fija con campo de entrada rápida, selector de categoría con punto de color (por defecto `"General"`) y botón `"Guardar"`.
