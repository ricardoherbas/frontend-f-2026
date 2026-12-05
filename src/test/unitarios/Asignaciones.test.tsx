import React, { forwardRef, type ComponentPropsWithoutRef, type ForwardedRef } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const mocks = vi.hoisted(() => ({
  rol: 'administrador',
  nombres: {
    paciente: vi.fn(() => 'Pérez, Juan'),
    cuidadora: vi.fn(() => 'Gómez, Ana'),
  },
  listarPaginado: vi.fn(),
  eliminarMutate: vi.fn(),
  asignacion: vi.fn(),
  crearMutate: vi.fn(),
  actualizarMutate: vi.fn(),
  turnos: vi.fn(),
  pacientes: vi.fn(),
  cuidadoras: vi.fn(),
  respuesta: null as RespuestaAsignacionesPaginada | null,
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

vi.mock('@/features/asignaciones/hooks/useAsignaciones', () => ({
  useAsignacionesPaginadas: mocks.listarPaginado,
  useAsignacion: mocks.asignacion,
  useEliminarAsignacion: () => ({
    mutate: mocks.eliminarMutate,
    isPending: false,
  }),
  useCrearAsignacion: () => ({
    mutate: mocks.crearMutate,
    isPending: false,
  }),
  useActualizarAsignacion: () => ({
    mutate: mocks.actualizarMutate,
    isPending: false,
  }),
}));

vi.mock('@/features/asignaciones/hooks/useNombres', () => ({
  useNombres: () => mocks.nombres,
  useCuidadorasLista: mocks.cuidadoras,
}));

vi.mock('@/features/turnos/hooks/useTurnos', () => ({
  useTurnos: mocks.turnos,
}));

vi.mock('@/features/pacientes/hooks/usePacientes', () => ({
  usePacientes: mocks.pacientes,
}));

vi.mock('@/shared/components/PageHeader', () => ({
  PageHeader: ({
    titulo,
    descripcion,
    accion,
  }: {
    titulo: string;
    descripcion?: string;
    accion?: React.ReactNode;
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
    cargando?: boolean;
    error?: unknown;
    vacio?: boolean;
    textoVacio?: string;
    children: React.ReactNode;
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
    filas: Asignacion[];
    columnas: Columna<Asignacion>[];
    acciones?: (fila: Asignacion) => React.ReactNode;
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
  Badge: ({ children }: { children: React.ReactNode }) => (
    <span className="badge">{children}</span>
  ),
}));

vi.mock('@/shared/components/ui/Button', () => ({
  Button: ({
    children,
    onClick,
    disabled,
    type = 'button',
  }: {
    children?: React.ReactNode;
    onClick?: React.MouseEventHandler<HTMLButtonElement>;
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
    filtros: Record<string, unknown>;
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
    children: React.ReactNode;
    onCerrar: () => void;
  }) =>
    abierto ? (
      <div role="dialog" aria-label={titulo}>
        <button onClick={onCerrar}>Cerrar modal</button>
        {children}
      </div>
    ) : null,
}));

type FormSelectProps = ComponentPropsWithoutRef<'select'> & {
  etiqueta: string;
  error?: string;
  ayuda?: string;
  children: React.ReactNode;
};

type FormFieldProps = ComponentPropsWithoutRef<'input'> & {
  etiqueta: string;
  error?: string;
  ayuda?: string;
};

vi.mock('@/shared/components/FormField', () => ({
  FormSelect: forwardRef<HTMLSelectElement, FormSelectProps>(
    function FormSelectMock(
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
    },
  ),
  FormField: forwardRef<HTMLInputElement, FormFieldProps>(
    function FormFieldMock(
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
    },
  ),
}));

import AsignacionesPage from '@/features/asignaciones/pages/AsignacionesPage';
import AsignacionDetallePage from '@/features/asignaciones/pages/AsignacionDetallePage';
import { AsignacionForm } from '@/features/asignaciones/components/AsignacionForm';
import { AsignacionFormModal } from '@/features/asignaciones/components/AsignacionFormModal';
import {
  asignacionAFormulario,
  formularioAPayload,
  nombrePersona,
  etiquetaAsignacion,
} from '@/features/asignaciones/adapters/asignacion.adapter';
import { asignacionSchema } from '@/features/asignaciones/validators/asignacion.validator';
import type { Asignacion } from '@/features/asignaciones/interfaces/asignacion.interface';
import type {
  FiltrosAsignaciones,
  RespuestaAsignacionesPaginada,
} from '@/features/asignaciones/services/asignacion.service';
import type { Columna } from '@/shared/components/DataTable';
import type { Turno } from '@/features/turnos/interfaces/turno.interface';
import type { Paciente } from '@/features/pacientes/interfaces/paciente.interface';
import type { Cuidadora } from '@/features/cuidadoras/interfaces/cuidadora.interface';

const turno: Turno = {
  id: 3,
  dia_semana: 'lunes',
  hora_inicio: '08:00',
  hora_fin: '16:00',
  activo: true,
  creado_en: '2026-01-01',
};

const paciente: Paciente = {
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
    telefono: '11111111',
  },
};

const cuidadora: Cuidadora = {
  id: 20,
  persona_id: 200,
  persona: {
    id: 200,
    nombre: 'Ana',
    apellido: 'Gómez',
    dni: '87654321',
    fecha_nacimiento: null,
    telefono: '22222222',
  },
};

const asignacion: Asignacion = {
  id: 1,
  turno_id: 3,
  cuidador_id: 20,
  paciente_id: 10,
  activo: true,
  creado_en: '2026-11-20T10:00:00.000Z',
  turno,
  paciente: {
    id: 10,
    persona: {
      nombre: 'Juan',
      apellido: 'Pérez',
      dni: '12345678',
      telefono: '11111111',
    },
  },
  cuidadora: {
    id: 20,
    persona: {
      nombre: 'Ana',
      apellido: 'Gómez',
      dni: '87654321',
      telefono: '22222222',
    },
  },
};

const asignacionInactiva = {
  ...asignacion,
  id: 2,
  activo: false,
};

const datosValidos = {
  turno_id: 3,
  cuidador_id: 20,
  paciente_id: 10,
  activo: true,
};

const opciones = {
  turnos: [turno],
  pacientes: [paciente],
  cuidadoras: [cuidadora],
};

function crearRespuesta(
  datos: Asignacion[] = [asignacion],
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
    <MemoryRouter initialEntries={['/asignaciones']}>
      <Routes>
        <Route path="/asignaciones" element={<AsignacionesPage />} />
        <Route
          path="/asignaciones/:id"
          element={<AsignacionDetallePage />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

function renderDetalle(id = '1', rol = 'administrador') {
  mocks.rol = rol;

  return render(
    <MemoryRouter initialEntries={[`/asignaciones/${id}`]}>
      <Routes>
        <Route
          path="/asignaciones/:id"
          element={<AsignacionDetallePage />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

function renderFormulario(
  props: Partial<React.ComponentProps<typeof AsignacionForm>> = {},
) {
  return render(
    <AsignacionForm
      opciones={opciones}
      onEnviar={vi.fn()}
      onCancelar={vi.fn()}
      {...props}
    />,
  );
}

beforeEach(() => {
  vi.clearAllMocks();

  mocks.rol = 'administrador';
  mocks.respuesta = crearRespuesta();

  mocks.listarPaginado.mockImplementation((filtros: FiltrosAsignaciones) => {
    return {
      data: mocks.respuesta,
      filtros,
      isLoading: false,
      error: null,
    };
  });

  mocks.asignacion.mockReturnValue({
    data: asignacion,
    isLoading: false,
    error: null,
  });

  mocks.turnos.mockReturnValue({
    data: [turno],
    isLoading: false,
    error: null,
  });

  mocks.pacientes.mockReturnValue({
    data: [paciente],
    isLoading: false,
    error: null,
  });

  mocks.cuidadoras.mockReturnValue({
    data: [cuidadora],
    isLoading: false,
    error: null,
  });
});

describe('AsignacionesPage', () => {
  it('muestra el encabezado del listado', () => {
    renderListado();

    expect(
      screen.getByRole('heading', { name: 'Asignaciones' }),
    ).toBeInTheDocument();
  });

  it('muestra el botón de nueva asignación al administrador', () => {
    renderListado('administrador');

    expect(
      screen.getByRole('button', { name: 'Nueva asignación' }),
    ).toBeInTheDocument();
  });

  it('muestra el botón de nueva asignación a secretaria', () => {
    renderListado('secretaria');

    expect(
      screen.getByRole('button', { name: 'Nueva asignación' }),
    ).toBeInTheDocument();
  });

  it('no permite crear asignaciones a cuidadora ni familiar', () => {
    for (const rol of ['cuidadora', 'familiar']) {
      const { unmount } = renderListado(rol);

      expect(
        screen.queryByRole('button', { name: 'Nueva asignación' }),
      ).not.toBeInTheDocument();

      unmount();
    }
  });

  it('muestra los datos de la asignación', () => {
    renderListado();

    expect(screen.getByText('Pérez, Juan')).toBeInTheDocument();
    expect(screen.getByText('Gómez, Ana')).toBeInTheDocument();
    expect(screen.getByText('Activa')).toBeInTheDocument();
  });

  it('muestra el estado inactivo', () => {
    mocks.respuesta = crearRespuesta([asignacionInactiva]);

    renderListado();

    expect(screen.getByText('Inactiva')).toBeInTheDocument();
  });

  it('muestra el total de asignaciones', () => {
    mocks.respuesta = crearRespuesta([asignacion], 15, 2);

    renderListado();

    expect(screen.getByText('15')).toBeInTheDocument();
    expect(
      screen.getByText(
        (_, elemento) =>
          elemento?.tagName === 'P' &&
          elemento.textContent?.replace(/\s+/g, ' ').trim() ===
            'Se encontraron 15 asignaciones.',
      ),
    ).toBeInTheDocument();
  });

  it('inicializa la consulta con la primera página y límite 10', () => {
    renderListado();

    expect(mocks.listarPaginado).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 1,
        limit: 10,
      }),
    );
  });

  it('permite buscar por nombre', async () => {
    const user = userEvent.setup();

    renderListado();

    await user.type(
      screen.getByPlaceholderText('Nombre, apellido o DNI...'),
      'Juan',
    );

    expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
      expect.objectContaining({
        search: 'Juan',
        page: 1,
      }),
    );
  });

  it('permite filtrar asignaciones activas', async () => {
    const user = userEvent.setup();

    renderListado();

    await user.selectOptions(screen.getByLabelText('Estado'), 'true');

    expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
      expect.objectContaining({ activo: true }),
    );
  });

  it('permite filtrar asignaciones inactivas', async () => {
    const user = userEvent.setup();

    renderListado();

    await user.selectOptions(screen.getByLabelText('Estado'), 'false');

    expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
      expect.objectContaining({ activo: false }),
    );
  });

  it('envía activo undefined cuando se seleccionan todos los estados', () => {
    renderListado();

    expect(mocks.listarPaginado).toHaveBeenCalledWith(
      expect.objectContaining({ activo: undefined }),
    );
  });

  it('permite ver la ficha de una asignación', async () => {
    const user = userEvent.setup();

    renderListado();

    await user.click(screen.getByRole('button', { name: 'Ver ficha' }));

    expect(
      screen.getByRole('heading', { name: 'Ficha de asignación' }),
    ).toBeInTheDocument();
  });

  it('permite editar al administrador', () => {
    renderListado('administrador');

    expect(
      screen.getByRole('button', { name: 'Editar' }),
    ).toBeInTheDocument();
  });

  it('permite editar a secretaria', () => {
    renderListado('secretaria');

    expect(
      screen.getByRole('button', { name: 'Editar' }),
    ).toBeInTheDocument();
  });

  it('no permite editar a cuidadora ni familiar', () => {
    for (const rol of ['cuidadora', 'familiar']) {
      const { unmount } = renderListado(rol);

      expect(
        screen.queryByRole('button', { name: 'Editar' }),
      ).not.toBeInTheDocument();

      unmount();
    }
  });

  it('permite eliminar al administrador', () => {
    renderListado('administrador');

    expect(
      screen.getByRole('button', { name: 'Eliminar' }),
    ).toBeInTheDocument();
  });

  it('no permite eliminar a secretaria', () => {
    renderListado('secretaria');

    expect(
      screen.queryByRole('button', { name: 'Eliminar' }),
    ).not.toBeInTheDocument();
  });

  it('no permite eliminar a cuidadora ni familiar', () => {
    for (const rol of ['cuidadora', 'familiar']) {
      const { unmount } = renderListado(rol);

      expect(
        screen.queryByRole('button', { name: 'Eliminar' }),
      ).not.toBeInTheDocument();

      unmount();
    }
  });

  it('abre la confirmación antes de eliminar', async () => {
    const user = userEvent.setup();

    renderListado();

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));

    expect(
      screen.getByRole('dialog', { name: 'Eliminar asignación' }),
    ).toBeInTheDocument();

    expect(mocks.eliminarMutate).not.toHaveBeenCalled();
  });

  it('permite cancelar la eliminación', async () => {
    const user = userEvent.setup();

    renderListado();

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(
      screen.queryByRole('dialog', { name: 'Eliminar asignación' }),
    ).not.toBeInTheDocument();

    expect(mocks.eliminarMutate).not.toHaveBeenCalled();
  });

  it('elimina la asignación al confirmar', async () => {
    const user = userEvent.setup();

    renderListado();

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));
    await user.click(
      screen.getByRole('button', { name: 'Confirmar eliminación' }),
    );

    expect(mocks.eliminarMutate).toHaveBeenCalledWith(
      asignacion.id,
      expect.objectContaining({
        onSuccess: expect.any(Function),
        onError: expect.any(Function),
      }),
    );
  });

  it('cierra la confirmación cuando la eliminación finaliza correctamente', async () => {
    const user = userEvent.setup();

    mocks.eliminarMutate.mockImplementationOnce((_id, opciones) => {
      opciones.onSuccess();
    });

    renderListado();

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));
    await user.click(
      screen.getByRole('button', { name: 'Confirmar eliminación' }),
    );

    expect(
      screen.queryByRole('dialog', { name: 'Eliminar asignación' }),
    ).not.toBeInTheDocument();
  });

  it('muestra el error cuando falla la eliminación', async () => {
    const user = userEvent.setup();

    mocks.eliminarMutate.mockImplementationOnce((_id, opciones) => {
      opciones.onError(new Error('No se pudo eliminar la asignación'));
    });

    renderListado();

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));
    await user.click(
      screen.getByRole('button', { name: 'Confirmar eliminación' }),
    );

    expect(
      await screen.findByText('No se pudo eliminar la asignación'),
    ).toBeInTheDocument();
  });

  it('muestra la paginación cuando hay resultados', () => {
    mocks.respuesta = crearRespuesta([asignacion], 11, 2);

    renderListado();

    expect(screen.getByText(/Página 1 de 2/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled();
  });

  it('permite avanzar a la página siguiente', async () => {
    const user = userEvent.setup();

    mocks.respuesta = crearRespuesta([asignacion], 11, 2);

    renderListado();

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2 }),
    );
  });

  it('permite volver a la página anterior', async () => {
    const user = userEvent.setup();

    mocks.respuesta = crearRespuesta([asignacion], 11, 2);

    renderListado();

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    await user.click(screen.getByRole('button', { name: 'Anterior' }));

    expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1 }),
    );
  });

  it('muestra el mensaje cuando no hay asignaciones', () => {
    mocks.respuesta = crearRespuesta([], 0);

    renderListado();

    expect(
      screen.getByText(
        'No se encontraron asignaciones con los filtros indicados.',
      ),
    ).toBeInTheDocument();
  });

  it('permite imprimir el listado', async () => {
    const user = userEvent.setup();

    const ventana = {
      document: {
        write: vi.fn(),
        close: vi.fn(),
      },
      focus: vi.fn(),
      print: vi.fn(),
    };

    const abrirVentana = vi
      .spyOn(window, 'open')
      .mockReturnValue(ventana as unknown as Window);

    renderListado();

    await user.click(screen.getByRole('button', { name: 'Imprimir / PDF' }));

    expect(abrirVentana).toHaveBeenCalledWith(
      '',
      '_blank',
      'width=1000,height=700',
    );
    expect(ventana.document.write).toHaveBeenCalledWith(
      expect.stringContaining('Reporte de asignaciones'),
    );
    expect(ventana.document.write).toHaveBeenCalledWith(
      expect.stringContaining('Pérez, Juan'),
    );
    expect(ventana.document.close).toHaveBeenCalled();
    expect(ventana.focus).toHaveBeenCalled();
    expect(ventana.print).toHaveBeenCalled();

    abrirVentana.mockRestore();
  });

  it('no intenta imprimir si no se puede abrir la ventana', async () => {
    const user = userEvent.setup();

    vi.spyOn(window, 'open').mockReturnValue(null);

    renderListado();

    await user.click(screen.getByRole('button', { name: 'Imprimir / PDF' }));

    expect(window.open).toHaveBeenCalled();
  });

  it('deshabilita la exportación si no hay registros', () => {
    mocks.respuesta = crearRespuesta([], 0);

    renderListado();

    expect(
      screen.getByRole('button', { name: 'Exportar asignaciones' }),
    ).toBeDisabled();
  });
});

