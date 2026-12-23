# Portafolio (Next.js)

Portafolio personal construido con Next.js (App Router), con proyectos, perfil, contacto y componentes animados de React Bits.

## Stack

- Next.js 16 (App Router)
- React 19 + TypeScript
- Tailwind CSS v4
- React Bits y Motion para animaciones e interacciones

## Requisitos

- Node.js 20.9 o superior

## Scripts

Instalar dependencias:

```bash
npm install
```

Desarrollo (Turbopack):

```bash
npm run dev
```

Build de producción:

```bash
npm run build
```

Servidor de producción local:

```bash
npm run start
```

## Estructura principal

- `app/` rutas y layout (App Router)
- `components/Portfolio.tsx` página principal; `components/react-bits/` componentes de React Bits
- `public/` assets estáticos (imágenes, logos y documentos)

## Descarga de CV

El CV se sirve como archivo estático desde `public/`.

- URL: `/CV_DanielBascur.pdf`
- Archivo: `public/CV_DanielBascur.pdf`

## React Bits

El registro de React Bits está configurado en `components.json`. React Bits distribuye
cada componente como código fuente, no como una dependencia general. La variante
utilizada en este proyecto es TypeScript + Tailwind (`TS-TW`).

- Componentes usados: Shiny Text, Blur Text, Carousel, Dock y Spotlight Card.
- Para añadir otro componente: `npx shadcn@latest add @react-bits/NOMBRE-TS-TW`.
- Catálogo e instrucciones: https://reactbits.dev/get-started/installation

La portada también utiliza Stars Background de Aceternity UI, adaptado para dibujar
las estrellas sin una animación continua.

En producción se configuran headers para forzar descarga del PDF (Content-Disposition: attachment).

## Deploy

Funciona bien en Vercel u otras plataformas compatibles con Next.js.

- Usa Node.js 20.9 o superior
- Verifica que `public/CV_DanielBascur.pdf` exista para evitar 404 en la descarga
