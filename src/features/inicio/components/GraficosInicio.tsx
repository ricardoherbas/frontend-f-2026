import type { ReactElement, ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatMoneda } from '@/shared/utils/formatMoneda';
import { obtenerMensajeError } from '@/core/api/errors';
import { estadisticasInicioService } from '../services/estadisticasInicio.service';

const COLOR_PRIMARIO = '#0e5c63';
const COLOR_AVISO = '#c77700';
const COLOR_EJE = '#51676a';
const PALETA = ['#0e5c63', '#c77700', '#3b82a0', '#17663a', '#8a5cb8', '#8b9a9c'];
const ALTURA = 260;

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** "2026-10" -> "oct 26" */
const etiquetaMes = (mes: string): string => {
  const [anio, numero] = mes.split('-');
  return `${MESES[Number(numero) - 1] ?? numero} ${anio.slice(2)}`;
};

/** "2026-12-02" -> "mié 2" (se arma con fecha local para evitar corrimientos por zona horaria) */
const etiquetaDia = (fecha: string): string => {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  return new Date(anio, mes - 1, dia).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric' });
};

const capitalizar = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

interface TarjetaProps {
  titulo: string;
  descripcion: string;
  vacio: boolean;
  children: ReactNode;
}

function TarjetaGrafico({ titulo, descripcion, vacio, children }: TarjetaProps) {
  return (
    <article className="panel grafico">
      <h3>{titulo}</h3>
      {vacio ? (
        <p className="grafico-vacio">Todavía no hay datos para mostrar.</p>
      ) : (
        <div role="img" aria-label={`${titulo}. ${descripcion}`} style={{ width: '100%', height: ALTURA }}>
          <ResponsiveContainer width="100%" height="100%">
            {children as ReactElement}
          </ResponsiveContainer>
        </div>
      )}
    </article>
  );
}

/** Gráficos del home. Cada rol recibe solo los datos que le corresponden desde el backend. */
export default function GraficosInicio() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['inicio', 'graficos'],
    queryFn: estadisticasInicioService.obtener,
    staleTime: 60_000,
  });

  if (isLoading) return <div className="estado-vista" role="status">Cargando gráficos…</div>;

  if (error || !data) {
    return (
      <div className="estado-vista">
        <strong>No se pudieron cargar los gráficos</strong>
        {obtenerMensajeError(error)}
      </div>
    );
  }

  const { pagosPorMes, partesPorDia, pacientesPorObraSocial, asignacionesPorDia } = data;
  const hayDatos = (filas: { cantidad: number }[]) => filas.some((fila) => fila.cantidad > 0);

  return (
    <div className="graficos">
      {pagosPorMes && (
        <TarjetaGrafico
          titulo="Pagos por mes"
          descripcion="Gráfico de líneas con el monto cobrado y pendiente de los últimos 6 meses."
          vacio={!pagosPorMes.some((p) => p.cobrado > 0 || p.pendiente > 0)}
        >
          <LineChart data={pagosPorMes.map((p) => ({ ...p, etiqueta: etiquetaMes(p.mes) }))}>
            <CartesianGrid strokeDasharray="3 3" stroke="#d3dedd" />
            <XAxis dataKey="etiqueta" tick={{ fill: COLOR_EJE, fontSize: 12 }} />
            <YAxis
              tick={{ fill: COLOR_EJE, fontSize: 12 }}
              width={64}
              tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`}
            />
            <Tooltip formatter={(valor) => formatMoneda(Number(valor))} />
            <Legend />
            <Line type="monotone" dataKey="cobrado" name="Cobrado" stroke={COLOR_PRIMARIO} strokeWidth={2} />
            <Line
              type="monotone"
              dataKey="pendiente"
              name="Pendiente / vencido"
              stroke={COLOR_AVISO}
              strokeWidth={2}
              strokeDasharray="5 3"
            />
          </LineChart>
        </TarjetaGrafico>
      )}

      <TarjetaGrafico
        titulo="Partes diarios de los últimos 7 días"
        descripcion="Gráfico de barras con la cantidad de partes cargados por día."
        vacio={!hayDatos(partesPorDia)}
      >
        <BarChart data={partesPorDia.map((p) => ({ ...p, etiqueta: etiquetaDia(p.fecha) }))}>
          <CartesianGrid strokeDasharray="3 3" stroke="#d3dedd" />
          <XAxis dataKey="etiqueta" tick={{ fill: COLOR_EJE, fontSize: 12 }} />
          <YAxis allowDecimals={false} tick={{ fill: COLOR_EJE, fontSize: 12 }} width={32} />
          <Tooltip />
          <Bar dataKey="cantidad" name="Partes" fill={COLOR_PRIMARIO} radius={[4, 4, 0, 0]} />
        </BarChart>
      </TarjetaGrafico>

      <TarjetaGrafico
        titulo="Pacientes por obra social"
        descripcion="Gráfico de torta con la distribución de pacientes activos según su obra social."
        vacio={!hayDatos(pacientesPorObraSocial)}
      >
        <PieChart>
          <Pie
            data={pacientesPorObraSocial}
            dataKey="cantidad"
            nameKey="nombre"
            innerRadius={50}
            outerRadius={90}
            paddingAngle={2}
          >
            {pacientesPorObraSocial.map((fila, indice) => (
              <Cell key={fila.nombre} fill={PALETA[indice % PALETA.length]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </TarjetaGrafico>

      {asignacionesPorDia && (
        <TarjetaGrafico
          titulo="Asignaciones activas por día"
          descripcion="Gráfico de barras con la cantidad de asignaciones activas en cada día de la semana."
          vacio={!hayDatos(asignacionesPorDia)}
        >
          <BarChart data={asignacionesPorDia.map((a) => ({ ...a, etiqueta: capitalizar(a.dia.slice(0, 3)) }))}>
            <CartesianGrid strokeDasharray="3 3" stroke="#d3dedd" />
            <XAxis dataKey="etiqueta" tick={{ fill: COLOR_EJE, fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fill: COLOR_EJE, fontSize: 12 }} width={32} />
            <Tooltip />
            <Bar dataKey="cantidad" name="Asignaciones" fill={COLOR_AVISO} radius={[4, 4, 0, 0]} />
          </BarChart>
        </TarjetaGrafico>
      )}
    </div>
  );
}
