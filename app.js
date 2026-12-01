// Panel del equipo de Las Jija$: muestra los números que sube el contador. Sin datos de clientes.
// Todo se ve de una vez: hoy, ayer, 7 días, este mes y mes pasado, y cada día del mes.
(() => {
  const $ = (s) => document.querySelector(s);
  const estado = { datos: null };
  const PERIODOS = [["hoy", "Hoy"], ["ayer", "Ayer"], ["7dias", "7 días"], ["mes", "Este mes"], ["mes_pasado", "Mes pasado"]];
  const DIAS_SEM = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const entero = (n) => Number(n || 0).toLocaleString("es-PE");
  const dinero = (n) => `${estado.datos?.moneda || "S/"} ${Number(n || 0).toLocaleString("es-PE", { maximumFractionDigits: 2 })}`;
  const dineroCorto = (n) => Math.round(Number(n || 0)).toLocaleString("es-PE");
  const pct = (n) => `${Number(n || 0).toLocaleString("es-PE", { maximumFractionDigits: 1 })}%`;
  const fechaCorta = (iso) => { const [, m, d] = String(iso).split("-"); return `${d}/${m}`; };
  const diaSemana = (iso) => DIAS_SEM[new Date(`${iso}T12:00:00`).getDay()];
  const hora12 = (d) => d.toLocaleTimeString("es-PE", { hour: "numeric", minute: "2-digit", hour12: true });

  // ---------------------------------------------------------------- sesión
  async function pedir(ruta, opciones = {}) {
    const r = await fetch(ruta, { credentials: "same-origin", headers: { "Content-Type": "application/json" }, ...opciones });
    if (r.status === 401 && ruta !== "/api/login") { mostrarLogin(); throw new Error("sin sesión"); }
    return r;
  }
  function mostrarLogin() { $("#vistaPanel").hidden = true; $("#vistaLogin").hidden = false; $("#usuario").focus(); }
  function mostrarPanel() { $("#vistaLogin").hidden = true; $("#vistaPanel").hidden = false; }

  $("#formLogin").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector("button");
    btn.disabled = true; $("#loginError").textContent = "";
    try {
      const r = await pedir("/api/login", { method: "POST", body: JSON.stringify({ usuario: $("#usuario").value, clave: $("#clave").value }) });
      if (!r.ok) { $("#loginError").textContent = (await r.json()).error || "No se pudo entrar"; return; }
      $("#clave").value = "";
      await cargar();
    } catch (err) {
      $("#loginError").textContent = "Sin conexión. Intenta otra vez.";
    } finally { btn.disabled = false; }
  });
  $("#btnSalir").addEventListener("click", async () => { await fetch("/api/salir", { method: "POST" }); estado.datos = null; mostrarLogin(); });

  // ---------------------------------------------------------------- datos
  async function cargar() {
    document.body.classList.add("cargando");
    try {
      const r = await pedir("/api/datos");
      const d = await r.json();
      estado.datos = d.vacio ? null : d;
      mostrarPanel();
      pintar();
    } catch (e) { /* ya mostró el login o no hay conexión */ }
    finally { document.body.classList.remove("cargando"); }
  }

  function pintar() {
    const d = estado.datos;
    $("#avisoVacio").hidden = !!d;
    if (!d) { ["#metas", "#periodos", "#grafico", "#tablaDias", "#jijazos", "#tareas"].forEach((s) => { $(s).innerHTML = ""; }); $("#actualizado").textContent = ""; return; }
    document.body.classList.toggle("sin-dinero", !d.con_dinero);
    const gen = new Date(d.generado);
    const min = Math.round((Date.now() - gen) / 60000);
    $("#actualizado").textContent = `Actualizado ${min < 1 ? "recién" : min < 60 ? `hace ${min} min` : `a las ${hora12(gen)}`}`;
    pintarMetas(d); pintarPeriodos(d); pintarGrafico(d); pintarTabla(d); pintarJijazos(d); pintarTareas(d);
  }

  function pintarMetas(d) {
    const m = d.meta || {};
    const caja = (titulo, actual, meta, fmt, supero) => {
      const p = meta > 0 ? Math.min(1, actual / meta) : actual > 0 ? 1 : 0;
      const falta = Math.max(0, meta - actual);
      return `<div class="meta ${supero ? "superada" : ""}">
        <div class="meta-fila"><span>${titulo}</span><b>${fmt(actual)}</b></div>
        <div class="barra"><i style="transform: scaleX(${p})"></i></div>
        <small>${supero ? "Meta superada" : meta > 0 ? `Meta ${fmt(meta)}, faltan ${fmt(falta)}` : "Sin meta todavía"}</small>
      </div>`;
    };
    $("#metas").innerHTML = caja("Ventas de hoy", m.ventas_hoy || 0, m.ventas || 0, entero, m.supero_ventas)
      + (d.con_dinero ? caja("Ingresos de hoy", m.ingresos_hoy || 0, m.ingresos || 0, dinero, m.supero_ingresos) : "");
  }

  // Hoy, ayer, 7 días, este mes y mes pasado: todo a la vista
  function pintarPeriodos(d) {
    const P = d.periodos || {};
    $("#periodos").innerHTML = PERIODOS.map(([clave, titulo]) => {
      const p = P[clave];
      if (!p) return "";
      const rango = p.desde === p.hasta ? fechaCorta(p.desde) : `${fechaCorta(p.desde)} al ${fechaCorta(p.hasta)}`;
      const fila = (et, v, extra = "") => `<div class="per-fila ${extra}"><span>${et}</span><b>${v}</b></div>`;
      return `<div class="per-col ${clave === "hoy" ? "es-hoy" : ""}">
        <h3>${titulo} <small>${rango}</small></h3>
        ${d.con_dinero ? fila("Ingresos", dinero(p.ingresos), "oro") : ""}
        ${fila("Ventas", entero(p.ventas))}
        ${fila("Consultas", entero(p.consultas))}
        ${fila("Conversión", pct(p.conversion))}
        ${(p.productos || []).filter((x) => x.ventas || x.consultas).map((x) =>
          fila(esc(x.nombre), d.con_dinero ? `${entero(x.ventas)} <small>ventas</small> ${dinero(x.ingresos)}` : `${entero(x.ventas)} <small>ventas</small>`, "chica")).join("")}
      </div>`;
    }).join("");
  }

  // Cada día del mes: barra de ventas y los ingresos encima
  function diasDelMes(d) {
    const mes = (d.periodos || {}).mes;
    if (!mes) return [];
    const porDia = Object.fromEntries((mes.dias || []).map((x) => [x.dia, x]));
    const out = [];
    for (let f = new Date(`${mes.desde}T12:00:00`), fin = new Date(`${mes.hasta}T12:00:00`); f <= fin; f.setDate(f.getDate() + 1)) {
      const iso = `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
      out.push(porDia[iso] || { dia: iso, consultas: 0, ventas: 0, ingresos: 0 });
    }
    return out;
  }

  function pintarGrafico(d) {
    const dias = diasDelMes(d);
    const max = Math.max(1, ...dias.map((x) => x.ventas || 0));
    $("#grafico").setAttribute("aria-label", `Ventas de cada día de este mes (${dias.length} días)`);
    $("#grafico").innerHTML = dias.map((x) => `<div class="col ${x.dia === d.hoy ? "hoy" : ""}" title="${fechaCorta(x.dia)}: ${entero(x.ventas)} ventas${d.con_dinero ? `, ${dinero(x.ingresos)}` : ""}">
        <em class="solo-dinero">${x.ingresos ? dineroCorto(x.ingresos) : ""}</em>
        <div class="pista"><i style="height:${Math.max(2, (100 * (x.ventas || 0)) / max)}%"></i></div>
        <strong>${entero(x.ventas)}</strong>
        <span>${fechaCorta(x.dia).slice(0, 2)}</span></div>`).join("")
      || `<p class="vacio">Sin datos este mes</p>`;
  }

  function pintarTabla(d) {
    const dias = diasDelMes(d).slice().reverse();   // lo más nuevo arriba
    if (!dias.length) { $("#tablaDias").innerHTML = `<p class="vacio">Sin datos este mes</p>`; return; }
    const tot = dias.reduce((s, x) => ({ c: s.c + (x.consultas || 0), v: s.v + (x.ventas || 0), i: s.i + (x.ingresos || 0) }), { c: 0, v: 0, i: 0 });
    const conv = (c, v) => (c ? pct((100 * v) / c) : "–");
    $("#tablaDias").innerHTML = `<div class="tabla-dias">
      <div class="td-fila cab"><span>Día</span><span>Consultas</span><span>Ventas</span><span>Conversión</span><span class="solo-dinero">Ingresos</span></div>
      ${dias.map((x) => `<div class="td-fila ${x.dia === d.hoy ? "hoy" : ""} ${!x.consultas && !x.ventas ? "quieto" : ""}">
        <span>${diaSemana(x.dia)} ${fechaCorta(x.dia)}</span><span>${entero(x.consultas)}</span><b>${entero(x.ventas)}</b>
        <span>${conv(x.consultas, x.ventas)}</span><span class="solo-dinero">${dinero(x.ingresos)}</span></div>`).join("")}
      <div class="td-fila total"><span>Total del mes</span><span>${entero(tot.c)}</span><b>${entero(tot.v)}</b><span>${conv(tot.c, tot.v)}</span><span class="solo-dinero">${dinero(tot.i)}</span></div>
    </div>`;
  }

  function pintarJijazos(d) {
    const t = d.jijazos_mes || [];
    if (!t.length) { $("#jijazos").innerHTML = `<p class="vacio">Todavía no hay JIJAZOS este mes</p>`; return; }
    $("#jijazos").innerHTML = `<div class="tabla">
      <div class="fila cab"><span>Tipo</span><span>Ganados</span><span>Perdidos</span><span>${d.con_dinero ? "Ingresos" : "Compraron"}</span></div>
      ${t.map((x) => `<div class="fila"><span>${esc(x.tipo)} <small class="cuantos">(${x.jijazos})</small></span>
        <b class="ok">${x.ganados}</b><b class="mal">${x.perdidos}</b><span>${d.con_dinero ? dinero(x.ingresos) : entero(x.compradores)}</span></div>`).join("")}
    </div>`;
  }

  function pintarTareas(d) {
    const t = d.tareas || {};
    const pend = (t.grupos || []).filter((g) => g.pendientes > 0);
    const total = pend.reduce((s, g) => s + g.pendientes, 0);
    $("#tareas").innerHTML = `<p class="resumen-tareas">${total ? `Quedan ${entero(total)} por atender` : "Todo al día"}${t.escribiste_hoy ? `. Hoy se escribió a ${entero(t.escribiste_hoy)} y ${entero(t.compraron_hoy)} compraron` : ""}</p>`
      + pend.map((g) => `<div class="tarea"><span>${esc(g.titulo)}</span><b>${entero(g.pendientes)}</b></div>`).join("");
  }

  // se actualiza solo cada 2 min mientras la página está abierta y a la vista
  setInterval(() => { if (!document.hidden && !$("#vistaPanel").hidden) cargar(); }, 120000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !$("#vistaPanel").hidden) cargar(); });
  cargar();
})();
