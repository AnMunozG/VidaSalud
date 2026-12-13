import { useEffect, useState } from "react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { EstadoVacio, EstadoContenido } from "../componentes/Estado";
import BannerPagina from "../componentes/BannerPagina";
import { reportesService } from "../api.js";
import { rechartsTooltip, BANNERS } from "../componentes/Datos.js";
import { hoyISO, sumarDias } from "../constants.js";
import { descargarCSV } from "../utilidades.js";

const RESUMEN_VACIO = { atenciones: 0, eventos: 0, prestaciones: 0 };

export default function Reports() {
  const [desde, setDesde] = useState(sumarDias(-30));
  const [hasta, setHasta] = useState(hoyISO());
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [porHora, setPorHora] = useState([]);
  const [porDia, setPorDia] = useState([]);
  const [demanda, setDemanda] = useState([]);
  const [resumen, setResumen] = useState(RESUMEN_VACIO);

  const cargar = (d = desde, h = hasta) => {
    setCargando(true);
    setError("");
    reportesService
      .getPanel({ desde: d, hasta: h })
      .then((data) => {
        setPorHora(data.porHora);
        setPorDia(data.porDia);
        setDemanda(data.demanda);
        setResumen(data.resumen);
      })
      .catch(() => {
        setPorHora([]);
        setPorDia([]);
        setDemanda([]);
        setResumen(RESUMEN_VACIO);
        setError("No se pudieron obtener los datos de reportería.");
      })
      .finally(() => setCargando(false));
  };

  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial de datos
  useEffect(() => { cargar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const tarjetas = [
    { label: "Atenciones en el periodo", value: resumen.atenciones },
    { label: "Eventos registrados", value: resumen.eventos },
    { label: "Prestaciones distintas", value: resumen.prestaciones },
  ];

  const exportarCSV = () => {
    const filas = [
      ["Atenciones por hora", `Desde ${desde} hasta ${hasta}`],
      ["Hora", "Atenciones"],
      ...porHora.map((r) => [r.name, r.atenciones]),
      [],
      ["Atenciones por día"],
      ["Fecha", "Atenciones"],
      ...porDia.map((r) => [r.name, r.atenciones]),
      [],
      ["Prestaciones más demandadas"],
      ["Prestación", "Cantidad"],
      ...demanda.map((r) => [r.name, r.cantidad]),
    ];
    descargarCSV(filas, `reporte-vidasalud_${desde}_${hasta}.csv`);
  };

  return (
    <div className="app-page">
      <BannerPagina banner={BANNERS.reportes} />
      <div className="app-header">
        <h2><i className="bi bi-bar-chart-fill me-2 c-primary"></i>Reportería de operaciones</h2>
        <div className="d-flex gap-2 align-items-center flex-wrap">
          <label className="form-label m-0 small c-muted">Desde:</label>
          <input type="date" className="form-control form-control-sm w-auto" value={desde} onChange={(e) => setDesde(e.target.value)} />
          <label className="form-label m-0 small c-muted">Hasta:</label>
          <input type="date" className="form-control form-control-sm w-auto" value={hasta} onChange={(e) => setHasta(e.target.value)} />
          <button className="btn btn-sm btn-primary" onClick={() => cargar()}>
            <i className="bi bi-search me-1"></i>Filtrar
          </button>
          <button className="btn btn-sm btn-outline-success" onClick={exportarCSV} disabled={porHora.length === 0 && porDia.length === 0 && demanda.length === 0}>
            <i className="bi bi-file-earmark-arrow-down me-1"></i>Exportar CSV
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger small py-2">{error}</div>}

      <div className="row g-3 mb-4">
        {tarjetas.map((s) => (
          <div className="col-sm-4" key={s.label}>
            <div className="stat-card">
              <div className="stat-card-label">{s.label}</div>
              <div className="stat-card-value">{s.value}</div>
            </div>
          </div>
        ))}
      </div>

      <EstadoContenido cargando={cargando} textoCargando="Generando reportes…">
        <div className="row g-3">
          <div className="col-lg-7">
            <div className="bo-chart-card h-100">
              <h5 className="mb-3 c-heading"><i className="bi bi-clock-history me-2 c-primary"></i>Atenciones por hora del día</h5>
              {porHora.length === 0 ? (
                <EstadoVacio mensaje="Sin datos en el periodo seleccionado." />
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={porHora}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="name" tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fill: "var(--text-muted)", fontSize: 12 }} />
                    <Tooltip contentStyle={rechartsTooltip} />
                    <Line type="monotone" dataKey="atenciones" stroke="#0E7C86" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
          <div className="col-lg-5">
            <div className="bo-chart-card h-100">
              <h5 className="mb-3 c-heading"><i className="bi bi-stopwatch me-2 c-primary"></i>Prestaciones más demandadas</h5>
              {demanda.length === 0 ? (
                <EstadoVacio mensaje="Sin datos en el periodo seleccionado." />
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={demanda} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis type="number" allowDecimals={false} tick={{ fill: "var(--text-muted)", fontSize: 12 }} />
                    <YAxis type="category" dataKey="name" width={120} tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                    <Tooltip contentStyle={rechartsTooltip} />
                    <Bar dataKey="cantidad" fill="#4EC3C9" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="col-12">
            <div className="bo-chart-card">
              <h5 className="mb-3 c-heading"><i className="bi bi-calendar3 me-2 c-primary"></i>Atenciones por día</h5>
              {porDia.length === 0 ? (
                <EstadoVacio mensaje="Sin atenciones en el periodo." />
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={porDia}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="name" tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fill: "var(--text-muted)", fontSize: 12 }} />
                    <Tooltip contentStyle={rechartsTooltip} />
                    <Line type="monotone" dataKey="atenciones" name="Atenciones" stroke="#E8A33D" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      </EstadoContenido>
    </div>
  );
}
