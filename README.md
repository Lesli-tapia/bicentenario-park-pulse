# Bicentenario Park Pulse

/skill:migrate-external-project Source: code archive. Migrate the attached project into Lovable.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://bicentenario-park-pulse.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/3ff8b7f0-0fc8-478c-9e2a-b54982e05316).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm â€” [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Mapas y grabaciones originales

Los cuatro eventos usan los JPG horizontales y los PNG verticales de `Referencias de diseño/Mapa de ruta`, copiados sin modificar a `public/parque/maps`. Los 20 MP3 están en `public/parque/audio` y los SVG originales en `public/parque/icons`. Estos archivos se incluyen en la compilación y no necesitan el proxy de desarrollo de Lovable.

`src/parque/media-runtime.ts` centraliza las referencias manuales y conserva intacto el catálogo generado `media.ts`. `illustrated-routes.ts` define dimensiones, inicio, destino y curvas en las coordenadas originales de cada una de las ocho ilustraciones. `events.ts` asigna descripción, navegación y llegada a cada evento.

El motor `visit-engine.ts` mide la duración del MP3 antes de comenzar. Sin sonido usa esa duración; con sonido usa el reloj del reproductor compartido de `audio.ts`, incluida la pausa y la espera de tres segundos al terminar. No utiliza voces sintéticas.

Para comprobar los cambios: `npm run test`, `npx tsc --noEmit`, `npm run build` y `npm run dev`. Abre `http://localhost:8081/`.
