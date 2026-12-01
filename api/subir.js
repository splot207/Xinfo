// Tu PC sube aquí el resumen (solo números) y, si cambió, la huella cifrada de la contraseña del equipo.
// La primera PC que se conecta queda registrada (se guarda la huella de su clave); desde ahí solo ella puede subir.
// Todo va a un almacén PRIVADO de Vercel Blob: nadie lo abre con un enlace.
import { leerJSON, guardarJSON, huella, iguales, RUTA_ACCESO, RUTA_LLAVE, RUTA_RESUMEN } from "./_sesion.js";

// Campos que se aceptan arriba de todo: si llegara cualquier otra cosa, se descarta
const PERMITIDOS = ["generado", "hoy", "moneda", "con_dinero", "meta", "record", "periodos", "ultimos_14", "jijazos_mes", "tareas"];

export const config = { api: { bodyParser: { sizeLimit: "200kb" } } };

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Usa POST" });
  const token = String(req.headers["x-token"] || "");
  if (token.length < 32) return res.status(401).json({ error: "Clave incorrecta" });

  // ¿quién sube? (por si pusiste SUBIR_TOKEN en Vercel, también vale)
  const fija = process.env.SUBIR_TOKEN || "";
  let ok = fija ? iguales(token, fija) : false;
  if (!ok) {
    const llave = await leerJSON(RUTA_LLAVE);
    if (!llave) { await guardarJSON(RUTA_LLAVE, { huella: huella(token), desde: new Date().toISOString() }); ok = true; }   // primera vez
    else ok = iguales(huella(token), llave.huella);
  }
  if (!ok) { await new Promise((r) => setTimeout(r, 700)); return res.status(401).json({ error: "Clave incorrecta" }); }

  const d = req.body || {};
  // cuenta del equipo: solo usuario + sal + huella cifrada (nunca la contraseña)
  if (d.acceso && typeof d.acceso === "object") {
    const a = d.acceso;
    const limpia = /^[a-z0-9._-]{3,40}$/.test(a.usuario || "") && /^[0-9a-f]{32}$/.test(a.sal || "") && /^[0-9a-f]{64}$/.test(a.hash || "");
    if (!limpia) return res.status(400).json({ error: "Cuenta mal formada" });
    const actual = await leerJSON(RUTA_ACCESO);
    const c = actual?.cuentas?.[0];
    if (!c || c.usuario !== a.usuario || c.hash !== a.hash || c.sal !== a.sal) {
      await guardarJSON(RUTA_ACCESO, { cuentas: [{ usuario: a.usuario, sal: a.sal, hash: a.hash, v: huella(a.sal + a.hash).slice(0, 12) }] });
    }
  }
  if (d.periodos) {
    const limpio = Object.fromEntries(PERMITIDOS.filter((k) => k in d).map((k) => [k, d[k]]));
    limpio.recibido = new Date().toISOString();
    await guardarJSON(RUTA_RESUMEN, limpio);
  }
  return res.status(200).json({ ok: true });
}