describe('AsignacionDetallePage', () => {
  it('muestra el encabezado de la ficha', () => {
    renderDetalle();

    expect(
      screen.getByRole('heading', { name: 'Ficha de asignación' }),
    ).toBeInTheDocument();
  });

  it('consulta la asignación usando el identificador de la ruta', () => {
    renderDetalle('15');

    expect(mocks.asignacion).toHaveBeenCalledWith(15);
  });

  it('muestra los datos de la asignación', () => {
    renderDetalle();

    expect(screen.getByText('Pérez, Juan')).toBeInTheDocument();
    expect(screen.getByText('Gómez, Ana')).toBeInTheDocument();
    expect(screen.getByText('12345678')).toBeInTheDocument();
    expect(screen.getByText('87654321')).toBeInTheDocument();
    expect(screen.getByText('11111111')).toBeInTheDocument();
    expect(screen.getByText('22222222')).toBeInTheDocument();
  });

  it('muestra el estado activo', () => {
    renderDetalle();

    expect(screen.getByText('Activa')).toBeInTheDocument();
  });

  it('muestra el estado inactivo', () => {
    mocks.asignacion.mockReturnValue({
      data: asignacionInactiva,
      isLoading: false,
      error: null,
    });

    renderDetalle();

    expect(screen.getByText('Inactiva')).toBeInTheDocument();
  });

  it('permite editar al administrador', () => {
    renderDetalle('1', 'administrador');

    expect(
      screen.getByRole('button', { name: 'Editar' }),
    ).toBeInTheDocument();
  });

  it('permite editar a secretaria', () => {
    renderDetalle('1', 'secretaria');

    expect(
      screen.getByRole('button', { name: 'Editar' }),
    ).toBeInTheDocument();
  });

  it('no permite editar a cuidadora ni familiar', () => {
    for (const rol of ['cuidadora', 'familiar']) {
      const { unmount } = renderDetalle('1', rol);

      expect(
        screen.queryByRole('button', { name: 'Editar' }),
      ).not.toBeInTheDocument();

      unmount();
    }
  });

  it('permite volver al listado', () => {
    renderDetalle();

    expect(
      screen.getByRole('button', { name: 'Volver al listado' }),
    ).toBeInTheDocument();
  });

  it('muestra un mensaje para un identificador inválido', () => {
    renderDetalle('abc');

    expect(
      screen.getByText('El identificador de la asignación no es válido.'),
    ).toBeInTheDocument();

    expect(mocks.asignacion).toHaveBeenCalledWith(NaN);
  });

  it('muestra un mensaje para un identificador cero', () => {
    renderDetalle('0');

    expect(
      screen.getByText('El identificador de la asignación no es válido.'),
    ).toBeInTheDocument();
  });

  it('muestra el mensaje cuando la asignación no existe', () => {
    mocks.asignacion.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: null,
    });

    renderDetalle();

    expect(
      screen.getByText('No se encontró la asignación.'),
    ).toBeInTheDocument();
  });

  it('muestra valores alternativos cuando faltan las personas relacionadas', () => {
    mocks.asignacion.mockReturnValue({
      data: {
        ...asignacion,
        paciente: undefined,
        cuidadora: undefined,
        turno: undefined,
      },
      isLoading: false,
      error: null,
    });

    renderDetalle();

    expect(screen.getByText('Paciente #10')).toBeInTheDocument();
    expect(screen.getByText('Cuidadora #20')).toBeInTheDocument();
    expect(screen.getByText('Turno #3')).toBeInTheDocument();
  });

  it('abre el modal de edición', async () => {
    const user = userEvent.setup();

    renderDetalle();

    await user.click(screen.getByRole('button', { name: 'Editar' }));

    expect(
      screen.getByRole('dialog', { name: 'Editar asignación' }),
    ).toBeInTheDocument();
  });
});

