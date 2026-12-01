// Iniciar sesión: POST { usuario, clave }
import { usuarios, iguales, crearCookie } from "./_sesion.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Usa POST" });
  const { usuario = "", clave = "" } = req.body || {};
  const u = String(usuario).trim().toLowerCase();
  const lista = usuarios();
  const ok = u in lista && iguales(String(clave), lista[u]);
  if (!ok) {
    await new Promise((r) => setTimeout(r, 700));   // frena a quien intente adivinar
    return res.status(401).json({ error: "Usuario o contraseña incorrectos" });
  }
  res.setHeader("Set-Cookie", crearCookie(u));
  return res.status(200).json({ ok: true, usuario: u });
}
