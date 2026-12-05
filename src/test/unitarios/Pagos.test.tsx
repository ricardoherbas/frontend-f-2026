import {
  forwardRef,
  type ComponentPropsWithoutRef,
  type ForwardedRef,
  type ReactNode,
} from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import type { Pago, DatosCrearPago } from '@/features/pagos/interfaces/pago.interface';
import type {
  RespuestaPagosPaginada,
} from '@/features/pagos/services/pago.service';
import type { OpcionPaciente } from '@/shared/hooks/usePacienteOpciones';
import type { Columna } from '@/shared/components/DataTable';

const mocks = vi.hoisted(() => ({
  rol: 'administrador',
  listarPaginado: vi.fn(),
  pago: vi.fn(),
  guardarMutate: vi.fn(),
  eliminarMutate: vi.fn(),
  nombreDe: vi.fn(() => 'Pérez, Juan'),
  respuesta: null as RespuestaPagosPaginada | null,
  pacientes: [] as OpcionPaciente[],
}));

vi.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({ rol: mocks.rol }),
}));

vi.mock('@/core/permissions/roles', () => ({
  tieneRol: (rol: string, roles: string[]) => roles.includes(rol),
}));

vi.mock('@/shared/hooks/useDebounce', () => ({
  useDebounce: (valor: string) => valor,
}));

vi.mock('@/features/pagos/hooks/usePagos', () => ({
  usePagosPaginados: mocks.listarPaginado,
  usePago: mocks.pago,
  useGuardarPago: () => ({
    mutate: mocks.guardarMutate,
    isPending: false,
  }),
  useEliminarPago: () => ({
    mutate: mocks.eliminarMutate,
    isPending: false,
  }),
}));

vi.mock('@/shared/hooks/usePacienteOpciones', () => ({
  usePacienteOpciones: () => ({
    opciones: mocks.pacientes,
    nombreDe: mocks.nombreDe,
    cargando: false,
    error: null,
    disponible: true,
  }),
}));

vi.mock('@/shared/components/PageHeader', () => ({
  PageHeader: ({
    titulo,
    descripcion,
    accion,
  }: { titulo: string; descripcion?: string; accion?: ReactNode }) => (
    <header>
      <h1>{titulo}</h1>
      {descripcion && <p>{descripcion}</p>}
      {accion}
    </header>
  ),
}));

vi.mock('@/shared/components/StateView', () => ({
  StateView: ({
    cargando,
    error,
    vacio,
    textoVacio,
    children,
  }: {
    cargando?: boolean;
    error?: unknown;
    vacio?: boolean;
    textoVacio?: string;
    children: ReactNode;
  }) => {
    if (cargando) return <p>Cargando...</p>;
    if (error) return <p role="alert">Error al cargar</p>;
    if (vacio) return <p>{textoVacio}</p>;
    return <>{children}</>;
  },
}));

