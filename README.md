# GresK Frontend

[![CI](https://github.com/GresK-organitation/GresK-frontend/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/GresK-organitation/GresK-frontend/actions/workflows/ci.yml)

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Puesta en marcha

Node 24 (`.nvmrc`) y npm. Los tests usan el soporte de TypeScript de Node, que no existe en la 20.

```bash
npm ci
cp .env.example .env.local   # y rellena los valores
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000). Necesita el backend en marcha (`NEXT_PUBLIC_API_URL`).

Verificación antes de subir cambios:

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

Los errores de ESLint anteriores a la CI están congelados en `eslint-suppressions.json`: uno nuevo rompe `npm run lint`.
Al corregir uno, actualiza el fichero con `npx eslint --prune-suppressions`.

## Docker

Las variables `NEXT_PUBLIC_*` quedan fijadas al compilar, así que se pasan con `--build-arg`:

```bash
docker build -t gresk-frontend --build-arg NEXT_PUBLIC_API_URL=http://localhost:8080 .
docker run -p 3000:3000 gresk-frontend
```

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
