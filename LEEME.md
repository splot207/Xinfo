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

1. **Vercel:** importa este repositorio (Add New → Project → Xinfo → Deploy). No hay que cambiar nada.
2. **Almacén:** Storage → Create → **Blob** → **Private** → conéctalo al proyecto (con su clave de lectura y escritura).
3. **Nada más en Vercel:** no hace falta poner claves a mano.

## Conectar tu PC

1. En la carpeta de Jija$ Control abre **`configurar-equipo.bat`**: te pide la dirección del panel, el usuario
   y la contraseña del equipo (una sola vez). La contraseña se convierte en una huella cifrada (scrypt) y solo
   eso se sube; la clave para subir números la crea la PC sola.
2. Cierra y abre el contador. En la ventana negra verás: `Panel del equipo: https://...`
3. Para ver **exactamente** lo que se sube, abre **`ver-que-se-sube.bat`**.

## Seguridad

- La primera PC que se conecta queda registrada: ninguna otra puede subir números.
- La contraseña nunca se guarda ni viaja; si la cambias con `configurar-equipo.bat`, las sesiones abiertas se cierran.
- Página con política de seguridad estricta (solo su propio código), sin caché en los datos y sin indexar en Google.

## Quitarle el acceso a alguien

Cambia la contraseña con `configurar-equipo.bat`: todos los que tenían la sesión abierta quedan fuera al instante.

## Apagarlo

Borra `equipo.json` en la carpeta de Jija$ Control y reinicia el contador: deja de subir números.