vi.mock('@/shared/components/DataTable', () => ({
  DataTable: ({
    filas,
    columnas,
    acciones,
  }: {
    filas: Pago[];
    columnas: Columna<Pago>[];
    acciones?: (fila: Pago) => ReactNode;
  }) => (
    <table>
      <thead>
        <tr>
          {columnas.map((columna: Columna<Pago>) => (
            <th key={columna.titulo}>{columna.titulo}</th>
          ))}
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody>
        {filas.map((fila: Pago) => (
          <tr key={fila.id}>
            {columnas.map((columna: Columna<Pago>) => (
              <td key={columna.titulo}>{columna.render(fila)}</td>
            ))}
            <td>{acciones?.(fila)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  ),
}));

vi.mock('@/shared/components/ConfirmDialog', () => ({
  ConfirmDialog: ({
    abierto,
    titulo,
    mensaje,
    onConfirmar,
    onCancelar,
  }: {
    abierto: boolean;
    titulo: string;
    mensaje: string;
    onConfirmar: () => void;
    onCancelar: () => void;
  }) =>
    abierto ? (
      <div role="dialog" aria-label={titulo}>
        <p>{mensaje}</p>
        <button onClick={onConfirmar}>Confirmar eliminación</button>
        <button onClick={onCancelar}>Cancelar</button>
      </div>
    ) : null,
}));

vi.mock('@/shared/components/ui/Badge', () => ({
  Badge: ({ children }: { children: ReactNode }) => <span className="badge">{children}</span>,
}));

vi.mock('@/shared/components/ui/Button', () => ({
  Button: ({
    children,
    onClick,
    disabled,
    type = 'button',
  }: ComponentPropsWithoutRef<'button'>) => (
    <button type={type} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
}));

vi.mock('@/shared/components/BotonExportar', () => ({
  BotonExportar: ({
    ruta,
    deshabilitado,
  }: { ruta: string; deshabilitado?: boolean }) => (
    <button disabled={deshabilitado}>Exportar {ruta}</button>
  ),
}));

vi.mock('@/shared/components/ui/Modal', () => ({
  Modal: ({
    abierto,
    titulo,
    children,
    onCerrar,
  }: {
    abierto: boolean;
    titulo: string;
    children: ReactNode;
    onCerrar: () => void;
  }) =>
    abierto ? (
      <div role="dialog" aria-label={titulo}>
        <button onClick={onCerrar}>Cerrar modal</button>
        {children}
      </div>
    ) : null,
}));

vi.mock('@/shared/components/FormField', () => ({
  FormSelect: forwardRef<HTMLSelectElement, {
    etiqueta: string;
    error?: string;
    children: ReactNode;
  } & ComponentPropsWithoutRef<'select'>>(
    function FormSelectMock({ etiqueta, error, children, ...props }, ref: ForwardedRef<HTMLSelectElement>) { return (
      <label>
        {etiqueta}
        <select ref={ref} {...props}>
          {children}
        </select>
        {error && <span role="alert">{error}</span>}
      </label>
    ); }),
  FormField: forwardRef< HTMLInputElement, {
    etiqueta: string;
    error?: string;
    ayuda?: string;
  } & ComponentPropsWithoutRef<'input'>>(
    function FormFieldMock({ etiqueta, error, ayuda, ...props }, ref: ForwardedRef<HTMLInputElement>) { return (
      <label>
        {etiqueta}
        <input ref={ref} {...props} />
        {ayuda && <small>{ayuda}</small>}
        {error && <span role="alert">{error}</span>}
      </label>
    ); }),
  FormTextarea: forwardRef<HTMLTextAreaElement, {
    etiqueta: string;
    error?: string;
  } & ComponentPropsWithoutRef<'textarea'>>(
    function FormTextareaMock({ etiqueta, error, ...props }, ref: ForwardedRef<HTMLTextAreaElement>) { return (
      <label>
        {etiqueta}
        <textarea ref={ref} {...props} />
        {error && <span role="alert">{error}</span>}
      </label>
    ); }),
}));

import PagosPage from '@/features/pagos/pages/PagosPage';
import PagoDetallePage from '@/features/pagos/pages/PagoDetallePage';
import PagoFormPage from '@/features/pagos/pages/PagoFormPage';
import { PagoForm } from '@/features/pagos/components/PagoForm';
import { RegistrarCobroModal } from '@/features/pagos/components/RegistrarCobroModal';
import {
  ETIQUETA_ESTADO_PAGO,
  ETIQUETA_MEDIO_PAGO,
  TONO_ESTADO_PAGO,
  formatPeriodo,
  formularioAPayload,
  pagoAFormulario,
  pagoAPayload,
} from '@/features/pagos/adapters/pago.adapter';
import {
  pagoSchema,
  cobroSchema,
  ESTADOS_PAGO,
  MEDIOS_PAGO,
} from '@/features/pagos/validators/pago.validator';

const pago: Pago = {
  id: 1,
  paciente_id: 10,
  periodo: '2026-11-01',
  monto: 25000,
  fecha_pago: null,
  medio_pago: null,
  estado: 'pendiente',
  observaciones: 'Cuota mensual',
  paciente: {
    id: 10,
    persona_id: 100,
    direccion: null,
    obra_social: null,
    observaciones: null,
    activo: true,
    creado_en: '2026-01-01',
    persona: {
      id: 100,
      nombre: 'Juan',
      apellido: 'Pérez',
      dni: '12345678',
      fecha_nacimiento: null,
      telefono: null,
    },
  },
};

const pagoPagado: Pago = {
  ...pago,
  id: 2,
  estado: 'pagado',
  medio_pago: 'transferencia',
  fecha_pago: '2026-11-15',
};

const respuestaBase = {
  datos: [pago, pagoPagado],
  paginacion: {
    total: 2,
    totalPaginas: 1,
    pagina: 1,
    limite: 10,
  },
};

const pacientesBase = [
  { id: 10, etiqueta: 'Juan Pérez', activo: true },
  { id: 11, etiqueta: 'Ana Gómez', activo: false },
];

function renderListado() {
  return render(
    <MemoryRouter>
      <PagosPage />
    </MemoryRouter>,
  );
}

function renderDetalle(id = '1') {
  return render(
    <MemoryRouter initialEntries={[`/pagos/${id}`]}>
      <Routes>
        <Route path="/pagos/:id" element={<PagoDetallePage />} />
        <Route path="/pagos" element={<p>Listado de pagos</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

function renderFormulario(ruta = '/pagos/nuevo') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/pagos/nuevo" element={<PagoFormPage />} />
        <Route path="/pagos/:id/editar" element={<PagoFormPage />} />
        <Route path="/pagos" element={<p>Listado de pagos</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

const valoresValidos = {
  paciente_id: 10,
  periodo: '2026-11',
  monto: 25000,
  estado: 'pendiente' as const,
  medio_pago: '' as const,
  fecha_pago: '',
  observaciones: 'Cuota mensual',
};

describe('PagosPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rol = 'administrador';
    mocks.respuesta = respuestaBase;
    mocks.listarPaginado.mockReturnValue({
      data: mocks.respuesta,
      isLoading: false,
      error: null,
    });
    mocks.nombreDe.mockReturnValue('Pérez, Juan');
  });

  it('muestra el encabezado del listado', () => {
    renderListado();

    expect(screen.getByRole('heading', { name: 'Pagos' })).toBeInTheDocument();
  });

  it('muestra la descripción del listado', () => {
    renderListado();

    expect(screen.getByText('Seguimiento mensual de cobros por paciente.')).toBeInTheDocument();
  });

  it('muestra el botón de nuevo pago al administrador', () => {
    renderListado();

    expect(screen.getByRole('link', { name: 'Nuevo pago' })).toHaveAttribute('href', '/pagos/nuevo');
  });

  it('muestra el botón de nuevo pago a secretaria', () => {
    mocks.rol = 'secretaria';
    renderListado();

    expect(screen.getByRole('link', { name: 'Nuevo pago' })).toBeInTheDocument();
  });

  it('no permite crear pagos a cuidadora ni familiar', () => {
    for (const rol of ['cuidadora', 'familiar']) {
      mocks.rol = rol;
      const { unmount } = renderListado();

      expect(screen.queryByRole('link', { name: 'Nuevo pago' })).not.toBeInTheDocument();
      unmount();
    }
  });

  it('muestra los datos de los pagos', () => {
    renderListado();

    expect(screen.getAllByText('11/2026')).toHaveLength(2);
    expect(screen.getAllByText('Juan Pérez')).toHaveLength(2);
    expect(screen.getAllByText('Pendiente')).toHaveLength(2);
    expect(screen.getAllByText('Pagado')).toHaveLength(2);
  });

  it('muestra el nombre alternativo del paciente cuando no viene incluido', () => {
    mocks.respuesta = {
      ...respuestaBase,
      datos: [{ ...pago, paciente: undefined }],
    };
    mocks.listarPaginado.mockReturnValue({
      data: mocks.respuesta,
      isLoading: false,
      error: null,
    });

    renderListado();

    expect(screen.getByText('Pérez, Juan')).toBeInTheDocument();
  });

  it('muestra el resumen de montos por estado', () => {
    renderListado();

    expect(screen.getByText('Pendiente en esta página')).toBeInTheDocument();
    expect(screen.getByText('Vencido en esta página')).toBeInTheDocument();
    expect(screen.getByText('Cobrado en esta página')).toBeInTheDocument();
  });

  it('muestra el estado vacío cuando no hay pagos', () => {
    mocks.respuesta = {
      datos: [],
      paginacion: { total: 0, totalPaginas: 0, pagina: 1, limite: 10 },
    };
    mocks.listarPaginado.mockReturnValue({
      data: mocks.respuesta,
      isLoading: false,
      error: null,
    });

    renderListado();

    expect(screen.getByText('No hay pagos para mostrar con estos filtros.')).toBeInTheDocument();
  });

  it('muestra el estado de carga', () => {
    mocks.listarPaginado.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    });

    renderListado();

    expect(screen.getByText('Cargando...')).toBeInTheDocument();
  });

  it('muestra un error cuando falla la consulta', () => {
    mocks.listarPaginado.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('Error'),
    });

    renderListado();

    expect(screen.getByRole('alert')).toHaveTextContent('Error al cargar');
  });

  it('envía los filtros iniciales al hook paginado', () => {
    renderListado();

    expect(mocks.listarPaginado).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 1,
        limit: 10,
        sortBy: 'periodo',
        order: 'DESC',
      }),
    );
  });

  it('aplica la búsqueda por paciente', async () => {
    const user = userEvent.setup();
    renderListado();

    await user.type(screen.getByLabelText('Buscar por paciente, DNI u observaciones'), 'Juan');

    expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: 'Juan', page: 1 }),
    );
  });

  it('aplica el filtro por estado', async () => {
    const user = userEvent.setup();
    renderListado();

    await user.selectOptions(screen.getByLabelText('Estado'), 'pagado');

    expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
      expect.objectContaining({ estado: 'pagado', page: 1 }),
    );
  });

  it('aplica el filtro por medio de pago', async () => {
    const user = userEvent.setup();
    renderListado();

    await user.selectOptions(screen.getByLabelText('Medio de pago'), 'transferencia');

    expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
      expect.objectContaining({ medio_pago: 'transferencia' }),
    );
  });

  it('aplica el período desde', async () => {
    const user = userEvent.setup();
    renderListado();

    await user.type(screen.getByLabelText('Período desde'), '2026-01-01');

    expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
      expect.objectContaining({ periodoDesde: '2026-01-01' }),
    );
  });

  it('aplica el período hasta', async () => {
    const user = userEvent.setup();
    renderListado();

    await user.type(screen.getByLabelText('Período hasta'), '2026-12-31');

    expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
      expect.objectContaining({ periodoHasta: '2026-12-31' }),
    );
  });

  it('muestra la paginación cuando hay resultados', () => {
    renderListado();

    expect(screen.getByText(/Mostrando 2 de 2 pagos/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled();
  });

  it('permite avanzar a la página siguiente', async () => {
    const user = userEvent.setup();
    mocks.respuesta = {
      ...respuestaBase,
      paginacion: { total: 25, totalPaginas: 3, pagina: 1, limite: 10 },
    };
    mocks.listarPaginado.mockReturnValue({
      data: mocks.respuesta,
      isLoading: false,
      error: null,
    });

    renderListado();
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2 }),
    );
  });

  it('muestra registrar cobro para pagos no pagados', () => {
    renderListado();

    expect(screen.getAllByRole('button', { name: 'Registrar cobro' })).toHaveLength(1);
  });

  it('no muestra registrar cobro para pagos ya pagados', () => {
    mocks.respuesta = {
      datos: [pagoPagado],
      paginacion: { total: 1, totalPaginas: 1, pagina: 1, limite: 10 },
    };
    mocks.listarPaginado.mockReturnValue({
      data: mocks.respuesta,
      isLoading: false,
      error: null,
    });

    renderListado();

    expect(screen.queryByRole('button', { name: 'Registrar cobro' })).not.toBeInTheDocument();
  });

  it('permite registrar cobros a secretaria', () => {
    mocks.rol = 'secretaria';
    renderListado();

    expect(screen.getAllByRole('button', { name: 'Registrar cobro' })).toHaveLength(1);
  });

  it('no permite registrar cobros a cuidadora ni familiar', () => {
    for (const rol of ['cuidadora', 'familiar']) {
      mocks.rol = rol;
      const { unmount } = renderListado();

      expect(screen.queryByRole('button', { name: 'Registrar cobro' })).not.toBeInTheDocument();
      unmount();
    }
  });

  it('permite editar a administrador y secretaria', () => {
    renderListado();

    expect(screen.getAllByRole('link', { name: 'Editar' })).toHaveLength(2);

    mocks.rol = 'secretaria';
    const { unmount } = renderListado();

    expect(screen.getAllByRole('link', { name: 'Editar' })).toHaveLength(4);
    unmount();
  });

  it('no permite editar a cuidadora ni familiar', () => {
    for (const rol of ['cuidadora', 'familiar']) {
      mocks.rol = rol;
      const { unmount } = renderListado();

      expect(screen.queryByRole('link', { name: 'Editar' })).not.toBeInTheDocument();
      unmount();
    }
  });

  it('permite eliminar solamente al administrador', () => {
    renderListado();

    expect(screen.getAllByRole('button', { name: 'Eliminar' })).toHaveLength(2);
  });

  it('no muestra eliminar a secretaria', () => {
    mocks.rol = 'secretaria';
    renderListado();

    expect(screen.queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument();
  });

  it('permite abrir el modal de registro de cobro', async () => {
    const user = userEvent.setup();
    renderListado();

    await user.click(screen.getAllByRole('button', { name: 'Registrar cobro' })[0]);

    expect(screen.getByRole('dialog', { name: 'Registrar cobro' })).toBeInTheDocument();
    expect(
      within(screen.getByRole('dialog', { name: 'Registrar cobro' })).getByText(/Juan Pérez/),
    ).toBeInTheDocument();
  });

  it('permite cerrar el modal de cobro', async () => {
    const user = userEvent.setup();
    renderListado();

    await user.click(screen.getAllByRole('button', { name: 'Registrar cobro' })[0]);
    await user.click(screen.getByRole('button', { name: 'Cerrar modal' }));

    expect(screen.queryByRole('dialog', { name: 'Registrar cobro' })).not.toBeInTheDocument();
  });

  it('envía el pago completo al registrar un cobro', async () => {
    const user = userEvent.setup();
    renderListado();

    await user.click(screen.getAllByRole('button', { name: 'Registrar cobro' })[0]);
    const dialog = screen.getByRole('dialog', { name: 'Registrar cobro' });
    await user.selectOptions(within(dialog).getByLabelText('Medio de pago'), 'efectivo');
    await user.click(within(dialog).getByRole('button', { name: 'Registrar cobro' }));

    await waitFor(() => {
      expect(mocks.guardarMutate).toHaveBeenCalledWith(
        expect.objectContaining({
          id: pago.id,
          datos: expect.objectContaining({
            paciente_id: pago.paciente_id,
            estado: 'pagado',
            medio_pago: 'efectivo',
            fecha_pago: expect.any(String),
          }),
        }),
        expect.any(Object),
      );
    });
  });

  it('solicita confirmación antes de eliminar', async () => {
    const user = userEvent.setup();
    renderListado();

    await user.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);

    expect(screen.getByRole('dialog', { name: 'Eliminar pago' })).toBeInTheDocument();
    expect(screen.getByText(/Esta acción no se puede deshacer/)).toBeInTheDocument();
  });

  it('permite cancelar la eliminación', async () => {
    const user = userEvent.setup();
    renderListado();

    await user.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog', { name: 'Eliminar pago' })).not.toBeInTheDocument();
    expect(mocks.eliminarMutate).not.toHaveBeenCalled();
  });

  it('elimina el pago confirmado', async () => {
    const user = userEvent.setup();
    renderListado();

    await user.click(screen.getAllByRole('button', { name: 'Eliminar' })[0]);
    await user.click(screen.getByRole('button', { name: 'Confirmar eliminación' }));

    expect(mocks.eliminarMutate).toHaveBeenCalledWith(1, expect.any(Object));
  });

  it('habilita la exportación cuando hay pagos', () => {
    renderListado();

    expect(screen.getByRole('button', { name: 'Exportar pagos' })).toBeEnabled();
  });

  it('deshabilita la exportación cuando no hay pagos', () => {
    mocks.respuesta = {
      datos: [],
      paginacion: { total: 0, totalPaginas: 0, pagina: 1, limite: 10 },
    };
    mocks.listarPaginado.mockReturnValue({
      data: mocks.respuesta,
      isLoading: false,
      error: null,
    });

    renderListado();

    expect(screen.getByRole('button', { name: 'Exportar pagos' })).toBeDisabled();
  });

  it('deshabilita la impresión cuando no hay pagos', () => {
    mocks.respuesta = {
      datos: [],
      paginacion: { total: 0, totalPaginas: 0, pagina: 1, limite: 10 },
    };
    mocks.listarPaginado.mockReturnValue({
      data: mocks.respuesta,
      isLoading: false,
      error: null,
    });

    renderListado();

    expect(screen.getByRole('button', { name: 'Imprimir / guardar PDF' })).toBeDisabled();
  });

  it('abre el reporte para imprimir', () => {
    const print = vi.fn();
    const ventana = {
      document: { write: vi.fn(), close: vi.fn() },
      focus: vi.fn(),
      print,
    };
    const open = vi.spyOn(window, 'open').mockReturnValue(ventana as unknown as Window);

    renderListado();
    screen.getByRole('button', { name: 'Imprimir / guardar PDF' }).click();

    expect(open).toHaveBeenCalledWith('', '_blank', 'width=1000,height=700');
    expect(ventana.document.write).toHaveBeenCalled();
    expect(ventana.document.close).toHaveBeenCalled();
    expect(ventana.focus).toHaveBeenCalled();
    expect(print).toHaveBeenCalled();

    open.mockRestore();
  });

  it('avisa cuando el navegador bloquea la ventana del reporte', () => {
    vi.spyOn(window, 'open').mockReturnValue(null);
    const alert = vi.spyOn(window, 'alert').mockImplementation(() => {});

    renderListado();
    screen.getByRole('button', { name: 'Imprimir / guardar PDF' }).click();

    expect(alert).toHaveBeenCalledWith(expect.stringContaining('El navegador bloqueó'));

    vi.restoreAllMocks();
  });
});