describe('AsignacionForm', () => {
  it('muestra los campos del formulario', () => {
    renderFormulario();

    expect(screen.getByLabelText('Paciente')).toBeInTheDocument();
    expect(screen.getByLabelText('Cuidadora')).toBeInTheDocument();
    expect(screen.getByLabelText('Turno')).toBeInTheDocument();
    expect(screen.getByLabelText('Asignación activa')).toBeInTheDocument();
  });

  it('muestra las opciones de pacientes', () => {
    renderFormulario();

    expect(
      screen.getByRole('option', { name: 'Pérez, Juan' }),
    ).toBeInTheDocument();
  });

  it('muestra las opciones de cuidadoras', () => {
    renderFormulario();

    expect(
      screen.getByRole('option', { name: 'Gómez, Ana' }),
    ).toBeInTheDocument();
  });

  it('muestra las opciones de turnos', () => {
    renderFormulario();

    expect(
      screen.getByRole('option', { name: /lunes/i }),
    ).toBeInTheDocument();
  });

  it('muestra el campo manual de ID si no se pudo cargar la lista de cuidadoras', () => {
    renderFormulario({
      opciones: { ...opciones, cuidadoras: null },
    });

    expect(
      screen.getByRole('spinbutton', { name: /ID de la cuidadora/ }),
    ).toBeInTheDocument();

    expect(
      screen.getByText(/No se pudo cargar la lista de cuidadoras/),
    ).toBeInTheDocument();
  });

  it('no muestra el campo manual de cuidadora cuando hay opciones', () => {
    renderFormulario();

    expect(
      screen.queryByLabelText('ID de la cuidadora'),
    ).not.toBeInTheDocument();
  });

  it('permite modificar el estado activo', async () => {
    const user = userEvent.setup();

    renderFormulario();

    const checkbox = screen.getByLabelText('Asignación activa');

    expect(checkbox).toBeChecked();

    await user.click(checkbox);

    expect(checkbox).not.toBeChecked();
  });

  it('envía los datos válidos del formulario', async () => {
    const user = userEvent.setup();
    const onEnviar = vi.fn();

    renderFormulario({ onEnviar });

    await user.selectOptions(screen.getByLabelText('Paciente'), '10');
    await user.selectOptions(screen.getByLabelText('Cuidadora'), '20');
    await user.selectOptions(screen.getByLabelText('Turno'), '3');

    await user.click(
      screen.getByRole('button', { name: 'Guardar asignación' }),
    );

    await waitFor(() => {
      expect(onEnviar).toHaveBeenCalledWith(datosValidos, expect.anything());
    });
  });

  it('permite enviar el ID de cuidadora ingresado manualmente', async () => {
    const user = userEvent.setup();
    const onEnviar = vi.fn();

    renderFormulario({
      opciones: { ...opciones, cuidadoras: null },
      onEnviar,
    });

    await user.selectOptions(screen.getByLabelText('Paciente'), '10');
    await user.clear(screen.getByRole('spinbutton', { name: /ID de la cuidadora/ }));
    await user.type(screen.getByRole('spinbutton', { name: /ID de la cuidadora/ }), '20');
    await user.selectOptions(screen.getByLabelText('Turno'), '3');

    await user.click(
      screen.getByRole('button', { name: 'Guardar asignación' }),
    );

    await waitFor(() => {
      expect(onEnviar).toHaveBeenCalledWith(datosValidos, expect.anything());
    });
  });

  it('muestra errores cuando faltan los datos obligatorios', async () => {
    const user = userEvent.setup();

    renderFormulario();

    await user.click(
      screen.getByRole('button', { name: 'Guardar asignación' }),
    );

    const errores = await screen.findAllByRole('alert');

    expect(errores).toHaveLength(3);
    expect(errores.map((error) => error.textContent)).toEqual([
      'Elegí un paciente',
      'Elegí una cuidadora',
      'Elegí un turno',
    ]);
  });

  it('deshabilita el botón mientras se está enviando', () => {
    renderFormulario({ enviando: true });

    expect(
      screen.getByRole('button', { name: 'Guardando…' }),
    ).toBeDisabled();
  });

  it('muestra un error recibido por props', () => {
    renderFormulario({ error: 'No se pudo guardar la asignación' });

    expect(
      screen.getByRole('alert', {
        name: '',
      }),
    ).toHaveTextContent('No se pudo guardar la asignación');
  });

  it('permite cancelar el formulario', async () => {
    const user = userEvent.setup();
    const onCancelar = vi.fn();

    renderFormulario({ onCancelar });

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onCancelar).toHaveBeenCalledTimes(1);
  });
});

