# PLINK

App web móvil (PWA) para registrar ingresos y gastos. Minimalismo premium.
React + Vite + Tailwind v4 · datos en `localStorage` · instalable en el móvil.

## Desarrollo local
```bash
npm install
npm run dev
```

## Build de producción
```bash
npm run build      # genera /dist (incluye service worker + manifest)
npm run preview    # sirve /dist en local para probar la PWA
```

## Subir a GitHub → Vercel
```bash
git init
git add .
git commit -m "PLINK"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/plink.git
git push -u origin main
```
En Vercel: **New Project → importa el repo**. Detecta Vite automáticamente
(Build: `npm run build`, Output: `dist`). No hay que tocar nada más.

## Instalar en el móvil
- **iOS (Safari):** Compartir → *Añadir a pantalla de inicio*.
- **Android (Chrome):** menú ⋮ → *Instalar app* / *Añadir a pantalla de inicio*.
> Requiere HTTPS, que Vercel ya da por defecto.

## Notas
- Los datos viven solo en el dispositivo (`localStorage`), no hay backend.
- El service worker se actualiza solo (`registerType: autoUpdate`); `vercel.json`
  evita que el navegador sirva una versión cacheada antigua del SW/manifest.
- Iconos en `/public` (192, 512, maskable y apple-touch-icon). Para regenerarlos
  desde otra imagen puedes usar `@vite-pwa/assets-generator`.