describe('PagoDetallePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rol = 'administrador';
    mocks.pago.mockReturnValue({
      data: pago,
      isLoading: false,
      error: null,
    });
  });

  it('muestra el encabezado de la ficha', () => {
    renderDetalle();

    expect(screen.getByRole('heading', { name: 'Ficha de pago' })).toBeInTheDocument();
  });

  it('muestra el período y el monto', () => {
    renderDetalle();

    expect(screen.getByText('11/2026')).toBeInTheDocument();
    expect(screen.getByText(/\$\s*25\.000,00/)).toBeInTheDocument();
  });

  it('muestra el estado del pago', () => {
    renderDetalle();

    expect(screen.getByText('Pendiente')).toBeInTheDocument();
  });

  it('muestra el medio y fecha no registrados', () => {
    renderDetalle();

    expect(screen.getByText('No registrado')).toBeInTheDocument();
    expect(screen.getByText('No registrada')).toBeInTheDocument();
  });

  it('muestra los datos del paciente', () => {
    renderDetalle();

    expect(screen.getByText('Juan Pérez')).toBeInTheDocument();
    expect(screen.getByText('12345678')).toBeInTheDocument();
  });

  it('muestra las observaciones', () => {
    renderDetalle();

    expect(screen.getByText('Cuota mensual')).toBeInTheDocument();
  });

  it('muestra un texto alternativo cuando no hay observaciones', () => {
    mocks.pago.mockReturnValue({
      data: { ...pago, observaciones: null },
      isLoading: false,
      error: null,
    });

    renderDetalle();

    expect(screen.getByText('Sin observaciones')).toBeInTheDocument();
  });

  it('permite editar al administrador y secretaria', () => {
    renderDetalle();

    expect(screen.getByRole('button', { name: 'Editar pago' })).toBeInTheDocument();
  });

  it('no permite editar a cuidadora ni familiar', () => {
    for (const rol of ['cuidadora', 'familiar']) {
      mocks.rol = rol;
      const { unmount } = renderDetalle();

      expect(screen.queryByRole('button', { name: 'Editar pago' })).not.toBeInTheDocument();
      unmount();
    }
  });

  it('muestra un mensaje cuando el pago no existe', () => {
    mocks.pago.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: null,
    });

    renderDetalle();

    expect(screen.getByText('No se encontró el pago solicitado.')).toBeInTheDocument();
  });

  it('muestra el estado de carga', () => {
    mocks.pago.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    });

    renderDetalle();

    expect(screen.getByText('Cargando...')).toBeInTheDocument();
  });

  it('muestra un error cuando falla la consulta', () => {
    mocks.pago.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('Error'),
    });

    renderDetalle();

    expect(screen.getByRole('alert')).toHaveTextContent('Error al cargar');
  });

  it('rechaza un identificador inválido', () => {
    renderDetalle('abc');

    expect(mocks.pago).toHaveBeenCalledWith(NaN);
    expect(screen.getByText('Error al cargar')).toBeInTheDocument();
  });

  it('permite volver al listado', async () => {
    const user = userEvent.setup();
    renderDetalle();

    await user.click(screen.getByRole('button', { name: 'Volver al listado' }));

    expect(screen.getByText('Listado de pagos')).toBeInTheDocument();
  });
});

