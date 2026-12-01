// Iniciar sesión: POST { usuario, clave }
import { cuentas, claveCorrecta, crearCookie } from "./_sesion.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Usa POST" });
  const { usuario = "", clave = "" } = req.body || {};
  const u = String(usuario).trim().toLowerCase();
  const lista = await cuentas();
  if (!Object.keys(lista).length) return res.status(503).json({ error: "Todavía no hay cuenta: abre configurar-equipo.bat en la PC" });
  if (!claveCorrecta(lista[u], clave)) {
    await new Promise((r) => setTimeout(r, 700));   // frena a quien intente adivinar
    return res.status(401).json({ error: "Usuario o contraseña incorrectos" });
  }
  res.setHeader("Set-Cookie", crearCookie(u, lista[u].v));
  return res.status(200).json({ ok: true, usuario: u });
}
