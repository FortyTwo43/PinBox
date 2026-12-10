# Design System — PinBox

## Visual World: Corcho de Estudio y Post-it Real

PinBox se construye sobre un **tablero de corcho fino / estudio cálido** donde cada categoría se comporta como una **nota adhesiva real clavada con chincheta**. La metáfora física guía el color del papel, las sombras de curvatura (*paper curl*) y la inclinación orgánica, mientras la lectura de enlaces, cuentas bancarias e imágenes conserva precisión de herramienta diaria.

## Color & Material Tokens

- **Tablero de corcho (`--cork-base`)**: `#E6DAC6` con micro-grano procedural cálido y luz cenital sutil (`.corkboard-surface`).
- **Marco superior**: `#EFE7D8` con borde cálido `#CFC2AA`.
- **Papel marfil (`--paper-ivory`)**: `#FFFDF7` (hojas de manifiesto, barra de captura rápida y bloc rayado del Drawer).
- **Tinta principal (`--ink-primary`)**: `#1C1917` (contraste >10:1 sobre todos los tonos de papel teñido).
- **Tinta secundaria (`--ink-secondary`)**: `#44403C` / `#78716C`.
- **Papel teñido dinámico (`getPaperPalette(hex)`)**: cualquier color hexadecimal elegido por el usuario se mezcla sobre `#FFFDF5` para producir el cuerpo de papel (`22%`), la banda engomada superior (`34%`), el borde armónico (`42%`) y el color de la chincheta realista.
- **Paleta curada**: Amarillo Post-it `#eab308`, Cobalto `#3b82f6`, Terracota `#d95d39`, Salvia `#2f855a`, Lavanda `#7c3aed`, Rosa Papel `#db2777`, Menta `#0d9488`, Grafito `#475569`.

## Typography

- **Display / Titulares (`--font-display`)**: `Bricolage Grotesque` (weights 500–700, tracking `-0.025em`).
- **Títulos de Notas Pegadas (`--font-note`)**: `Shantell Sans` (weights 500–700) — sensación de rotulador de estudio con legibilidad limpia.
- **UI y lectura (`--font-sans`)**: `Source Sans 3` (weights 400–600).
- **Enlaces, códigos y contadores (`--font-mono`)**: `JetBrains Mono` con `font-variant-numeric: tabular-nums`.

## Signature Moves

- **Real Sticky Note (`.real-sticky-note`)**: Hoja de papel teñido con grano sutil (`.paper-grain`), banda engomada superior, **chincheta 3D realista** (`<Pushpin />`) con brillo especular y sombra proyectada, inclinación determinista (`-1.45°` a `+1.25°`) que se endereza suavemente al pasar el cursor, y sombras anguladas inferiores (`.real-sticky-note::before/::after`) que simulan el despegue del papel (*paper curl*).
- **Category Drawer (Bloc rayado)**: Hoja de bloc con cabecera tintada en el color de la categoría + chincheta y cuerpo con líneas de cuaderno muy sutiles (`.paper-pad-lines`), manteniendo el corcho visible detrás.
- **Interactive Landing Corkboard (`/`)**: El primer viewport es directamente el pizarrón real: hoja de manifiesto clavada + tira descartada del "Chat contigo mismo (Antes)" + 4 notas reales clicables donde el visitante puede fijar y copiar elementos en vivo antes de registrarse.
