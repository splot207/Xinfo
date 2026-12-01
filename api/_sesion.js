// Sesión del panel del equipo: cookie firmada (usuario + vencimiento + firma).
// Los archivos que empiezan con "_" no se publican como dirección propia en Vercel.
import crypto from "node:crypto";

const DIAS = 30;

export function usuarios() {
  // EQUIPO_USUARIOS = "usuario:clave" (o varios: "usuario1:clave1,usuario2:clave2")
  const lista = {};
  String(process.env.EQUIPO_USUARIOS || "").split(",").forEach((par) => {
    const i = par.indexOf(":");
    if (i > 0) lista[par.slice(0, i).trim().toLowerCase()] = par.slice(i + 1).trim();
  });
  return lista;
}

function secreto() {
  const s = process.env.SESION_SECRETO;
  if (!s || s.length < 24) throw new Error("Falta SESION_SECRETO (mínimo 24 caracteres) en Vercel");
  return s;
}

function firmar(texto) {
  return crypto.createHmac("sha256", secreto()).update(texto).digest("base64url");
}

export function iguales(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export function crearCookie(usuario) {
  const vence = Date.now() + DIAS * 86400000;
  const valor = `${Buffer.from(usuario).toString("base64url")}.${vence}`;
  return `sesion=${valor}.${firmar(valor)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DIAS * 86400}`;
}

export const borrarCookie = "sesion=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";

export function usuarioDe(req) {
  const c = String(req.headers.cookie || "").split(/;\s*/).find((x) => x.startsWith("sesion="));
  if (!c) return null;
  const [u, vence, firma] = c.slice(7).split(".");
  if (!u || !vence || !firma) return null;
  if (!iguales(firma, firmar(`${u}.${vence}`)) || Number(vence) < Date.now()) return null;
  const usuario = Buffer.from(u, "base64url").toString();
  return usuario in usuarios() ? usuario : null;   // si lo quitas de la lista, pierde el acceso al instante
}
