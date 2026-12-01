// Devuelve el último resumen, solo a quien inició sesión.
import { usuarioDe, leerJSON, RUTA_RESUMEN } from "./_sesion.js";

export default async function handler(req, res) {
  const usuario = await usuarioDe(req);
  if (!usuario) return res.status(401).json({ error: "Inicia sesión" });
  res.setHeader("Cache-Control", "no-store");
  const datos = await leerJSON(RUTA_RESUMEN);
  if (!datos) return res.status(200).json({ usuario, vacio: true });
  return res.status(200).json({ usuario, ...datos });
}