describe('AsignacionFormModal', () => {
  it('muestra el modal de nueva asignación', () => {
    render(
      <AsignacionFormModal
        abierto
        asignacion={null}
        onCerrar={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('dialog', { name: 'Nueva asignación' }),
    ).toBeInTheDocument();
  });

  it('no muestra el modal cuando está cerrado', () => {
    render(
      <AsignacionFormModal
        abierto={false}
        asignacion={null}
        onCerrar={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole('dialog', { name: 'Nueva asignación' }),
    ).not.toBeInTheDocument();
  });

  it('muestra el formulario cuando las opciones están cargadas', () => {
    render(
      <AsignacionFormModal
        abierto
        asignacion={null}
        onCerrar={vi.fn()}
      />,
    );

    expect(screen.getByLabelText('Paciente')).toBeInTheDocument();
    expect(screen.getByLabelText('Cuidadora')).toBeInTheDocument();
    expect(screen.getByLabelText('Turno')).toBeInTheDocument();
  });

  it('muestra el estado de carga mientras llegan las opciones', () => {
    mocks.turnos.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    });

    render(
      <AsignacionFormModal
        abierto
        asignacion={null}
        onCerrar={vi.fn()}
      />,
    );

    expect(screen.getByText('Cargando...')).toBeInTheDocument();
  });

  it('no bloquea el formulario si falla la carga de cuidadoras', () => {
    mocks.cuidadoras.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('No autorizado'),
    });

    render(
      <AsignacionFormModal
        abierto
        asignacion={null}
        onCerrar={vi.fn()}
      />,
    );

    expect(screen.getByRole('spinbutton', { name: /ID de la cuidadora/ })).toBeInTheDocument();
  });

  it('muestra el título de edición cuando recibe una asignación', () => {
    render(
      <AsignacionFormModal
        abierto
        asignacion={asignacion}
        onCerrar={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('dialog', { name: 'Editar asignación' }),
    ).toBeInTheDocument();
  });

  it('carga los valores iniciales al editar', () => {
    render(
      <AsignacionFormModal
        abierto
        asignacion={asignacion}
        onCerrar={vi.fn()}
      />,
    );

    expect(screen.getByLabelText('Paciente')).toHaveValue('10');
    expect(screen.getByLabelText('Cuidadora')).toHaveValue('20');
    expect(screen.getByLabelText('Turno')).toHaveValue('3');
    expect(screen.getByLabelText('Asignación activa')).toBeChecked();
  });

  it('crea una asignación con los datos del formulario', async () => {
    const user = userEvent.setup();

    render(
      <AsignacionFormModal
        abierto
        asignacion={null}
        onCerrar={vi.fn()}
      />,
    );

    await user.selectOptions(screen.getByLabelText('Paciente'), '10');
    await user.selectOptions(screen.getByLabelText('Cuidadora'), '20');
    await user.selectOptions(screen.getByLabelText('Turno'), '3');

    await user.click(
      screen.getByRole('button', { name: 'Guardar asignación' }),
    );

    await waitFor(() => {
      expect(mocks.crearMutate).toHaveBeenCalledWith(
        datosValidos,
        expect.objectContaining({
          onSuccess: expect.any(Function),
          onError: expect.any(Function),
        }),
      );
    });
  });

  it('actualiza una asignación existente', async () => {
    const user = userEvent.setup();

    render(
      <AsignacionFormModal
        abierto
        asignacion={asignacion}
        onCerrar={vi.fn()}
      />,
    );

    await user.click(
      screen.getByRole('button', { name: 'Guardar asignación' }),
    );

    await waitFor(() => {
      expect(mocks.actualizarMutate).toHaveBeenCalledWith(
        {
          id: asignacion.id,
          datos: datosValidos,
        },
        expect.objectContaining({
          onSuccess: expect.any(Function),
          onError: expect.any(Function),
        }),
      );
    });
  });

  it('cierra el modal al ejecutar onSuccess', async () => {
    const user = userEvent.setup();
    const onCerrar = vi.fn();

    mocks.crearMutate.mockImplementationOnce((_datos, opciones) => {
      opciones.onSuccess();
    });

    render(
      <AsignacionFormModal
        abierto
        asignacion={null}
        onCerrar={onCerrar}
      />,
    );

    await user.selectOptions(screen.getByLabelText('Paciente'), '10');
    await user.selectOptions(screen.getByLabelText('Cuidadora'), '20');
    await user.selectOptions(screen.getByLabelText('Turno'), '3');
    await user.click(
      screen.getByRole('button', { name: 'Guardar asignación' }),
    );

    await waitFor(() => {
      expect(onCerrar).toHaveBeenCalled();
    });
  });

  it('muestra el error devuelto por la API', async () => {
    const user = userEvent.setup();

    mocks.crearMutate.mockImplementationOnce((_datos, opciones) => {
      opciones.onError(new Error('No se pudo crear la asignación'));
    });

    render(
      <AsignacionFormModal
        abierto
        asignacion={null}
        onCerrar={vi.fn()}
      />,
    );

    await user.selectOptions(screen.getByLabelText('Paciente'), '10');
    await user.selectOptions(screen.getByLabelText('Cuidadora'), '20');
    await user.selectOptions(screen.getByLabelText('Turno'), '3');
    await user.click(
      screen.getByRole('button', { name: 'Guardar asignación' }),
    );

    expect(
      await screen.findByText('No se pudo crear la asignación'),
    ).toBeInTheDocument();
  });

  it('permite cerrar el modal', async () => {
    const user = userEvent.setup();
    const onCerrar = vi.fn();

    render(
      <AsignacionFormModal
        abierto
        asignacion={null}
        onCerrar={onCerrar}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Cerrar modal' }));

    expect(onCerrar).toHaveBeenCalledTimes(1);
  });
});

