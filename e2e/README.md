# Recorridos e2e

Playwright recorre la app compilada contra el backend de verdad, con una base de datos vacía de usar y tirar. No toca la base de desarrollo ni ningún servicio externo, y la encuesta escribe en una hoja falsa.

| Recorrido | Qué comprueba |
|---|---|
| `fan/registro` | Registro en cuatro pasos, recargar, salir y volver a entrar |
| `fan/compra` | Encontrar un concierto en Explora, comprar y ver la entrada con su QR en Mi Noche |
| `fan/pantallas` | Las pantallas de fan a 375 px: nada se sale de la pantalla |
| `promotora/show` | Crear el show con sala nueva, ficha y viabilidad, abrir la venta, y que un fan lo encuentre |
| `promotora/documentos` | Contrato y rider, de cero al PDF descargado |
| `promotora/gira` | Equipo, gira, grupo, un trayecto y un hotel repartido, hasta el CSV y el libro en PDF |
| `landing` | Encuesta de principio a fin y páginas legales |

Cada pantalla pasa por axe (`support/axe.ts`): una falta crítica o seria de WCAG 2.1 AA hace fallar la prueba. Los de fan van a 375 px de ancho.

## Lanzarlos

Con el backend clonado al lado (`../gresk-backend`; otra ruta, en `GRESK_BACKEND_DIR`):

```bash
docker compose -f e2e/docker-compose.yml up -d --build --wait
npm run e2e:build
npm run e2e
docker compose -f e2e/docker-compose.yml down
```

La primera vez hace falta un navegador: `npx playwright install chromium`, o el Chrome instalado con `PW_CHANNEL=chrome npm run e2e`.

`npm run e2e -- show --headed` lanza uno a la vista y `npx playwright show-report` abre el último informe. Tras tocar la app hay que repetir `e2e:build`.

## Piezas

- `docker-compose.yml`: PostgreSQL en memoria y la API en el puerto 18080, con los conciertos de ejemplo del perfil `dev`.
- `support/serve.mjs`: sirve la compilación autocontenida en el 3100, igual que el `Dockerfile`.
- `support/sheet.mjs`: la hoja de cálculo falsa, en el 3101.
- `support/setup.ts`: antes de nada, deja aprobada la promotora que usan las pruebas.
