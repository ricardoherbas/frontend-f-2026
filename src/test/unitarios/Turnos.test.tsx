import React, {
  forwardRef,
  type ComponentPropsWithoutRef,
  type ForwardedRef,
  type ReactNode,
} from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import type {
  Turno,
  DatosCrearTurno,
  DatosActualizarTurno,
} from '@/features/turnos/interfaces/turno.interface';
import type {
  FiltrosTurnos,
  RespuestaTurnosPaginada,
} from '@/features/turnos/services/turno.service';
import type { Columna } from '@/shared/components/DataTable';

type OpcionesMutacion = {
  onSuccess?: () => void;
};

const mocks = vi.hoisted(() => ({
  rol: 'administrador',
  listarPaginado: vi.fn(),
  turno: vi.fn(),
  eliminarMutate: vi.fn(),
  crearMutate: vi.fn(),
  actualizarMutate: vi.fn(),
  respuesta: null as RespuestaTurnosPaginada | null,
  detalle: null as Turno | null,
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

vi.mock('@/features/turnos/hooks/useTurnos', () => ({
  useTurnosPaginado: mocks.listarPaginado,
  useTurno: mocks.turno,
  useEliminarTurno: () => ({
    mutate: mocks.eliminarMutate,
    isPending: false,
  }),
  useCrearTurno: () => ({
    mutate: mocks.crearMutate,
    isPending: false,
  }),
  useActualizarTurno: () => ({
    mutate: mocks.actualizarMutate,
    isPending: false,
  }),
}));

vi.mock('@/shared/components/PageHeader', () => ({
  PageHeader: ({
    titulo,
    descripcion,
    accion,
  }: {
    titulo: string;
    descripcion?: string;
    accion?: ReactNode;
  }) => (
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
    cargando: boolean;
    error: unknown;
    vacio: boolean;
    textoVacio: string;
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
    filas: Turno[];
    columnas: Columna<Turno>[];
    acciones?: (fila: Turno) => ReactNode;
  }) => (
    <table>
      <thead>
        <tr>
          {columnas.map((columna) => (
            <th key={columna.titulo}>{columna.titulo}</th>
          ))}
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody>
        {filas.map((fila) => (
          <tr key={fila.id}>
            {columnas.map((columna) => (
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
  Badge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

vi.mock('@/shared/components/ui/Button', () => ({
  Button: ({
    children,
    onClick,
    disabled,
    type = 'button',
  }: {
    children: ReactNode;
    onClick?: () => void;
    disabled?: boolean;
    type?: 'button' | 'submit' | 'reset';
  }) => (
    <button type={type} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
}));

vi.mock('@/shared/components/BotonExportar', () => ({
  BotonExportar: ({
    ruta,
    deshabilitado,
  }: {
    ruta: string;
    deshabilitado?: boolean;
  }) => (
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
  FormSelect: forwardRef<
    HTMLSelectElement,
    {
      etiqueta: string;
      error?: string;
      children: ReactNode;
    } & ComponentPropsWithoutRef<'select'>
  >(function FormSelectMock(
    { etiqueta, error, children, ...props },
    ref: ForwardedRef<HTMLSelectElement>,
  ) {
    return (
      <label>
        {etiqueta}
        <select ref={ref} {...props}>
          {children}
        </select>
        {error && <span role="alert">{error}</span>}
      </label>
    );
  }),
  FormField: forwardRef<
    HTMLInputElement,
    {
      etiqueta: string;
      error?: string;
      ayuda?: string;
    } & ComponentPropsWithoutRef<'input'>
  >(function FormFieldMock(
    { etiqueta, error, ayuda, ...props },
    ref: ForwardedRef<HTMLInputElement>,
  ) {
    return (
      <label>
        {etiqueta}
        <input ref={ref} {...props} />
        {ayuda && <small>{ayuda}</small>}
        {error && <span role="alert">{error}</span>}
      </label>
    );
  }),
}));

import TurnosPage from '@/features/turnos/pages/TurnosPage';
import TurnoDetallePage from '@/features/turnos/pages/TurnoDetallePage';
import { TurnoForm } from '@/features/turnos/components/TurnoForm';
import { TurnoFormModal } from '@/features/turnos/components/TurnoFormModal';
import {
  hhmm,
  etiquetaTurno,
  turnoAFormulario,
  formularioAPayload,
} from '@/features/turnos/adapters/turno.adapter';
import { turnoSchema } from '@/features/turnos/validators/turno.validator';

const turno: Turno = {
  id: 1,
  dia_semana: 'lunes',
  hora_inicio: '08:00:00',
  hora_fin: '16:00:00',
  activo: true,
  creado_en: '2026-11-20T10:00:00.000Z',
};

const turnoInactivo: Turno = {
  ...turno,
  id: 2,
  dia_semana: 'martes',
  hora_inicio: '09:00:00',
  hora_fin: '17:00:00',
  activo: false,
};

const datosValidos = {
  dia_semana: 'lunes' as const,
  hora_inicio: '08:00',
  hora_fin: '16:00',
  activo: true,
};

function crearRespuesta(
  datos: Turno[] = [turno],
  total = datos.length,
  totalPaginas = 1,
) {
  return {
    datos,
    paginacion: {
      total,
      pagina: 1,
      limite: 10,
      totalPaginas,
    },
  };
}

function renderListado(rol = 'administrador') {
  mocks.rol = rol;

  return render(
    <MemoryRouter initialEntries={['/turnos']}>
      <Routes>
        <Route path="/turnos" element={<TurnosPage />} />
        <Route path="/turnos/:id" element={<TurnoDetallePage />} />
      </Routes>
    </MemoryRouter>,
  );
}

function renderDetalle(id = '1', rol = 'administrador') {
  mocks.rol = rol;

  return render(
    <MemoryRouter initialEntries={[`/turnos/${id}`]}>
      <Routes>
        <Route path="/turnos/:id" element={<TurnoDetallePage />} />
        <Route path="/turnos" element={<TurnosPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

function renderFormulario(
  props: Partial<React.ComponentProps<typeof TurnoForm>> = {},
) {
  return render(
    <TurnoForm
      onEnviar={vi.fn()}
      onCancelar={vi.fn()}
      {...props}
    />,
  );
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();

  mocks.rol = 'administrador';
  mocks.respuesta = crearRespuesta();
  mocks.detalle = turno;

  mocks.listarPaginado.mockImplementation((filtros: FiltrosTurnos) => ({
    data: mocks.respuesta,
    filtros,
    isLoading: false,
    error: null,
  }));

  mocks.turno.mockImplementation(() => ({
    data: mocks.detalle,
    isLoading: false,
    error: null,
  }));

  mocks.eliminarMutate.mockImplementation((_id: number, opciones: OpcionesMutacion) => {
    opciones?.onSuccess?.();
  });

  mocks.crearMutate.mockImplementation((_datos: DatosCrearTurno, opciones: OpcionesMutacion) => {
    opciones?.onSuccess?.();
  });

  mocks.actualizarMutate.mockImplementation(
    (
      _datos: { id: number; datos: DatosActualizarTurno },
      opciones: OpcionesMutacion,
    ) => {
      opciones?.onSuccess?.();
    },
  );
});

describe('TurnosPage', () => {
  it('muestra el encabezado del listado', () => {
    renderListado();

    expect(
      screen.getByRole('heading', { name: 'Turnos' }),
    ).toBeInTheDocument();
  });

  it('muestra la descripción del listado', () => {
    renderListado();

    expect(
      screen.getByText('Franjas horarias de atención.'),
    ).toBeInTheDocument();
  });

  it('muestra el botón de nuevo turno al administrador', () => {
    renderListado('administrador');

    expect(
      screen.getByRole('button', { name: 'Nuevo turno' }),
    ).toBeInTheDocument();
  });

  it('muestra el botón de nuevo turno a secretaria', () => {
    renderListado('secretaria');

    expect(
      screen.getByRole('button', { name: 'Nuevo turno' }),
    ).toBeInTheDocument();
  });

  it('no permite crear turnos a cuidadora ni familiar', () => {
    for (const rol of ['cuidadora', 'familiar']) {
      const { unmount } = renderListado(rol);

      expect(
        screen.queryByRole('button', { name: 'Nuevo turno' }),
      ).not.toBeInTheDocument();

      unmount();
    }
  });

  it('muestra los datos del turno', () => {
    renderListado();

    expect(screen.getByRole('table').querySelector('tbody')).toHaveTextContent('lunes');
    expect(screen.getByText('08:00')).toBeInTheDocument();
    expect(screen.getByText('16:00')).toBeInTheDocument();
    expect(screen.getByText('Activo')).toBeInTheDocument();
  });

  it('muestra los turnos inactivos', () => {
    mocks.respuesta = crearRespuesta([turnoInactivo]);

    renderListado();

    expect(screen.getByRole('table').querySelector('tbody')).toHaveTextContent('martes');
    expect(screen.getByText('Inactivo')).toBeInTheDocument();
  });

  it('muestra el total de turnos encontrados', () => {
    mocks.respuesta = crearRespuesta([turno], 15, 2);

    renderListado();

    expect(screen.getByText(/Se encontraron 15 turnos/)).toBeInTheDocument();
  });

  it('muestra el texto singular cuando hay un solo turno', () => {
    renderListado();

    expect(screen.getByText(/Se encontraron 1 turno\./)).toBeInTheDocument();
  });

  it('muestra el estado vacío cuando no hay turnos', () => {
    mocks.respuesta = crearRespuesta([], 0, 0);

    renderListado();

    expect(
      screen.getByText('Todavía no hay turnos cargados.'),
    ).toBeInTheDocument();
  });

  it('muestra un mensaje vacío cuando hay filtros aplicados', async () => {
    const user = userEvent.setup();

    mocks.respuesta = crearRespuesta([], 0, 0);

    renderListado();

    await user.type(
      screen.getByLabelText('Buscar por día u horario'),
      'viernes',
    );

    expect(
      screen.getByText(
        'No hay turnos que coincidan con los filtros aplicados.',
      ),
    ).toBeInTheDocument();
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
        sortBy: 'hora_inicio',
        order: 'ASC',
      }),
    );
  });

  it('aplica la búsqueda por día u horario', async () => {
    const user = userEvent.setup();

    renderListado();

    await user.type(
      screen.getByLabelText('Buscar por día u horario'),
      'lunes',
    );

    expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
      expect.objectContaining({
        search: 'lunes',
        page: 1,
      }),
    );
  });

  it('aplica el filtro por día de la semana', async () => {
    const user = userEvent.setup();

    renderListado();

    await user.selectOptions(
      screen.getByLabelText('Día de la semana'),
      'martes',
    );

    expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
      expect.objectContaining({
        dia_semana: 'martes',
        page: 1,
      }),
    );
  });

  it('aplica el filtro de turnos activos', async () => {
    const user = userEvent.setup();

    renderListado();

    await user.selectOptions(
      screen.getByLabelText('Estado'),
      'true',
    );

    expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
      expect.objectContaining({
        activo: true,
        page: 1,
      }),
    );
  });

  it('aplica el filtro de turnos inactivos', async () => {
    const user = userEvent.setup();

    renderListado();

    await user.selectOptions(
      screen.getByLabelText('Estado'),
      'false',
    );

    expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
      expect.objectContaining({
        activo: false,
      }),
    );
  });

  it('muestra la paginación cuando hay más de una página', () => {
    mocks.respuesta = crearRespuesta([turno], 15, 2);

    renderListado();

    expect(screen.getByText('Página 1 de 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled();
  });

  it('avanza a la página siguiente', async () => {
    const user = userEvent.setup();

    mocks.respuesta = crearRespuesta([turno], 15, 2);

    renderListado();

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2 }),
    );
  });

  it('permite abrir el formulario de alta', async () => {
    const user = userEvent.setup();

    renderListado();

    await user.click(screen.getByRole('button', { name: 'Nuevo turno' }));

    expect(
      screen.getByRole('dialog', { name: 'Nuevo turno' }),
    ).toBeInTheDocument();
  });

  it('permite abrir el formulario de edición', async () => {
    const user = userEvent.setup();

    renderListado();

    await user.click(screen.getByRole('button', { name: 'Editar' }));

    expect(
      screen.getByRole('dialog', { name: 'Editar turno' }),
    ).toBeInTheDocument();

    expect(screen.getByRole('dialog').querySelector('select[name="dia_semana"]')).toHaveValue('lunes');
  });

  it('permite navegar a la ficha del turno', async () => {
    const user = userEvent.setup();

    renderListado();

    await user.click(screen.getByRole('button', { name: 'Ver ficha' }));

    expect(
      screen.getByRole('heading', { name: 'Ficha de turno' }),
    ).toBeInTheDocument();
  });

  it('muestra acciones de edición a secretaria', () => {
    renderListado('secretaria');

    expect(screen.getByRole('button', { name: 'Editar' })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Eliminar' }),
    ).not.toBeInTheDocument();
  });

  it('muestra acciones de edición y eliminación al administrador', () => {
    renderListado('administrador');

    expect(screen.getByRole('button', { name: 'Editar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Eliminar' })).toBeInTheDocument();
  });

  it('no muestra acciones de edición ni eliminación a cuidadora', () => {
    renderListado('cuidadora');

    expect(
      screen.queryByRole('button', { name: 'Editar' }),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole('button', { name: 'Eliminar' }),
    ).not.toBeInTheDocument();
  });

  it('no muestra acciones de edición ni eliminación a familiar', () => {
    renderListado('familiar');

    expect(
      screen.queryByRole('button', { name: 'Editar' }),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole('button', { name: 'Eliminar' }),
    ).not.toBeInTheDocument();
  });

  it('permite cancelar la eliminación', async () => {
    const user = userEvent.setup();

    renderListado();

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(mocks.eliminarMutate).not.toHaveBeenCalled();
    expect(
      screen.queryByRole('dialog', { name: 'Eliminar turno' }),
    ).not.toBeInTheDocument();
  });

  it('solicita confirmación antes de eliminar un turno', async () => {
    const user = userEvent.setup();

    renderListado();

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));

    expect(
      screen.getByRole('dialog', { name: 'Eliminar turno' }),
    ).toBeInTheDocument();

    expect(
      screen.getByText(/¿Eliminar el turno lunes 08:00–16:00/),
    ).toBeInTheDocument();
  });

  it('elimina el turno confirmado', async () => {
    const user = userEvent.setup();

    renderListado();

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));
    await user.click(
      screen.getByRole('button', { name: 'Confirmar eliminación' }),
    );

    expect(mocks.eliminarMutate).toHaveBeenCalledWith(
      turno.id,
      expect.objectContaining({
        onSuccess: expect.any(Function),
        onError: expect.any(Function),
      }),
    );
  });

  it('habilita la exportación cuando hay turnos', () => {
    renderListado();

    expect(
      screen.getByRole('button', { name: 'Exportar turnos' }),
    ).toBeEnabled();
  });

  it('deshabilita la exportación cuando no hay turnos', () => {
    mocks.respuesta = crearRespuesta([], 0, 0);

    renderListado();

    expect(
      screen.getByRole('button', { name: 'Exportar turnos' }),
    ).toBeDisabled();
  });

  it('deshabilita la impresión cuando no hay turnos', () => {
    mocks.respuesta = crearRespuesta([], 0, 0);

    renderListado();

    expect(
      screen.getByRole('button', { name: 'Imprimir / guardar PDF' }),
    ).toBeDisabled();
  });

  it('abre el reporte para imprimir cuando se solicita', async () => {
    const user = userEvent.setup();

    const ventana = {
      document: {
        write: vi.fn(),
        close: vi.fn(),
      },
      focus: vi.fn(),
      print: vi.fn(),
    };

    vi.spyOn(window, 'open').mockReturnValue(ventana as unknown as Window);

    renderListado();

    await user.click(
      screen.getByRole('button', { name: 'Imprimir / guardar PDF' }),
    );

    expect(window.open).toHaveBeenCalled();
    expect(ventana.document.write).toHaveBeenCalled();
    expect(ventana.document.close).toHaveBeenCalled();
    expect(ventana.focus).toHaveBeenCalled();
    expect(ventana.print).toHaveBeenCalled();
  });

  it('avisa cuando el navegador bloquea la ventana del reporte', async () => {
    const user = userEvent.setup();

    vi.spyOn(window, 'open').mockReturnValue(null);
    const alerta = vi.spyOn(window, 'alert').mockImplementation(() => {});

    renderListado();

    await user.click(
      screen.getByRole('button', { name: 'Imprimir / guardar PDF' }),
    );

    expect(alerta).toHaveBeenCalledWith(
      expect.stringContaining('El navegador bloqueó la ventana del reporte'),
    );
  });
});

describe('TurnoDetallePage', () => {
  it('muestra el encabezado de la ficha', () => {
    renderDetalle();

    expect(
      screen.getByRole('heading', { name: 'Ficha de turno' }),
    ).toBeInTheDocument();
  });

  it('muestra los datos del turno', () => {
    renderDetalle();

    expect(screen.getByText('lunes')).toBeInTheDocument();
    expect(screen.getByText('08:00')).toBeInTheDocument();
    expect(screen.getByText('16:00')).toBeInTheDocument();
    expect(screen.getByText('Activo')).toBeInTheDocument();
  });

  it('muestra el estado inactivo', () => {
    mocks.detalle = turnoInactivo;

    renderDetalle();

    expect(screen.getByText('Inactivo')).toBeInTheDocument();
  });

  it('muestra la fecha de creación', () => {
    renderDetalle();

    expect(screen.getByText('Fecha de creación')).toBeInTheDocument();
  });

  it('muestra un mensaje cuando el turno no existe', () => {
    mocks.detalle = null;

    renderDetalle();

    expect(
      screen.getByText('No se encontró el turno solicitado.'),
    ).toBeInTheDocument();
  });

  it('muestra el estado de carga', () => {
    mocks.turno.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    });

    renderDetalle();

    expect(screen.getByText('Cargando...')).toBeInTheDocument();
  });

  it('muestra un error cuando falla la consulta del turno', () => {
    mocks.turno.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('Error'),
    });

    renderDetalle();

    expect(screen.getByRole('alert')).toHaveTextContent('Error al cargar');
  });

  it('rechaza un identificador inválido', () => {
    renderDetalle('abc');

    expect(screen.getByRole('alert')).toHaveTextContent('Error al cargar');
    expect(mocks.turno).toHaveBeenCalledWith(NaN);
  });

  it('permite volver al listado', async () => {
    const user = userEvent.setup();

    renderDetalle();

    await user.click(screen.getByRole('button', { name: 'Volver al listado' }));

    expect(
      screen.getByRole('heading', { name: 'Turnos' }),
    ).toBeInTheDocument();
  });
});