describe('asignacionSchema', () => {
  it('acepta datos válidos', () => {
    expect(asignacionSchema.safeParse(datosValidos).success).toBe(true);
  });

  it('rechaza un turno igual a cero', () => {
    const resultado = asignacionSchema.safeParse({
      ...datosValidos,
      turno_id: 0,
    });

    expect(resultado.success).toBe(false);
  });

  it('rechaza un turno negativo', () => {
    const resultado = asignacionSchema.safeParse({
      ...datosValidos,
      turno_id: -1,
    });

    expect(resultado.success).toBe(false);
  });

  it('rechaza un turno decimal', () => {
    const resultado = asignacionSchema.safeParse({
      ...datosValidos,
      turno_id: 1.5,
    });

    expect(resultado.success).toBe(false);
  });

  it('rechaza una cuidadora igual a cero', () => {
    const resultado = asignacionSchema.safeParse({
      ...datosValidos,
      cuidador_id: 0,
    });

    expect(resultado.success).toBe(false);
  });

  it('rechaza un paciente igual a cero', () => {
    const resultado = asignacionSchema.safeParse({
      ...datosValidos,
      paciente_id: 0,
    });

    expect(resultado.success).toBe(false);
  });

  it('rechaza un estado que no sea booleano', () => {
    const resultado = asignacionSchema.safeParse({
      ...datosValidos,
      activo: 'true',
    });

    expect(resultado.success).toBe(false);
  });
});

describe('adaptadores de asignaciones', () => {
  it('obtiene el nombre de una persona', () => {
    expect(
      nombrePersona({ nombre: 'Juan', apellido: 'Pérez' }),
    ).toBe('Pérez, Juan');
  });

  it('devuelve null si no hay persona', () => {
    expect(nombrePersona(undefined)).toBeNull();
    expect(nombrePersona(null)).toBeNull();
  });

  it('convierte una asignación a valores de formulario', () => {
    expect(asignacionAFormulario(asignacion)).toEqual(datosValidos);
  });

  it('convierte los valores del formulario a payload', () => {
    expect(formularioAPayload(datosValidos)).toEqual(datosValidos);
  });

  it('construye la etiqueta de una asignación', () => {
    const etiqueta = etiquetaAsignacion(asignacion, mocks.nombres);

    expect(etiqueta).toContain('Pérez, Juan');
    expect(etiqueta).toContain('Gómez, Ana');
    expect(etiqueta).toContain('lunes');
  });

  it('usa el identificador del turno cuando no viene el turno relacionado', () => {
    const etiqueta = etiquetaAsignacion(
      { ...asignacion, turno: undefined },
      mocks.nombres,
    );

    expect(etiqueta).toContain('Turno #3');
  });
});