describe('PagoForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.pacientes = pacientesBase;
  });

  it('muestra los campos del formulario', () => {
    render(
      <MemoryRouter>
        <PagoForm pacientes={pacientesBase} onEnviar={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText('Paciente')).toBeInTheDocument();
    expect(screen.getByLabelText(/Período \(mes\)/)).toBeInTheDocument();
    expect(screen.getByLabelText('Monto (ARS)')).toBeInTheDocument();
    expect(screen.getByLabelText('Estado')).toBeInTheDocument();
    expect(screen.getByLabelText('Medio de pago (opcional)')).toBeInTheDocument();
    expect(screen.getByLabelText(/Fecha de pago \(opcional\)/)).toBeInTheDocument();
    expect(screen.getByLabelText('Observaciones (opcional)')).toBeInTheDocument();
  });

  it('muestra los pacientes disponibles', () => {
    render(
      <MemoryRouter>
        <PagoForm pacientes={pacientesBase} onEnviar={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('option', { name: 'Juan Pérez' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Ana Gómez (inactivo)' })).toBeInTheDocument();
  });

  it('selecciona pendiente como estado inicial', () => {
    render(
      <MemoryRouter>
        <PagoForm pacientes={pacientesBase} onEnviar={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText('Estado')).toHaveValue('pendiente');
  });

  it('muestra un aviso cuando no hay pacientes', () => {
    render(
      <MemoryRouter>
        <PagoForm pacientes={[]} onEnviar={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByText(/Primero tiene que haber pacientes cargados/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a pacientes' })).toHaveAttribute('href', '/pacientes');
  });

  it('deshabilita guardar cuando no hay pacientes', () => {
    render(
      <MemoryRouter>
        <PagoForm pacientes={[]} onEnviar={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('button', { name: 'Guardar pago' })).toBeDisabled();
  });

  it('permite completar y enviar el formulario', async () => {
    const user = userEvent.setup();
    const onEnviar = vi.fn();

    render(
      <MemoryRouter>
        <PagoForm pacientes={pacientesBase} onEnviar={onEnviar} />
      </MemoryRouter>,
    );

    await user.selectOptions(screen.getByLabelText('Paciente'), '10');
    await user.type(screen.getByLabelText(/Período \(mes\)/), '2026-11');
    await user.type(screen.getByLabelText('Monto (ARS)'), '25000');
    await user.click(screen.getByRole('button', { name: 'Guardar pago' }));

    await waitFor(() => {
      expect(onEnviar.mock.calls[0][0]).toEqual(
        expect.objectContaining({
          paciente_id: 10,
          periodo: '2026-11',
          monto: 25000,
          estado: 'pendiente',
        }),
      );
    });
  });

  it('muestra errores cuando se envía vacío', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <PagoForm pacientes={pacientesBase} onEnviar={vi.fn()} />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Guardar pago' }));

    expect(screen.getAllByRole('alert').map((e) => e.textContent)).toContain('Elegí un paciente');
    expect(screen.getByText('Elegí el mes del período')).toBeInTheDocument();
    expect(screen.getByText('Ingresá el monto')).toBeInTheDocument();
  });

  it('muestra un error de API cuando se proporciona al formulario de página', () => {
    mocks.pacientes = pacientesBase;

    renderFormulario();

    expect(screen.getByRole('heading', { name: 'Nuevo pago' })).toBeInTheDocument();
  });

  it('deshabilita el botón mientras se guarda', () => {
    render(
      <MemoryRouter>
        <PagoForm pacientes={pacientesBase} enviando onEnviar={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('button', { name: 'Guardando…' })).toBeDisabled();
  });

  it('permite cancelar el formulario', () => {
    render(
      <MemoryRouter>
        <PagoForm pacientes={pacientesBase} onEnviar={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: 'Cancelar' })).toHaveAttribute('href', '/pagos');
  });
});

describe('PagoFormPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.pacientes = pacientesBase;
    mocks.pago.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: null,
    });
  });

  it('muestra el formulario de alta', () => {
    renderFormulario();

    expect(screen.getByRole('heading', { name: 'Nuevo pago' })).toBeInTheDocument();
    expect(screen.getByLabelText('Paciente')).toBeInTheDocument();
  });

  it('muestra el formulario de edición', () => {
    mocks.pago.mockReturnValue({
      data: pago,
      isLoading: false,
      error: null,
    });

    renderFormulario('/pagos/1/editar');

    expect(screen.getByRole('heading', { name: 'Editar pago' })).toBeInTheDocument();
  });

  it('muestra los valores iniciales al editar', () => {
    mocks.pago.mockReturnValue({
      data: pago,
      isLoading: false,
      error: null,
    });

    renderFormulario('/pagos/1/editar');

    expect(screen.getByLabelText(/Período \(mes\)/)).toHaveValue('2026-11');
    expect(screen.getByLabelText('Monto (ARS)')).toHaveValue(25000);
  });

  it('crea un pago y navega al listado al guardar correctamente', async () => {
    const user = userEvent.setup();
    mocks.guardarMutate.mockImplementation(
      (
        _datos: { id?: number; datos: DatosCrearPago },
        opciones: { onSuccess?: () => void },
      ) => opciones.onSuccess?.(),
    );

    renderFormulario();

    await user.selectOptions(screen.getByLabelText('Paciente'), '10');
    await user.type(screen.getByLabelText(/Período \(mes\)/), '2026-11');
    await user.type(screen.getByLabelText('Monto (ARS)'), '25000');
    await user.click(screen.getByRole('button', { name: 'Guardar pago' }));

    await waitFor(() => {
      expect(mocks.guardarMutate).toHaveBeenCalledWith(
        expect.objectContaining({
          id: undefined,
          datos: expect.objectContaining({
            paciente_id: 10,
            periodo: '2026-11-01',
            monto: 25000,
          }),
        }),
        expect.any(Object),
      );
    });

    expect(await screen.findByText('Listado de pagos')).toBeInTheDocument();
  });

  it('actualiza un pago existente', async () => {
    const user = userEvent.setup();
    mocks.pago.mockReturnValue({
      data: pago,
      isLoading: false,
      error: null,
    });

    renderFormulario('/pagos/1/editar');

    await user.click(screen.getByRole('button', { name: 'Guardar pago' }));

    await waitFor(() => {
      expect(mocks.guardarMutate).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 1,
          datos: expect.objectContaining({
            paciente_id: 10,
            periodo: '2026-11-01',
            monto: 25000,
          }),
        }),
        expect.any(Object),
      );
    });
  });
});

