// PÚBLICO (sin login): solo los números del widget de iPhone.
// Ventas de hoy (S/ y cantidad), VIP y JIJAZOS, personas que escribieron hoy,
// ventas del mes contra la meta y los últimos 7 días. Nada más: ni tareas, ni récords, ni nombres.
import { leerJSON, RUTA_RESUMEN } from "./_sesion.js";

const META_MES = Number(process.env.META_MES || 120400);
const num = (v) => (Number.isFinite(+v) ? Math.round(+v * 100) / 100 : 0);

function producto(p, clave) {
  const x = (p?.productos || []).find((q) => String(q.nombre || "").toUpperCase().includes(clave)) || {};
  return { ventas: num(x.ventas), ingresos: num(x.ingresos) };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "public, max-age=60, s-maxage=120");
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method !== "GET") return res.status(405).json({ error: "Usa GET" });
  const d = await leerJSON(RUTA_RESUMEN);
  if (!d || !d.periodos) return res.status(200).json({ dia: "", vacio: true });
  const hoy = d.periodos.hoy || {}, mes = d.periodos.mes || {}, sem = d.periodos["7dias"] || {};
  const conDinero = d.con_dinero !== false;
  const plata = (v) => (conDinero ? num(v) : 0);
  const prod = (p, k) => { const x = producto(p, k); return { ventas: x.ventas, ingresos: plata(x.ingresos) }; };
  return res.status(200).json({
    dia: String(d.hoy || hoy.hasta || ""),
    actualizado: d.recibido || d.generado || null,
    hoy: { ingresos: plata(hoy.ingresos), ventas: num(hoy.ventas), consultas: num(hoy.consultas), vip: prod(hoy, "VIP"), jijazo: prod(hoy, "JIJAZO") },
    mes: { ingresos: plata(mes.ingresos), meta: META_MES, vip: prod(mes, "VIP"), jijazo: prod(mes, "JIJAZO") },
    semana: (sem.dias || []).slice(-7).map((x) => ({ dia: String(x.dia || ""), ingresos: plata(x.ingresos) })),
  });
}
