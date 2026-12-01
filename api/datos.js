// Devuelve el último resumen, solo a quien inició sesión.
import { get } from "@vercel/blob";
import { usuarioDe } from "./_sesion.js";

export default async function handler(req, res) {
  const usuario = usuarioDe(req);
  if (!usuario) return res.status(401).json({ error: "Inicia sesión" });
  res.setHeader("Cache-Control", "no-store");
  let r = null;
  try { r = await get("equipo/resumen.json", { access: "private", useCache: false }); } catch (e) { r = null; }
  if (!r || r.statusCode !== 200) return res.status(200).json({ usuario, vacio: true });
  const datos = JSON.parse(await new Response(r.stream).text());
  return res.status(200).json({ usuario, ...datos });
}