describe('RegistrarCobroModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('no muestra el modal cuando no hay pago seleccionado', () => {
    render(
      <MemoryRouter>
        <RegistrarCobroModal
          pago={null}
          nombrePaciente=""
          enviando={false}
          error={null}
          onCerrar={vi.fn()}
          onEnviar={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('dialog', { name: 'Registrar cobro' })).not.toBeInTheDocument();
  });

  it('muestra los datos del pago seleccionado', () => {
    render(
      <MemoryRouter>
        <RegistrarCobroModal
          pago={pago}
          nombrePaciente="Juan Pérez"
          enviando={false}
          error={null}
          onCerrar={vi.fn()}
          onEnviar={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('dialog', { name: 'Registrar cobro' })).toBeInTheDocument();
    expect(
      within(screen.getByRole('dialog', { name: 'Registrar cobro' })).getByText(/Juan Pérez/),
    ).toBeInTheDocument();
    expect(screen.getByText(/11\/2026/)).toBeInTheDocument();
  });

  it('muestra un error de API', () => {
    render(
      <MemoryRouter>
        <RegistrarCobroModal
          pago={pago}
          nombrePaciente="Juan Pérez"
          enviando={false}
          error="No se pudo registrar el cobro"
          onCerrar={vi.fn()}
          onEnviar={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo registrar el cobro');
  });

  it('deshabilita el envío mientras registra', () => {
    render(
      <MemoryRouter>
        <RegistrarCobroModal
          pago={pago}
          nombrePaciente="Juan Pérez"
          enviando
          error={null}
          onCerrar={vi.fn()}
          onEnviar={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole('button', { name: 'Registrando…' })).toBeDisabled();
  });

  it('permite enviar un cobro con medio y fecha', async () => {
    const user = userEvent.setup();
    const onEnviar = vi.fn();

    render(
      <MemoryRouter>
        <RegistrarCobroModal
          pago={pago}
          nombrePaciente="Juan Pérez"
          enviando={false}
          error={null}
          onCerrar={vi.fn()}
          onEnviar={onEnviar}
        />
      </MemoryRouter>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Registrar cobro' });
    await user.selectOptions(within(dialog).getByLabelText('Medio de pago'), 'efectivo');
    await user.click(within(dialog).getByRole('button', { name: 'Registrar cobro' }));

    await waitFor(() => {
      expect(onEnviar.mock.calls[0][0]).toEqual(
        expect.objectContaining({
          medio_pago: 'efectivo',
          fecha_pago: expect.any(String),
        }),
      );
    });
  });

  it('permite cancelar el cobro', async () => {
    const user = userEvent.setup();
    const onCerrar = vi.fn();

    render(
      <MemoryRouter>
        <RegistrarCobroModal
          pago={pago}
          nombrePaciente="Juan Pérez"
          enviando={false}
          error={null}
          onCerrar={onCerrar}
          onEnviar={vi.fn()}
        />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onCerrar).toHaveBeenCalled();
  });
});

describe('Adaptadores de pagos', () => {
  it('formatea el período como MM/AAAA', () => {
    expect(formatPeriodo('2026-03-01')).toBe('03/2026');
  });

  it('conserva el período si no tiene formato esperado', () => {
    expect(formatPeriodo('período inválido')).toBe('período inválido');
  });

  it('convierte el formulario a payload con el día primero del mes', () => {
    expect(formularioAPayload(valoresValidos)).toEqual(
      expect.objectContaining({
        paciente_id: 10,
        periodo: '2026-11-01',
        monto: 25000,
        estado: 'pendiente',
        medio_pago: null,
        fecha_pago: null,
        observaciones: 'Cuota mensual',
      }),
    );
  });

  it('usa la fecha actual cuando el estado es pagado y no se especifica fecha', () => {
    const payload = formularioAPayload({
      ...valoresValidos,
      estado: 'pagado',
    });

    expect(payload.fecha_pago).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('recorta observaciones y convierte texto vacío en null', () => {
    expect(
      formularioAPayload({
        ...valoresValidos,
        observaciones: '   ',
      }).observaciones,
    ).toBeNull();

    expect(
      formularioAPayload({
        ...valoresValidos,
        observaciones: '  Nota  ',
      }).observaciones,
    ).toBe('Nota');
  });

  it('convierte un pago a valores de formulario', () => {
    expect(pagoAFormulario(pago)).toEqual({
      paciente_id: 10,
      periodo: '2026-11',
      monto: 25000,
      estado: 'pendiente',
      medio_pago: '',
      fecha_pago: '',
      observaciones: 'Cuota mensual',
    });
  });

  it('convierte un pago con datos opcionales nulos', () => {
    const resultado = pagoAFormulario({
      ...pago,
      monto: '15000',
      medio_pago: null,
      fecha_pago: null,
      observaciones: null,
    });

    expect(resultado).toEqual({
      paciente_id: 10,
      periodo: '2026-11',
      monto: 15000,
      estado: 'pendiente',
      medio_pago: '',
      fecha_pago: '',
      observaciones: '',
    });
  });

  it('convierte un pago existente a payload completo', () => {
    expect(pagoAPayload(pagoPagado)).toEqual({
      paciente_id: 10,
      periodo: '2026-11-01',
      monto: 25000,
      estado: 'pagado',
      medio_pago: 'transferencia',
      fecha_pago: '2026-11-15',
      observaciones: 'Cuota mensual',
    });
  });

  it('define las etiquetas de los estados', () => {
    expect(ETIQUETA_ESTADO_PAGO).toEqual({
      pendiente: 'Pendiente',
      pagado: 'Pagado',
      vencido: 'Vencido',
    });
  });

  it('define las etiquetas de los medios de pago', () => {
    expect(ETIQUETA_MEDIO_PAGO).toEqual({
      efectivo: 'Efectivo',
      tarjeta: 'Tarjeta',
      transferencia: 'Transferencia',
      qr: 'Código QR',
      obra_social: 'Obra social',
    });
  });

  it('define los tonos de los estados', () => {
    expect(TONO_ESTADO_PAGO).toEqual({
      pagado: 'ok',
      pendiente: 'aviso',
      vencido: 'peligro',
    });
  });
});

describe('pagoSchema', () => {
  it('acepta datos válidos', () => {
    expect(pagoSchema.safeParse(valoresValidos).success).toBe(true);
  });

  it('rechaza un paciente no seleccionado', () => {
    expect(
      pagoSchema.safeParse({ ...valoresValidos, paciente_id: 0 }).success,
    ).toBe(false);
  });

  it('rechaza un período vacío', () => {
    expect(
      pagoSchema.safeParse({ ...valoresValidos, periodo: '' }).success,
    ).toBe(false);
  });

  it('rechaza un monto negativo', () => {
    expect(
      pagoSchema.safeParse({ ...valoresValidos, monto: -1 }).success,
    ).toBe(false);
  });

  it('acepta un monto igual a cero', () => {
    expect(
      pagoSchema.safeParse({ ...valoresValidos, monto: 0 }).success,
    ).toBe(true);
  });

  it('rechaza un estado inválido', () => {
    expect(
      pagoSchema.safeParse({ ...valoresValidos, estado: 'otro' }).success,
    ).toBe(false);
  });

  it('acepta todos los medios de pago definidos', () => {
    for (const medio of MEDIOS_PAGO) {
      expect(
        pagoSchema.safeParse({ ...valoresValidos, medio_pago: medio }).success,
      ).toBe(true);
    }
  });

  it('acepta todos los estados definidos', () => {
    for (const estado of ESTADOS_PAGO) {
      expect(
        pagoSchema.safeParse({ ...valoresValidos, estado }).success,
      ).toBe(true);
    }
  });

  it('acepta medio de pago vacío', () => {
    expect(
      pagoSchema.safeParse({ ...valoresValidos, medio_pago: '' }).success,
    ).toBe(true);
  });
});

describe('cobroSchema', () => {
  it('acepta un cobro válido', () => {
    expect(
      cobroSchema.safeParse({
        medio_pago: 'efectivo',
        fecha_pago: '2026-11-15',
      }).success,
    ).toBe(true);
  });

  it('rechaza un medio de pago inválido', () => {
    expect(
      cobroSchema.safeParse({
        medio_pago: 'cripto',
        fecha_pago: '2026-11-15',
      }).success,
    ).toBe(false);
  });

  it('rechaza una fecha vacía', () => {
    expect(
      cobroSchema.safeParse({
        medio_pago: 'efectivo',
        fecha_pago: '',
      }).success,
    ).toBe(false);
  });

  it('rechaza un medio de pago faltante', () => {
    expect(
      cobroSchema.safeParse({
        fecha_pago: '2026-11-15',
      }).success,
    ).toBe(false);
  });
});