describe('TurnoForm', () => {
  it('muestra los campos del formulario', () => {
    renderFormulario();

    expect(screen.getByLabelText('Día de la semana')).toBeInTheDocument();
    expect(screen.getByLabelText('Hora de inicio')).toBeInTheDocument();
    expect(screen.getByLabelText('Hora de fin')).toBeInTheDocument();
    expect(screen.getByLabelText('Turno activo')).toBeInTheDocument();
  });

  it('marca el turno como activo por defecto', () => {
    renderFormulario();

    expect(screen.getByLabelText('Turno activo')).toBeChecked();
  });

  it('permite completar y enviar el formulario', async () => {
    const user = userEvent.setup();
    const onEnviar = vi.fn();

    renderFormulario({ onEnviar });

    await user.selectOptions(
      screen.getByLabelText('Día de la semana'),
      'lunes',
    );
    await user.type(screen.getByLabelText('Hora de inicio'), '08:00');
    await user.type(screen.getByLabelText('Hora de fin'), '16:00');

    await user.click(screen.getByRole('button', { name: 'Guardar turno' }));

    await waitFor(() => {
      expect(onEnviar.mock.calls[0][0]).toEqual(datosValidos);
    });
  });

  it('permite desactivar el turno', async () => {
    const user = userEvent.setup();
    const onEnviar = vi.fn();

    renderFormulario({ onEnviar });

    await user.selectOptions(
      screen.getByLabelText('Día de la semana'),
      'lunes',
    );
    await user.type(screen.getByLabelText('Hora de inicio'), '08:00');
    await user.type(screen.getByLabelText('Hora de fin'), '16:00');
    await user.click(screen.getByLabelText('Turno activo'));

    await user.click(screen.getByRole('button', { name: 'Guardar turno' }));

    await waitFor(() => {
      expect(onEnviar.mock.calls[0][0]).toEqual({
        ...datosValidos,
        activo: false,
      });
    });
  });

  it('muestra errores cuando se envía vacío', async () => {
    const user = userEvent.setup();

    renderFormulario();

    await user.click(screen.getByRole('button', { name: 'Guardar turno' }));

    expect(await screen.findAllByRole('alert')).not.toHaveLength(0);
  });

  it('muestra el error cuando la hora de fin es anterior al inicio', async () => {
    const user = userEvent.setup();

    renderFormulario();

    await user.selectOptions(
      screen.getByLabelText('Día de la semana'),
      'lunes',
    );
    await user.type(screen.getByLabelText('Hora de inicio'), '16:00');
    await user.type(screen.getByLabelText('Hora de fin'), '08:00');

    await user.click(screen.getByRole('button', { name: 'Guardar turno' }));

    expect(
      await screen.findByText(
        'La hora de fin debe ser posterior a la de inicio',
      ),
    ).toBeInTheDocument();
  });

  it('muestra el error cuando la hora de fin es igual al inicio', async () => {
    const user = userEvent.setup();

    renderFormulario();

    await user.selectOptions(
      screen.getByLabelText('Día de la semana'),
      'lunes',
    );
    await user.type(screen.getByLabelText('Hora de inicio'), '08:00');
    await user.type(screen.getByLabelText('Hora de fin'), '08:00');

    await user.click(screen.getByRole('button', { name: 'Guardar turno' }));

    expect(
      await screen.findByText(
        'La hora de fin debe ser posterior a la de inicio',
      ),
    ).toBeInTheDocument();
  });

  it('muestra un error de API cuando se proporciona', () => {
    renderFormulario({ error: 'No se pudo guardar el turno.' });

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent('No se pudo guardar el turno.');
  });

  it('deshabilita el botón mientras se guarda', () => {
    renderFormulario({ enviando: true });

    expect(
      screen.getByRole('button', { name: 'Guardando…' }),
    ).toBeDisabled();
  });

  it('permite cancelar el formulario', async () => {
    const user = userEvent.setup();
    const onCancelar = vi.fn();

    renderFormulario({ onCancelar });

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onCancelar).toHaveBeenCalledTimes(1);
  });
});

