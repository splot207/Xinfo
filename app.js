// Panel del equipo de Las Jija$: muestra los números que sube el contador. Sin datos de clientes.
(() => {
  const $ = (s) => document.querySelector(s);
  const estado = { datos: null, periodo: "hoy", ver: "ventas" };
  const NOMBRE_P = { hoy: "hoy", ayer: "ayer", "7dias": "en 7 días", mes: "este mes", mes_pasado: "el mes pasado" };

  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const entero = (n) => Number(n || 0).toLocaleString("es-PE");
  const dinero = (n) => `${estado.datos?.moneda || "S/"} ${Number(n || 0).toLocaleString("es-PE", { maximumFractionDigits: 2 })}`;
  const pct = (n) => `${Number(n || 0).toLocaleString("es-PE", { maximumFractionDigits: 1 })}%`;
  const fechaCorta = (iso) => { const [, m, d] = String(iso).split("-"); return `${d}/${m}`; };
  const hora12 = (d) => d.toLocaleTimeString("es-PE", { hour: "numeric", minute: "2-digit", hour12: true }).replace(/\s/g, " ");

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
    if (!d) { ["#tres", "#metas", "#kpis", "#productos", "#grafico", "#jijazos", "#tareas"].forEach((s) => { $(s).innerHTML = ""; }); $("#actualizado").textContent = ""; return; }
    document.body.classList.toggle("sin-dinero", !d.con_dinero);
    const gen = new Date(d.generado);
    const min = Math.round((Date.now() - gen) / 60000);
    $("#actualizado").textContent = `Actualizado ${min < 1 ? "recién" : min < 60 ? `hace ${min} min` : `a las ${hora12(gen)}`}`;
    pintarTres(d); pintarMetas(d); pintarPeriodo(d); pintarGrafico(d); pintarJijazos(d); pintarTareas(d);
  }

  // Hoy, ayer y este mes, lado a lado
  function pintarTres(d) {
    const P = d.periodos || {};
    const col = (clave, titulo) => {
      const p = P[clave];
      if (!p) return "";
      const rango = p.desde === p.hasta ? fechaCorta(p.desde) : `${fechaCorta(p.desde)} al ${fechaCorta(p.hasta)}`;
      const fila = (et, v, extra = "") => `<div class="tres-fila ${extra}"><span>${et}</span><b>${v}</b></div>`;
      return `<div class="tres-col">
        <h3>${titulo} <small>${rango}</small></h3>
        ${d.con_dinero ? fila("Ingresos", dinero(p.ingresos), "oro") : ""}
        ${fila("Ventas", entero(p.ventas))}
        ${fila("Consultas", entero(p.consultas))}
        ${fila("Conversión", pct(p.conversion))}
        ${(p.productos || []).filter((x) => x.ventas || x.consultas).map((x) => fila(esc(x.nombre), `${entero(x.ventas)} ventas${d.con_dinero ? ` · ${dinero(x.ingresos)}` : ""}`, "chica")).join("")}
      </div>`;
    };
    $("#tres").innerHTML = col("hoy", "Hoy") + col("ayer", "Ayer") + col("mes", "Este mes");
  }

  function pintarMetas(d) {
    const m = d.meta || {};
    const caja = (titulo, actual, meta, fmt, supero) => {
      const p = meta > 0 ? Math.min(1, actual / meta) : actual > 0 ? 1 : 0;
      const falta = Math.max(0, meta - actual);
      return `<div class="meta ${supero ? "superada" : ""}">
        <div class="meta-fila"><span>${titulo}</span><b>${fmt(actual)}</b></div>
        <div class="barra"><i style="transform: scaleX(${p})"></i></div>
        <small>${supero ? "Meta superada" : meta > 0 ? `Meta ${fmt(meta)} · faltan ${fmt(falta)}` : "Sin meta todavía"}</small>
      </div>`;
    };
    $("#metas").innerHTML = caja("Ventas de hoy", m.ventas_hoy || 0, m.ventas || 0, entero, m.supero_ventas)
      + (d.con_dinero ? caja("Ingresos de hoy", m.ingresos_hoy || 0, m.ingresos || 0, dinero, m.supero_ingresos) : "");
  }

  function pintarPeriodo(d) {
    document.querySelectorAll("#periodos button").forEach((b) => {
      const on = b.dataset.p === estado.periodo;
      b.classList.toggle("activo", on); b.setAttribute("aria-selected", String(on));
    });
    const p = (d.periodos || {})[estado.periodo];
    if (!p) { $("#kpis").innerHTML = `<p class="vacio">Sin datos para este periodo</p>`; $("#productos").innerHTML = ""; return; }
    const k = (titulo, valor, nota, extra = "") => `<div class="kpi ${extra}"><span>${titulo}</span><b>${valor}</b>${nota ? `<small>${nota}</small>` : ""}</div>`;
    const rango = p.desde === p.hasta ? fechaCorta(p.desde) : `${fechaCorta(p.desde)} al ${fechaCorta(p.hasta)}`;
    $("#kpis").innerHTML = k("Consultas", entero(p.consultas), rango)
      + k("Ventas", entero(p.ventas), NOMBRE_P[estado.periodo])
      + k("Conversión", pct(p.conversion), "de los que preguntaron, compraron")
      + (d.con_dinero ? k("Ingresos", dinero(p.ingresos), NOMBRE_P[estado.periodo], "oro") : "");
    $("#productos").innerHTML = (p.productos || []).filter((x) => x.consultas || x.ventas).map((x) => `
      <div class="prod" style="--c:${esc(x.color)}">
        <h3>${esc(x.nombre)}</h3>
        <dl>
          <div><dt>Consultas</dt><dd>${entero(x.consultas)}</dd></div>
          <div><dt>Ventas</dt><dd>${entero(x.ventas)}</dd></div>
          <div><dt>Conversión</dt><dd>${pct(x.conversion)}</dd></div>
          ${d.con_dinero ? `<div><dt>Ingresos</dt><dd>${dinero(x.ingresos)}</dd></div>` : ""}
        </dl>
      </div>`).join("");
  }

  function pintarGrafico(d) {
    if (estado.ver === "ingresos" && !d.con_dinero) estado.ver = "ventas";
    document.querySelectorAll("#verDias button").forEach((b) => b.classList.toggle("activo", b.dataset.v === estado.ver));
    const dias = d.ultimos_14 || [];
    const val = (x) => Number(x[estado.ver] || 0);
    const max = Math.max(1, ...dias.map(val));
    const fmt = estado.ver === "ingresos" ? (n) => Math.round(n).toLocaleString("es-PE") : entero;
    $("#grafico").setAttribute("aria-label", `${estado.ver} de los últimos ${dias.length} días`);
    $("#grafico").innerHTML = dias.map((x) => `<div class="col ${x.dia === d.hoy ? "hoy" : ""}" title="${fechaCorta(x.dia)}: ${fmt(val(x))} ${estado.ver}">
        <em>${fmt(val(x))}</em><div class="pista"><i style="height:${Math.max(2, (100 * val(x)) / max)}%"></i></div><span>${fechaCorta(x.dia)}</span></div>`).join("")
      || `<p class="vacio">Sin datos</p>`;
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
    $("#tareas").innerHTML = `<p class="resumen-tareas">${total ? `Quedan ${entero(total)} por atender` : "Todo al día"}${t.escribiste_hoy ? ` · hoy se escribió a ${entero(t.escribiste_hoy)} y ${entero(t.compraron_hoy)} compraron` : ""}</p>`
      + (pend.map((g) => `<div class="tarea"><span>${esc(g.titulo)}</span><b>${entero(g.pendientes)}</b></div>`).join("") || "");
  }

  // ---------------------------------------------------------------- controles
  $("#periodos").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; estado.periodo = b.dataset.p; if (estado.datos) pintarPeriodo(estado.datos); });
  $("#verDias").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; estado.ver = b.dataset.v; if (estado.datos) pintarGrafico(estado.datos); });

  // se actualiza solo cada 2 min mientras la página está abierta y a la vista
  setInterval(() => { if (!document.hidden && !$("#vistaPanel").hidden) cargar(); }, 120000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !$("#vistaPanel").hidden) cargar(); });
  cargar();
})();
