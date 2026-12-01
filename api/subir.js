// Tu PC sube aquí el resumen (solo números). Protegido con SUBIR_TOKEN.
// Se guarda en un almacén PRIVADO de Vercel Blob: nadie lo puede abrir con un enlace, solo esta página.
import { put } from "@vercel/blob";
import { iguales } from "./_sesion.js";

export const RUTA = "equipo/resumen.json";
// Campos que se aceptan arriba de todo: si llegara cualquier otra cosa, se descarta
const PERMITIDOS = ["generado", "hoy", "moneda", "con_dinero", "meta", "record", "periodos", "ultimos_14", "jijazos_mes", "tareas"];

export const config = { api: { bodyParser: { sizeLimit: "200kb" } } };

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Usa POST" });
  const token = process.env.SUBIR_TOKEN || "";
  if (token.length < 24 || !iguales(String(req.headers["x-token"] || ""), token)) {
    return res.status(401).json({ error: "Clave incorrecta" });
  }
  const d = req.body;
  if (!d || typeof d !== "object" || !d.periodos) return res.status(400).json({ error: "Resumen vacío" });
  const limpio = Object.fromEntries(PERMITIDOS.filter((k) => k in d).map((k) => [k, d[k]]));
  limpio.recibido = new Date().toISOString();
  await put(RUTA, JSON.stringify(limpio), {
    access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json",
  });
  return res.status(200).json({ ok: true });
}
