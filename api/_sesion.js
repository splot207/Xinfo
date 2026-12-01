// Sesión y acceso del panel del equipo.
// · La contraseña NUNCA viaja ni se guarda tal cual: tu PC sube solo una huella cifrada (scrypt + sal).
// · La clave para subir números la crea tu PC sola; la primera vez queda registrada (su huella) y desde ahí
//   solo esa PC puede subir.
// · La sesión es una cookie firmada; si cambias la contraseña, las sesiones viejas dejan de servir.
// Los archivos que empiezan con "_" no se publican como dirección propia en Vercel.
import crypto from "node:crypto";
import { get, put } from "@vercel/blob";

const DIAS = 30;
export const RUTA_ACCESO = "equipo/acceso.json";
export const RUTA_LLAVE = "equipo/llave.json";
export const RUTA_RESUMEN = "equipo/resumen.json";

export async function leerJSON(ruta) {
  try {
    const r = await get(ruta, { access: "private", useCache: false });
    if (!r || r.statusCode !== 200) return null;
    return JSON.parse(await new Response(r.stream).text());
  } catch (e) { return null; }
}
export async function guardarJSON(ruta, datos) {
  await put(ruta, JSON.stringify(datos), { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json" });
}

function secreto() {
  // Si no pusiste SESION_SECRETO, se deriva de la clave del almacén privado (que Vercel ya guarda cifrada)
  const base = process.env.SESION_SECRETO || process.env.BLOB_READ_WRITE_TOKEN;
  if (!base) throw new Error("Falta conectar el almacén Blob al proyecto");
  return crypto.createHmac("sha256", base).update("jijas-equipo-sesion").digest();
}
const firmar = (texto) => crypto.createHmac("sha256", secreto()).update(texto).digest("base64url");
export const huella = (t) => crypto.createHash("sha256").update(String(t)).digest("hex");

export function iguales(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// ---------- usuarios ----------
export async function cuentas() {
  const lista = {};
  // opcional: EQUIPO_USUARIOS="usuario:clave" en Vercel
  String(process.env.EQUIPO_USUARIOS || "").split(",").forEach((par) => {
    const i = par.indexOf(":");
    if (i > 0) lista[par.slice(0, i).trim().toLowerCase()] = { clave: par.slice(i + 1).trim() };
  });
  // lo normal: la cuenta que configuraste en tu PC (solo su huella cifrada)
  const a = await leerJSON(RUTA_ACCESO);
  (a?.cuentas || []).forEach((c) => { if (c.usuario && c.sal && c.hash) lista[String(c.usuario).toLowerCase()] = { sal: c.sal, hash: c.hash, v: c.v || "" }; });
  return lista;
}

export function claveCorrecta(cuenta, clave) {
  if (!cuenta) return false;
  if (cuenta.clave !== undefined) return iguales(String(clave), cuenta.clave);
  const h = crypto.scryptSync(String(clave), Buffer.from(cuenta.sal, "hex"), 32, { N: 16384, r: 8, p: 1 }).toString("hex");
  return iguales(h, cuenta.hash);
}

// ---------- cookie ----------
export function crearCookie(usuario, version = "") {
  const vence = Date.now() + DIAS * 86400000;
  const valor = `${Buffer.from(usuario).toString("base64url")}.${vence}.${version || "0"}`;
  return `sesion=${valor}.${firmar(valor)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DIAS * 86400}`;
}
export const borrarCookie = "sesion=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";

export async function usuarioDe(req) {
  const c = String(req.headers.cookie || "").split(/;\s*/).find((x) => x.startsWith("sesion="));
  if (!c) return null;
  const [u, vence, version, firma] = c.slice(7).split(".");
  if (!u || !vence || !version || !firma) return null;
  if (!iguales(firma, firmar(`${u}.${vence}.${version}`)) || Number(vence) < Date.now()) return null;
  const usuario = Buffer.from(u, "base64url").toString();
  const cuenta = (await cuentas())[usuario];
  if (!cuenta) return null;                                         // cuenta borrada: fuera
  if ((cuenta.v || "0") !== version) return null;                   // cambiaste la contraseña: fuera
  return usuario;
}
