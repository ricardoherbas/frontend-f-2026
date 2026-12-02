import { obtenerMensajeError } from '@/core/api/errors';
import type { FormatoReporte } from '@/core/api/reportesApi';
import { useExportarReporte } from '@/shared/hooks/useExportarReporte';
import { Button } from './ui/Button';

interface Props {
  /** Recurso del backend con endpoint GET /api/<ruta>/reporte (ej.: turnos, partesDiarios). */
  ruta: string;
  /** Mismos filtros que usa el listado (la paginación se descarta al exportar). */
  filtros: Record<string, unknown>;
  deshabilitado?: boolean;
}

const FORMATOS: { formato: FormatoReporte; etiqueta: string }[] = [
  { formato: 'pdf', etiqueta: 'PDF' },
  { formato: 'xlsx', etiqueta: 'Excel' },
  { formato: 'csv', etiqueta: 'CSV' },
];

/**
 * Descarga TODOS los registros que cumplen los filtros actuales (no solo la página visible)
 * en PDF, Excel o CSV, generados por el backend.
 */
export function BotonExportar({ ruta, filtros, deshabilitado }: Props) {
  const exportar = useExportarReporte(ruta);
  const formatoEnCurso = exportar.isPending ? exportar.variables?.formato : undefined;

  return (
    <>
      {FORMATOS.map(({ formato, etiqueta }) => (
        <Button
          key={formato}
          variante="secundario"
          chico
          disabled={deshabilitado || exportar.isPending}
          onClick={() => exportar.mutate({ filtros, formato })}
        >
          {formatoEnCurso === formato ? 'Generando…' : `Exportar ${etiqueta}`}
        </Button>
      ))}
      {exportar.isError && (
        <span role="alert" className="error-exportar">
          {obtenerMensajeError(exportar.error)}
        </span>
      )}
    </>
  );
}
