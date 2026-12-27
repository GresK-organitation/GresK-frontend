# Cambios

Lo que se nota al usar o desplegar la web. Formato de [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). El detalle técnico, con sus commits, está en el
[plan de refactorización](https://github.com/GresK-organitation/GresK-backend/blob/dev/docs/engineering/refactor-plan.md).

## Sin publicar

Las decisiones de producto que quedaban abiertas. Necesita la misma versión del backend.

### Añadido

- **La landing en catalán,** en `/ca`, con un selector de idioma.
- **Encuesta para el público en la landing,** además de la de promotoras.
- **Publicar solo la landing,** sin backend, con `NEXT_PUBLIC_LANDING_ONLY=true`.
- **Elegir la etiqueta de Gmail** que marca qué correos se leen, en los ajustes del correo.
- **Editar la ficha de un artista,** con el mismo formulario que el alta.
- **Aviso en el inicio del panel** cuando un artista llega a 25, 50, 100 o 250 votos en una ciudad.
- **Aviso si una fecha nueva choca** con la exclusividad de otra reserva del artista. Deja guardarla.
- **Venta anticipada en la ficha de un concierto:** qué nivel hace falta y cuántas plazas quedan.

### Cambiado

- **La landing presenta GresK entero:** la cultura de salas, la app de fans pantalla a pantalla y el panel de promotora, con el mismo recorrido.
- **La entrada** tiene el diseño del resto de la app, y su QR se ve entero sin deslizar.
- **La app de fan ya no tiene barra superior.** Diario, Listas y Creadores están en Perfil; cerrar sesión, en sus ajustes.
- **Barra inferior** rediseñada y presente en todas las pantallas de fan.
- **Cotización:** el proveedor lo elige la promotora. El más barato se sugiere, línea a línea o todos a la vez.
- **Cancelar una producción** avisa de que también cancela su concierto y sus entradas.
- **Valorar un concierto** pide haber entrado, y se explica a quien no puede.
- **El ADN de una cuenta privada** dice que está oculto.
- **Viabilidad** ya no aparece como opcional: hace falta para abrir la venta.

### Corregido

- **ADN musical:** los nombres del gráfico se cortaban por los lados. En el perfil de otra persona, la última pestaña y el nombre también se ven enteros en el móvil.

## [0.1.0-mvp] - 2026-12-25

Primera versión con la que enseñar GresK. Va con la versión del mismo nombre del [backend](https://github.com/GresK-organitation/GresK-backend/blob/dev/CHANGELOG.md).

### Añadido

- **Sesión que se renueva sola** y se comparte entre pestañas. Nada de ella se guarda en `localStorage`.
- **Giras:** quién viaja, trayectos, hoteles con su reparto de habitaciones, contactos y libro de gira en PDF. También el equipo de la promotora, con sus documentos.
- **Se puede instalar** como aplicación. Sin conexión solo enseña un aviso.
- **Páginas legales** y analítica opcional sin cookies.
- **Páginas de error, carga y «no encontrado»** en toda la web.
- **Tests:** unitarios, de componentes y seis recorridos con navegador contra el backend de verdad.
- **Errores en Sentry,** apagado mientras no haya `NEXT_PUBLIC_SENTRY_DSN`, sin datos personales.
- **Despliegue en Vercel** desde `main`, con etiqueta de versión.
- **Cabeceras de seguridad** y una política de contenido con la lista cerrada de servicios que puede usar la web.

### Cambiado

- Etiquetas, contraste, foco de teclado y pantallas a 375 px revisados para cumplir WCAG 2.1 AA.
- La landing y Descubre cargan más rápido.
- La encuesta pide aceptar la política de privacidad y limita los envíos por IP.
- Los errores explican qué ha pasado, y la venta se cierra cuando empieza el concierto.
- Todo el código que habla con el backend está en `lib/api`.

### Corregido

- «1.500,50 €» se leía mal en el caché del artista.
- `/descubre` sin sesión enseñaba un error en vez de invitar a entrar.
- Con el backend caído, la web fingía haber iniciado sesión.
- En producción, una encuesta sin destino configurado se perdía sin avisar.
- La foto del artista no se veía en su ficha de Descubre, en el buscador ni en las recomendaciones.
- **Privacidad:** los ajustes enseñaban siempre «pública» y no salía la pestaña de solicitudes.
- **Perfil:** guardar los géneros fallaba, y guardar el nombre borraba la ciudad y la descripción.
- **Salas recomendadas:** daban error a los fans.
- **Última hora:** compartir no hacía nada, y se prometía un precio mejor que el de otras plataformas sin poder saberlo.
- Seguir, aceptar solicitudes, crear un presupuesto o mover una factura avisan si fallan; antes no pasaba nada.
- **Artistas:** fuera el botón «Editar», que llevaba a una página que no existe.

### Limitaciones conocidas

- La logística de gira no tiene pantallas.
- El pago es simulado, y la entrada lo dice.
- El diario, las listas, los creadores y el registro siguen con el diseño anterior.
- Los textos legales tienen datos por completar.

[0.1.0-mvp]: https://github.com/GresK-organitation/GresK-frontend/releases/tag/v0.1.0-mvp
