# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + Vite + TypeScript + Tailwind CSS + `@supabase/supabase-js` (Supabase Auth + PostgreSQL + RLS).

## Users

Personas que hoy usan un "chat consigo mismas" en WhatsApp para guardar enlaces, datos bancarios, códigos, recordatorios o notas sueltas entre celular y computadora, y pierden tiempo buscando información enterrada en un historial cronológico.

## Product Purpose

PinBox es un pizarrón personal sincronizado que reemplaza el chat propio de WhatsApp. Permite capturar cualquier dato o enlace en segundos y organizarlo visualmente en categorías que aparecen como notas pegadas sobre un lienzo, con acceso inmediato para fijar, copiar o abrir enlaces.

## Positioning

A diferencia de un chat lineal donde todo se hunde o de una app de notas pesada con carpetas anidadas y editores complejos, PinBox ofrece captura instantánea desde una sola barra y organización espacial en un pizarrón de notas pegadas, donde cada categoría es una ficha visual clara con vista lateral inmediata.

## Operating Context

Uso cotidiano rápido en navegador (escritorio y móvil): soltar un enlace o dato recién copiado, abrir una categoría para copiar una cuenta bancaria o dirección, fijar lo más usado arriba y borrar lo descartado.

## Capabilities and Constraints

- **Autenticación**: Registro e inicio de sesión con correo y contraseña mediante Supabase Auth (confirmación de correo desactivada para agilidad en pruebas/demo).
- **Onboarding automático**: Al registrarse un usuario nuevo, se crea automáticamente la categoría base `"General"`.
- **Modelo de datos**:
  - `categories` (`id`, `user_id`, `name`, `color`, `created_at`)
  - `items` (`id`, `user_id`, `category_id` con `ON DELETE CASCADE`, `content`, `is_pinned`, `created_at`)
- **Seguridad**: Row-Level Security (RLS) estricto por usuario (`(select auth.uid()) = user_id`) en ambas tablas.
- **Superficies MVP**:
  1. Landing Page (explica el propósito y dirige a Login / Registro).
  2. Login y Registro.
  3. El Pizarrón (barra de captura rápida + lienzo de notas pegadas de categorías + creación de nuevas categorías).
  4. Vista de Categoría en Panel Lateral deslizable (barra de entrada directa a la categoría + lista ordenada por `is_pinned DESC, created_at DESC` con acciones de fijar/desfijar, copiar, abrir enlace si es URL y eliminar).
- **Fuera de alcance en esta fase**: Parte 3 (Supabase Realtime / suscripciones `postgres_changes`) queda expresamente pospuesta hasta que el usuario lo solicite.

## Brand Commitments

- Nombre del producto: **PinBox**.
- Idioma de la interfaz: Español.
- Metáfora visual vinculante: Cada categoría aparece en el pizarrón/lienzo como una **nota pegada** bajo la dirección **Lienzo Arquitectónico de Puntos** (pizarrón blanco-hueso con malla de puntos sutil, estilo papelería japonesa limpia, banda superior de color sólido, esquina doblada sutil y tipografía monospace para datos/enlaces copiables).
- Vista de detalle de categoría: **Panel lateral deslizable (Drawer)** que mantiene el pizarrón visible detrás.

## Product Principles

1. **Captura en un respiro**: Soltar un link o dato debe sentirse tan rápido como enviarse un mensaje, nunca como llenar un formulario largo.
2. **Memoria espacial, no cronológica**: Cada categoría tiene su color y lugar como nota pegada en el pizarrón para encontrarla de un vistazo.
3. **Datos listos para usar**: Enlaces clicables al instante, copiado al portapapeles con un clic y confirmación visual clara, y fijado (`is_pinned`) siempre arriba.
4. **Claridad japonesa**: Superficies limpias, sombras cortas de contacto y jerarquía tipográfica nítida; cero ruido decorativo o saturación.
