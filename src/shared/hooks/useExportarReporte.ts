import { useMutation } from '@tanstack/react-query';
import { descargarReporte, type FormatoReporte } from '@/core/api/reportesApi';

interface Parametros {
  filtros: Record<string, unknown>;
  formato: FormatoReporte;
}

export function useExportarReporte(ruta: string) {
  return useMutation({
    mutationFn: ({ filtros, formato }: Parametros) => descargarReporte(ruta, filtros, formato),
  });
}
