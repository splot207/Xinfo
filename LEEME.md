# Panel del equipo · Las Jija$

Página con usuario y contraseña para el equipo. **Solo números**: ventas, consultas, conversión,
ingresos (si lo permites), meta del día, últimos 14 días, JIJAZOS del mes por tipo y cuántas tareas quedan.
**Nunca** nombres, @usuarios, DNI, teléfonos, Yape, correos, chats, links de grupos ni fotos.

## Cómo funciona

- Jija$ Control sigue en tu PC con todos los datos. No se sube la base de datos.
- Cada 10 minutos tu PC arma un resumen solo con números (`equipo.py`) y lo manda a esta página.
- La página lo guarda en un almacén **privado** de Vercel Blob: no se abre con un enlace, solo desde la página y con sesión iniciada.
- Si tu PC está apagada, la página muestra los últimos números con la hora en que se actualizó.

## Publicarla (una sola vez)

1. **Plan de Vercel:** el plan Hobby (gratis) es solo para uso personal no comercial. Para un negocio, Vercel pide el plan Pro.
2. **Crear el proyecto en Vercel desde GitHub:** Vercel → **Add New → Project** → importa el repositorio **Xinfo** → **Deploy**
   (no hay que cambiar nada: sin framework, sin comando de build). Cada cambio que se suba a GitHub se publica solo.
   También se puede publicar desde la PC con `publicar-equipo.bat`.
3. **Crear el almacén:** en Vercel → tu proyecto → **Storage** → **Create** → **Blob** → elige **Private** → conéctalo a este proyecto.
4. **Claves** (Settings → Environment Variables):
   - `EQUIPO_USUARIOS` = `usuario:contraseña` (para varias cuentas, separadas por comas: `usuario1:clave1,usuario2:clave2`).
   - `SESION_SECRETO` = una clave larga al azar (`configurar-equipo.bat` te sugiere una).
   - `SUBIR_TOKEN` = la clave que crea `configurar-equipo.bat`.
5. **Volver a publicar** para que tome las claves: Deployments → ⋯ → **Redeploy**.

## Conectar tu PC

1. En la carpeta de Jija$ Control, abre **`configurar-equipo.bat`** y pega la dirección de la página (`https://...vercel.app`).
   Te pregunta si el equipo puede ver los ingresos en soles y te da la clave `SUBIR_TOKEN` para Vercel.
2. Cierra y abre el contador. En la ventana negra verás: `Panel del equipo: https://...`
3. Para ver **exactamente** lo que se sube, abre **`ver-que-se-sube.bat`**.

## Quitarle el acceso a alguien

Borra su `usuario:clave` de `EQUIPO_USUARIOS` en Vercel y vuelve a publicar. Pierde el acceso al instante, aunque tuviera la sesión abierta.

## Apagarlo

Borra `equipo.json` en la carpeta de Jija$ Control y reinicia el contador: deja de subir números.
