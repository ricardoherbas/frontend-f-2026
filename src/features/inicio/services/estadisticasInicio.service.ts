import { httpClient } from '@/core/api/httpClient';

export interface EstadisticasInicio {
  /** null cuando el rol no tiene acceso a pagos (cuidadora). */
  pagosPorMes: { mes: string; cobrado: number; pendiente: number }[] | null;
  partesPorDia: { fecha: string; cantidad: number }[];
  pacientesPorObraSocial: { nombre: string; cantidad: number }[];
  /** null cuando el rol no tiene acceso a asignaciones (familiar). */
  asignacionesPorDia: { dia: string; cantidad: number }[] | null;
}

export const estadisticasInicioService = {
  obtener: async (): Promise<EstadisticasInicio> =>
    (await httpClient.get<EstadisticasInicio>('/dashboard/estadisticas')).data,
};