describe('TurnoFormModal', () => {
  it('muestra el modal de creación', () => {
    render(
      <TurnoFormModal abierto turno={null} onCerrar={vi.fn()} />,
    );

    expect(
      screen.getByRole('dialog', { name: 'Nuevo turno' }),
    ).toBeInTheDocument();
  });

  it('no muestra el modal cuando está cerrado', () => {
    render(
      <TurnoFormModal abierto={false} turno={null} onCerrar={vi.fn()} />,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('muestra los valores iniciales al editar', () => {
    render(
      <TurnoFormModal abierto turno={turno} onCerrar={vi.fn()} />,
    );

    expect(screen.getByLabelText('Día de la semana')).toHaveValue('lunes');
    expect(screen.getByLabelText('Hora de inicio')).toHaveValue('08:00');
    expect(screen.getByLabelText('Hora de fin')).toHaveValue('16:00');
  });

  it('crea un turno al enviar el formulario', async () => {
    const user = userEvent.setup();
    const onCerrar = vi.fn();

    render(
      <TurnoFormModal abierto turno={null} onCerrar={onCerrar} />,
    );

    await user.selectOptions(
      screen.getByLabelText('Día de la semana'),
      'lunes',
    );
    await user.type(screen.getByLabelText('Hora de inicio'), '08:00');
    await user.type(screen.getByLabelText('Hora de fin'), '16:00');

    await user.click(screen.getByRole('button', { name: 'Guardar turno' }));

    await waitFor(() => {
      expect(mocks.crearMutate).toHaveBeenCalledWith(
        datosValidos,
        expect.objectContaining({
          onSuccess: expect.any(Function),
          onError: expect.any(Function),
        }),
      );
    });

    expect(onCerrar).toHaveBeenCalled();
  });

  it('actualiza un turno al editarlo', async () => {
    const user = userEvent.setup();

    render(
      <TurnoFormModal abierto turno={turno} onCerrar={vi.fn()} />,
    );

    await user.clear(screen.getByLabelText('Hora de inicio'));
    await user.type(screen.getByLabelText('Hora de inicio'), '09:00');

    await user.click(screen.getByRole('button', { name: 'Guardar turno' }));

    await waitFor(() => {
      expect(mocks.actualizarMutate).toHaveBeenCalledWith(
        {
          id: turno.id,
          datos: {
            ...datosValidos,
            hora_inicio: '09:00',
          },
        },
        expect.objectContaining({
          onSuccess: expect.any(Function),
          onError: expect.any(Function),
        }),
      );
    });
  });

  it('permite cerrar el modal', async () => {
    const user = userEvent.setup();
    const onCerrar = vi.fn();

    render(
      <TurnoFormModal abierto turno={null} onCerrar={onCerrar} />,
    );

    await user.click(screen.getByRole('button', { name: 'Cerrar modal' }));

    expect(onCerrar).toHaveBeenCalledTimes(1);
  });
});

describe('Adaptadores de turnos', () => {
  it('convierte una hora completa a formato HH:MM', () => {
    expect(hhmm('08:30:00')).toBe('08:30');
  });

  it('genera la etiqueta del turno', () => {
    expect(etiquetaTurno(turno)).toBe('lunes 08:00–16:00');
  });

  it('convierte un turno a valores de formulario', () => {
    expect(turnoAFormulario(turno)).toEqual({
      dia_semana: 'lunes',
      hora_inicio: '08:00',
      hora_fin: '16:00',
      activo: true,
    });
  });

  it('convierte los valores del formulario a payload', () => {
    expect(formularioAPayload(datosValidos)).toEqual(datosValidos);
  });
});

describe('turnoSchema', () => {
  it('acepta datos válidos', () => {
    expect(turnoSchema.safeParse(datosValidos).success).toBe(true);
  });

  it('rechaza un día inválido', () => {
    const resultado = turnoSchema.safeParse({
      ...datosValidos,
      dia_semana: 'día inválido',
    });

    expect(resultado.success).toBe(false);
  });

  it('rechaza una hora de inicio con formato incorrecto', () => {
    const resultado = turnoSchema.safeParse({
      ...datosValidos,
      hora_inicio: 'ocho',
    });

    expect(resultado.success).toBe(false);
  });

  it('rechaza una hora de fin con formato incorrecto', () => {
    const resultado = turnoSchema.safeParse({
      ...datosValidos,
      hora_fin: 'dieciséis',
    });

    expect(resultado.success).toBe(false);
  });

  it('rechaza una hora de fin anterior al inicio', () => {
    const resultado = turnoSchema.safeParse({
      ...datosValidos,
      hora_inicio: '16:00',
      hora_fin: '08:00',
    });

    expect(resultado.success).toBe(false);
  });

  it('rechaza una hora de fin igual al inicio', () => {
    const resultado = turnoSchema.safeParse({
      ...datosValidos,
      hora_inicio: '08:00',
      hora_fin: '08:00',
    });

    expect(resultado.success).toBe(false);
  });

  it('acepta horarios con segundos', () => {
    const resultado = turnoSchema.safeParse({
      ...datosValidos,
      hora_inicio: '08:00:00',
      hora_fin: '16:00:00',
    });

    expect(resultado.success).toBe(true);
  });
});
