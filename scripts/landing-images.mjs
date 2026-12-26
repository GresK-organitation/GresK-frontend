// Prepara las capturas de la landing: public/landing/<nombre>-<ancho>.webp, los tamaños que pide next/image.
//   npm run landing:images -- ~/capturas/contratos.png ~/capturas/riders.png
import path from "node:path"
import sharp from "sharp"

const WIDTHS = [640, 1080, 1920] // LANDING_WIDTHS en lib/utils/image-loader.ts
const out = new URL("../public/landing/", import.meta.url).pathname

for (const file of process.argv.slice(2)) {
  const name = path.parse(file).name
  for (const width of WIDTHS) {
    const { size } = await sharp(file).resize({ width, withoutEnlargement: true }).webp({ quality: 80, effort: 6 })
      .toFile(path.join(out, `${name}-${width}.webp`))
    console.log(`${name}-${width}.webp  ${Math.round(size / 1024)} KB`)
  }
}
