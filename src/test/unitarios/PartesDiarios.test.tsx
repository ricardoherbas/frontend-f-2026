import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

import PartesDiariosPage from '@/features/partes-diarios/pages/PartesDiariosPage';
import ParteDiarioDetallePage from '@/features/partes-diarios/pages/ParteDiarioDetallePage';
import ParteDiarioFormPage from '@/features/partes-diarios/pages/ParteDiarioFormPage';
import { ParteDiarioForm } from '@/features/partes-diarios/components/ParteDiarioForm';
import {
  formularioAPayload,
  hoy,
  parteAFormulario,
} from '@/features/partes-diarios/adapters/parteDiario.adapter';
import { parteDiarioSchema } from '@/features/partes-diarios/validators/parteDiario.validator';
import type { ParteDiario } from '@/features/partes-diarios/interfaces/parteDiario.interface';

const mocks = vi.hoisted(() => ({
  rol: 'administrador' as string | null,
  usePartesDiariosPaginado: vi.fn(),
  useEliminarParteDiario: vi.fn(),
  useParteDiario: vi.fn(),
  useAsignaciones: vi.fn(),
  useNombres: vi.fn(),
  crearMutate: vi.fn(),
  actualizarMutate: vi.fn(),
  eliminarMutate: vi.fn(),
}));

vi.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({ rol: mocks.rol }),
}));

vi.mock('@/features/partes-diarios/hooks/usePartesDiarios', () => ({
  usePartesDiarios: vi.fn(),
  usePartesDiariosPaginado: mocks.usePartesDiariosPaginado,
  useParteDiario: mocks.useParteDiario,
  useEliminarParteDiario: mocks.useEliminarParteDiario,
  useCrearParteDiario: () => ({
    mutate: mocks.crearMutate,
    isPending: false,
  }),
  useActualizarParteDiario: () => ({
    mutate: mocks.actualizarMutate,
    isPending: false,
  }),
}));

vi.mock('@/features/asignaciones/hooks/useAsignaciones', () => ({
  useAsignaciones: mocks.useAsignaciones,
}));

vi.mock('@/features/asignaciones/hooks/useNombres', () => ({
  useNombres: mocks.useNombres,
}));

vi.mock('@/features/asignaciones/adapters/asignacion.adapter', () => ({
  etiquetaAsignacion: (asignacion: { id: number }) =>
    `Asignación ${asignacion.id}`,
}));

vi.mock('@/shared/components/BotonExportar', () => ({
  BotonExportar: () => <button type="button">Exportar</button>,
}));

const personaPaciente = {
  nombre: 'Ana',
  apellido: 'Pérez',
};

const personaCuidadora = {
  nombre: 'Laura',
  apellido: 'Gómez',
};

const parteEjemplo: ParteDiario = {
  id: 15,
  asignacion_id: 8,
  fecha: '2026-12-03',
  animo: 'Bueno',
  alimentacion: 'Almorzó bien',
  descanso: 'Durmió ocho horas',
  higiene: 'Correcta',
  novedades: 'Realizó una caminata',
  observaciones: 'Sin inconvenientes',
  creado_en: '2026-12-03T12:00:00.000Z',
  asignacion: {
    id: 8,
    paciente_id: 4,
    cuidador_id: 6,
    paciente: {
      id: 4,
      persona: personaPaciente,
    },
    cuidadora: {
      id: 6,
      persona: personaCuidadora,
    },
  } as ParteDiario['asignacion'],
};

const respuestaPaginada = {
  datos: [parteEjemplo],
  paginacion: {
    total: 1,
    totalPaginas: 1,
    pagina: 1,
    limite: 10,
  },
};

const asignacionesEjemplo = [
  {
    id: 8,
    activo: true,
    paciente_id: 4,
    cuidador_id: 6,
  },
  {
    id: 9,
    activo: false,
    paciente_id: 5,
    cuidador_id: 7,
  },
];

function renderConRouter(
  ui: ReactNode,
  rutaInicial = '/partes-diarios',
) {
  return render(
    <MemoryRouter initialEntries={[rutaInicial]}>
      {ui}
    </MemoryRouter>,
  );
}

function UbicacionActual() {
  const location = useLocation();
  return <span data-testid="ubicacion">{location.pathname}</span>;
}

function renderFormularioPage(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/partes-diarios/nuevo" element={<ParteDiarioFormPage />} />
        <Route
          path="/partes-diarios/:id/editar"
          element={<ParteDiarioFormPage />}
        />
        <Route
          path="/partes-diarios"
          element={
            <>
              <span>Página del listado</span>
              <UbicacionActual />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

function configurarListado(
  opciones: {
    datos?: ParteDiario[];
    isLoading?: boolean;
    error?: unknown;
    paginacion?: typeof respuestaPaginada.paginacion;
  } = {},
) {
  mocks.usePartesDiariosPaginado.mockReturnValue({
    data: {
      datos: opciones.datos ?? [parteEjemplo],
      paginacion: opciones.paginacion ?? respuestaPaginada.paginacion,
    },
    isLoading: opciones.isLoading ?? false,
    error: opciones.error,
  });
}

function configurarFormulario() {
  mocks.useParteDiario.mockReturnValue({
    data: undefined,
    isLoading: false,
    error: null,
  });

  mocks.useAsignaciones.mockReturnValue({
    data: asignacionesEjemplo,
    isLoading: false,
    error: null,
  });

  mocks.useNombres.mockReturnValue({
    paciente: () => 'Pérez, Ana',
    cuidadora: () => 'Gómez, Laura',
  });
}

beforeEach(() => {
  vi.clearAllMocks();

  mocks.rol = 'administrador';

  mocks.useNombres.mockReturnValue({
    paciente: () => 'Pérez, Ana',
    cuidadora: () => 'Gómez, Laura',
  });

  configurarListado();

  mocks.useEliminarParteDiario.mockReturnValue({
    mutate: mocks.eliminarMutate,
    isPending: false,
  });

  configurarFormulario();
});

describe('PartesDiariosPage', () => {
  it('muestra el encabezado y la descripción', () => {
    renderConRouter(<PartesDiariosPage />);

    expect(
      screen.getByRole('heading', { name: 'Partes diarios' }),
    ).toBeInTheDocument();

    expect(
      screen.getByText('Registro diario de cada paciente.'),
    ).toBeInTheDocument();
  });

  it('muestra el botón para crear un parte a los roles habilitados', () => {
    mocks.rol = 'administrador';

    renderConRouter(<PartesDiariosPage />);

    expect(
      screen.getByRole('link', { name: 'Nuevo parte' }),
    ).toHaveAttribute('href', '/partes-diarios/nuevo');
  });

  it.each(['secretaria', 'cuidadora'])(
    'permite crear partes al rol %s',
    (rol) => {
      mocks.rol = rol;

      renderConRouter(<PartesDiariosPage />);

      expect(
        screen.getByRole('link', { name: 'Nuevo parte' }),
      ).toBeInTheDocument();
    },
  );

  it('no muestra la creación a familiares', () => {
    mocks.rol = 'familiar';

    renderConRouter(<PartesDiariosPage />);

    expect(
      screen.queryByRole('link', { name: 'Nuevo parte' }),
    ).not.toBeInTheDocument();
  });

  it('muestra los datos del parte diario', () => {
    renderConRouter(<PartesDiariosPage />);

    expect(screen.getByText('Pérez, Ana')).toBeInTheDocument();
    expect(screen.getByText('Gómez, Laura')).toBeInTheDocument();
    expect(screen.getByText('Bueno')).toBeInTheDocument();
    expect(
      screen.getByText('Realizó una caminata'),
    ).toBeInTheDocument();
  });

  it('muestra el estado de carga', () => {
    configurarListado({ isLoading: true });

    renderConRouter(<PartesDiariosPage />);

    expect(screen.getByRole('status')).toHaveTextContent('Cargando');
  });

  it('muestra el estado vacío', () => {
    configurarListado({ datos: [] });

    renderConRouter(<PartesDiariosPage />);

    expect(screen.getByText('Sin resultados')).toBeInTheDocument();
    expect(
      screen.getByText(
        'No hay partes diarios para los filtros seleccionados.',
      ),
    ).toBeInTheDocument();
  });

  it('muestra un mensaje cuando falla la consulta', () => {
    configurarListado({ error: new Error('Error de conexión') });

    renderConRouter(<PartesDiariosPage />);

    expect(
      screen.getByText('No se pudo cargar la información'),
    ).toBeInTheDocument();
  });

  it('inicia la consulta con diez registros por página y orden descendente', () => {
    renderConRouter(<PartesDiariosPage />);

    expect(mocks.usePartesDiariosPaginado).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 1,
        limit: 10,
        sortBy: 'fecha',
        order: 'DESC',
      }),
    );
  });

  it('permite buscar en los datos del parte', async () => {
    const user = userEvent.setup();

    renderConRouter(<PartesDiariosPage />);

    await user.type(
      screen.getByLabelText('Buscar en los datos del parte diario'),
      'caminata',
    );

    await waitFor(
      () => {
        expect(mocks.usePartesDiariosPaginado).toHaveBeenLastCalledWith(
          expect.objectContaining({
            search: 'caminata',
            page: 1,
          }),
        );
      },
      { timeout: 1500 },
    );
  });

  it('permite filtrar por ánimo', async () => {
    const user = userEvent.setup();

    renderConRouter(<PartesDiariosPage />);

    await user.type(screen.getByLabelText('Ánimo'), 'Bueno');

    await waitFor(
      () => {
        expect(mocks.usePartesDiariosPaginado).toHaveBeenLastCalledWith(
          expect.objectContaining({
            animo: 'Bueno',
          }),
        );
      },
      { timeout: 1500 },
    );
  });

  it('permite filtrar por fechas', async () => {
    const user = userEvent.setup();

    renderConRouter(<PartesDiariosPage />);

    await user.type(screen.getByLabelText('Fecha desde'), '2026-12-01');
    await user.type(screen.getByLabelText('Fecha hasta'), '2026-12-10');

    await waitFor(() => {
      expect(mocks.usePartesDiariosPaginado).toHaveBeenLastCalledWith(
        expect.objectContaining({
          fechaDesde: '2026-12-01',
          fechaHasta: '2026-12-10',
        }),
      );
    });
  });

  it('limpia todos los filtros', async () => {
    const user = userEvent.setup();

    renderConRouter(<PartesDiariosPage />);

    await user.type(
      screen.getByLabelText('Buscar en los datos del parte diario'),
      'caminata',
    );

    await user.type(screen.getByLabelText('Ánimo'), 'Bueno');
    await user.type(screen.getByLabelText('Fecha desde'), '2026-12-01');

    await user.click(screen.getByRole('button', { name: 'Limpiar filtros' }));

    expect(
      screen.getByLabelText('Buscar en los datos del parte diario'),
    ).toHaveValue('');

    expect(screen.getByLabelText('Ánimo')).toHaveValue('');
    expect(screen.getByLabelText('Fecha desde')).toHaveValue('');
    expect(screen.getByLabelText('Fecha hasta')).toHaveValue('');
  });

  it('muestra los datos de paginación', () => {
    configurarListado({
      paginacion: {
        total: 25,
        totalPaginas: 3,
        pagina: 1,
        limite: 10,
      },
    });

    renderConRouter(<PartesDiariosPage />);

    expect(
      screen.getByText(/Mostrando 1 de 25 partes diarios/),
    ).toBeInTheDocument();

    expect(screen.getByText(/Página 1 de 3/)).toBeInTheDocument();
  });

  it('permite avanzar a la página siguiente', async () => {
    const user = userEvent.setup();

    configurarListado({
      paginacion: {
        total: 25,
        totalPaginas: 3,
        pagina: 1,
        limite: 10,
      },
    });

    renderConRouter(<PartesDiariosPage />);

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(mocks.usePartesDiariosPaginado).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2 }),
    );
  });

  it('deshabilita la navegación cuando está en la primera página', () => {
    configurarListado({
      paginacion: {
        total: 25,
        totalPaginas: 3,
        pagina: 1,
        limite: 10,
      },
    });

    renderConRouter(<PartesDiariosPage />);

    expect(
      screen.getByRole('button', { name: 'Anterior' }),
    ).toBeDisabled();
  });

  it('permite abrir la ficha del parte', () => {
    renderConRouter(<PartesDiariosPage />);

    expect(
      screen.getByRole('link', { name: 'Ver ficha' }),
    ).toHaveAttribute('href', '/partes-diarios/15');
  });

  it('permite editar a los roles habilitados', () => {
    mocks.rol = 'secretaria';

    renderConRouter(<PartesDiariosPage />);

    expect(
      screen.getByRole('link', { name: 'Editar' }),
    ).toHaveAttribute('href', '/partes-diarios/15/editar');
  });

  it('no permite editar a un familiar', () => {
    mocks.rol = 'familiar';

    renderConRouter(<PartesDiariosPage />);

    expect(
      screen.queryByRole('link', { name: 'Editar' }),
    ).not.toBeInTheDocument();
  });

  it('muestra la acción eliminar solamente al administrador', () => {
    mocks.rol = 'administrador';

    renderConRouter(<PartesDiariosPage />);

    expect(
      screen.getByRole('button', { name: 'Eliminar' }),
    ).toBeInTheDocument();
  });

  it.each(['secretaria', 'cuidadora', 'familiar'])(
    'no muestra eliminar al rol %s',
    (rol) => {
      mocks.rol = rol;

      renderConRouter(<PartesDiariosPage />);

      expect(
        screen.queryByRole('button', { name: 'Eliminar' }),
      ).not.toBeInTheDocument();
    },
  );

  it('abre el diálogo de confirmación al solicitar eliminar', async () => {
    const user = userEvent.setup();

    renderConRouter(<PartesDiariosPage />);

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));

    expect(
      screen.getByRole('dialog', { name: 'Eliminar parte diario' }),
    ).toBeInTheDocument();

    expect(
      screen.getByText(/¿Eliminar el/),
    ).toBeInTheDocument();
  });

  it('cancela la eliminación sin llamar al servicio', async () => {
    const user = userEvent.setup();

    renderConRouter(<PartesDiariosPage />);

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));

    const dialog = screen.getByRole('dialog');

    await user.click(
      within(dialog).getByRole('button', { name: 'Cancelar' }),
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mocks.eliminarMutate).not.toHaveBeenCalled();
  });

  it('confirma la eliminación del parte seleccionado', async () => {
    const user = userEvent.setup();

    mocks.eliminarMutate.mockImplementation(
      (_id: number, opciones: { onSuccess: () => void }) => {
        opciones.onSuccess();
      },
    );

    renderConRouter(<PartesDiariosPage />);

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));

    const dialog = screen.getByRole('dialog');

    await user.click(
      within(dialog).getByRole('button', { name: 'Eliminar' }),
    );

    expect(mocks.eliminarMutate).toHaveBeenCalledWith(
      15,
      expect.objectContaining({
        onSuccess: expect.any(Function),
        onError: expect.any(Function),
      }),
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('muestra el error cuando falla la eliminación', async () => {
    const user = userEvent.setup();

    mocks.eliminarMutate.mockImplementation(
      (_id: number, opciones: { onError: (error: Error) => void }) => {
        opciones.onError(new Error('No se pudo eliminar'));
      },
    );

    renderConRouter(<PartesDiariosPage />);

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));

    const dialog = screen.getByRole('dialog');

    await user.click(
      within(dialog).getByRole('button', { name: 'Eliminar' }),
    );

    expect(
      screen.getByText('No se pudo eliminar'),
    ).toBeInTheDocument();
  });

  it('deshabilita la impresión cuando no hay registros', () => {
    configurarListado({ datos: [] });

    renderConRouter(<PartesDiariosPage />);

    expect(
      screen.getByRole('button', { name: 'Imprimir / guardar PDF' }),
    ).toBeDisabled();
  });
});

describe('ParteDiarioDetallePage', () => {
  it('muestra la información completa del parte', () => {
    mocks.useParteDiario.mockReturnValue({
      data: parteEjemplo,
      isLoading: false,
      error: null,
    });

    renderConRouter(
      <Routes>
        <Route
          path="/partes-diarios/:id"
          element={<ParteDiarioDetallePage />}
        />
      </Routes>,
      '/partes-diarios/15',
    );

    expect(
      screen.getByRole('heading', { name: 'Ficha del parte diario' }),
    ).toBeInTheDocument();

    expect(screen.getByText('Pérez, Ana')).toBeInTheDocument();
    expect(screen.getByText('Gómez, Laura')).toBeInTheDocument();
    expect(screen.getByText('Bueno')).toBeInTheDocument();
    expect(screen.getByText('Almorzó bien')).toBeInTheDocument();
    expect(screen.getByText('Durmió ocho horas')).toBeInTheDocument();
    expect(screen.getByText('Correcta')).toBeInTheDocument();
    expect(screen.getByText('Realizó una caminata')).toBeInTheDocument();
    expect(screen.getByText('Sin inconvenientes')).toBeInTheDocument();
  });

  it('consulta el parte usando el identificador de la ruta', () => {
    mocks.useParteDiario.mockReturnValue({
      data: parteEjemplo,
      isLoading: false,
      error: null,
    });

    renderConRouter(
      <Routes>
        <Route
          path="/partes-diarios/:id"
          element={<ParteDiarioDetallePage />}
        />
      </Routes>,
      '/partes-diarios/15',
    );

    expect(mocks.useParteDiario).toHaveBeenCalledWith(15);
  });

  it('muestra el estado de carga', () => {
    mocks.useParteDiario.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    });

    renderConRouter(
      <Routes>
        <Route
          path="/partes-diarios/:id"
          element={<ParteDiarioDetallePage />}
        />
      </Routes>,
      '/partes-diarios/15',
    );

    expect(screen.getByRole('status')).toHaveTextContent('Cargando');
  });

  it('muestra un mensaje cuando el parte no existe', () => {
    mocks.useParteDiario.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: null,
    });

    renderConRouter(
      <Routes>
        <Route
          path="/partes-diarios/:id"
          element={<ParteDiarioDetallePage />}
        />
      </Routes>,
      '/partes-diarios/999',
    );

    expect(
      screen.getByText('No se encontró el parte diario.'),
    ).toBeInTheDocument();
  });

  it('permite editar a los roles habilitados', () => {
    mocks.rol = 'cuidadora';

    mocks.useParteDiario.mockReturnValue({
      data: parteEjemplo,
      isLoading: false,
      error: null,
    });

    renderConRouter(
      <Routes>
        <Route
          path="/partes-diarios/:id"
          element={<ParteDiarioDetallePage />}
        />
      </Routes>,
      '/partes-diarios/15',
    );

    expect(
      screen.getByRole('link', { name: 'Editar' }),
    ).toHaveAttribute('href', '/partes-diarios/15/editar');
  });

  it('no permite editar a un familiar', () => {
    mocks.rol = 'familiar';

    mocks.useParteDiario.mockReturnValue({
      data: parteEjemplo,
      isLoading: false,
      error: null,
    });

    renderConRouter(
      <Routes>
        <Route
          path="/partes-diarios/:id"
          element={<ParteDiarioDetallePage />}
        />
      </Routes>,
      '/partes-diarios/15',
    );

    expect(
      screen.queryByRole('link', { name: 'Editar' }),
    ).not.toBeInTheDocument();
  });

  it('permite volver al listado', () => {
    mocks.useParteDiario.mockReturnValue({
      data: parteEjemplo,
      isLoading: false,
      error: null,
    });

    renderConRouter(
      <Routes>
        <Route
          path="/partes-diarios/:id"
          element={<ParteDiarioDetallePage />}
        />
      </Routes>,
      '/partes-diarios/15',
    );

    expect(
      screen.getByRole('link', { name: 'Volver al listado' }),
    ).toHaveAttribute('href', '/partes-diarios');
  });

  it('muestra guiones cuando los campos opcionales son nulos', () => {
    mocks.useParteDiario.mockReturnValue({
      data: {
        ...parteEjemplo,
        animo: null,
        alimentacion: null,
        descanso: null,
        higiene: null,
        novedades: null,
        observaciones: null,
      },
      isLoading: false,
      error: null,
    });

    renderConRouter(
      <Routes>
        <Route
          path="/partes-diarios/:id"
          element={<ParteDiarioDetallePage />}
        />
      </Routes>,
      '/partes-diarios/15',
    );

    expect(screen.getAllByText('—')).toHaveLength(6);
  });
});

describe('ParteDiarioForm', () => {
  const asignaciones = [
    { id: 8, etiqueta: 'Ana Pérez · Laura Gómez' },
    { id: 9, etiqueta: 'Juan López · Marta Díaz' },
  ];

  it('muestra los campos del formulario', () => {
    render(
      <MemoryRouter>
        <ParteDiarioForm
          asignaciones={asignaciones}
          onEnviar={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText('Asignación')).toBeInTheDocument();
    expect(screen.getByLabelText('Fecha')).toBeInTheDocument();
    expect(screen.getByLabelText('Ánimo')).toBeInTheDocument();
    expect(screen.getByLabelText('Alimentación')).toBeInTheDocument();
    expect(screen.getByLabelText('Descanso')).toBeInTheDocument();
    expect(screen.getByLabelText('Higiene')).toBeInTheDocument();
    expect(screen.getByLabelText('Novedades')).toBeInTheDocument();
    expect(screen.getByLabelText('Observaciones')).toBeInTheDocument();
  });

  it('muestra las opciones de asignación recibidas', () => {
    render(
      <MemoryRouter>
        <ParteDiarioForm
          asignaciones={asignaciones}
          onEnviar={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('option', { name: 'Ana Pérez · Laura Gómez' }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole('option', { name: 'Juan López · Marta Díaz' }),
    ).toBeInTheDocument();
  });

  it('muestra errores si se envía sin asignación ni fecha', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ParteDiarioForm
          asignaciones={asignaciones}
          onEnviar={vi.fn()}
        />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Guardar parte' }));

    expect(await screen.findByText('Elegí una asignación')).toBeInTheDocument();
    expect(screen.getByText('Ingresá la fecha')).toBeInTheDocument();
  });

  it('envía los datos ingresados', async () => {
    const user = userEvent.setup();
    const onEnviar = vi.fn();

    render(
      <MemoryRouter>
        <ParteDiarioForm
          asignaciones={asignaciones}
          onEnviar={onEnviar}
        />
      </MemoryRouter>,
    );

    await user.selectOptions(screen.getByLabelText('Asignación'), '8');
    fireEvent.change(screen.getByLabelText('Fecha'), { target: { value: '2026-12-03' } });
    await user.type(screen.getByLabelText('Ánimo'), 'Bueno');
    await user.type(screen.getByLabelText('Alimentación'), 'Almorzó bien');
    await user.type(screen.getByLabelText('Novedades'), 'Caminata');

    await user.click(screen.getByRole('button', { name: 'Guardar parte' }));

    await waitFor(() => {
      expect(onEnviar).toHaveBeenCalledTimes(1);
    });

    expect(onEnviar.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        asignacion_id: 8,
        fecha: '2026-12-03',
        animo: 'Bueno',
        alimentacion: 'Almorzó bien',
        novedades: 'Caminata',
      }),
    );
  });

  it('deshabilita el botón mientras se guarda', () => {
    render(
      <MemoryRouter>
        <ParteDiarioForm
          asignaciones={asignaciones}
          enviando
          onEnviar={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('button', { name: 'Guardando…' }),
    ).toBeDisabled();
  });

  it('permite cancelar y volver al listado', () => {
    render(
      <MemoryRouter>
        <ParteDiarioForm
          asignaciones={asignaciones}
          onEnviar={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('link', { name: 'Cancelar' }),
    ).toHaveAttribute('href', '/partes-diarios');
  });
});

describe('ParteDiarioFormPage', () => {
  it('muestra el formulario de creación', () => {
    renderFormularioPage('/partes-diarios/nuevo');

    expect(
      screen.getByRole('heading', { name: 'Nuevo parte diario' }),
    ).toBeInTheDocument();

    expect(screen.getByLabelText('Asignación')).toBeInTheDocument();
  });

  it('consulta las asignaciones y ofrece solamente las activas al crear', () => {
    renderFormularioPage('/partes-diarios/nuevo');

    expect(mocks.useAsignaciones).toHaveBeenCalled();

    expect(
      screen.getByRole('option', { name: 'Asignación 8' }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole('option', { name: 'Asignación 9' }),
    ).not.toBeInTheDocument();
  });

  it('muestra el estado de carga de las asignaciones', () => {
    mocks.useAsignaciones.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    });

    renderFormularioPage('/partes-diarios/nuevo');

    expect(screen.getByRole('status')).toHaveTextContent('Cargando');
  });

  it('crea el parte y envía el payload adaptado', async () => {
    const user = userEvent.setup();

    mocks.crearMutate.mockImplementation(
      (_payload: unknown, opciones: { onSuccess: () => void }) => {
        opciones.onSuccess();
      },
    );

    renderFormularioPage('/partes-diarios/nuevo');

    await user.selectOptions(screen.getByLabelText('Asignación'), '8');
    fireEvent.change(screen.getByLabelText('Fecha'), { target: { value: '2026-12-03' } });
    await user.type(screen.getByLabelText('Ánimo'), 'Bueno');

    await user.click(screen.getByRole('button', { name: 'Guardar parte' }));

    await waitFor(() => {
      expect(mocks.crearMutate).toHaveBeenCalledTimes(1);
    });

    expect(mocks.crearMutate.mock.calls[0][0]).toEqual({
      asignacion_id: 8,
      fecha: '2026-12-03',
      animo: 'Bueno',
      alimentacion: null,
      descanso: null,
      higiene: null,
      novedades: null,
      observaciones: null,
    });

    expect(screen.getByText('Página del listado')).toBeInTheDocument();
  });

  it('muestra el formulario de edición con los datos existentes', () => {
    mocks.useParteDiario.mockReturnValue({
      data: parteEjemplo,
      isLoading: false,
      error: null,
    });

    renderFormularioPage('/partes-diarios/15/editar');

    expect(
      screen.getByRole('heading', { name: 'Editar parte diario' }),
    ).toBeInTheDocument();

    expect(screen.getByLabelText('Ánimo')).toHaveValue('Bueno');
    expect(screen.getByLabelText('Fecha')).toHaveValue('2026-12-03');
  });

  it('conserva la asignación actual aunque esté inactiva al editar', () => {
    mocks.useParteDiario.mockReturnValue({
      data: {
        ...parteEjemplo,
        asignacion_id: 9,
      },
      isLoading: false,
      error: null,
    });

    renderFormularioPage('/partes-diarios/15/editar');

    expect(
      screen.getByRole('option', { name: 'Asignación 9' }),
    ).toBeInTheDocument();
  });

  it('consulta el parte usando el identificador de la ruta', () => {
    mocks.useParteDiario.mockReturnValue({
      data: parteEjemplo,
      isLoading: false,
      error: null,
    });

    renderFormularioPage('/partes-diarios/15/editar');

    expect(mocks.useParteDiario).toHaveBeenCalledWith(15);
  });

  it('actualiza el parte y envía el payload adaptado', async () => {
    const user = userEvent.setup();

    mocks.useParteDiario.mockReturnValue({
      data: parteEjemplo,
      isLoading: false,
      error: null,
    });

    mocks.actualizarMutate.mockImplementation(
      (_payload: unknown, opciones: { onSuccess: () => void }) => {
        opciones.onSuccess();
      },
    );

    renderFormularioPage('/partes-diarios/15/editar');

    const campoAnimo = screen.getByLabelText('Ánimo');

    await user.clear(campoAnimo);
    await user.type(campoAnimo, 'Excelente');

    await user.click(screen.getByRole('button', { name: 'Guardar parte' }));

    await waitFor(() => {
      expect(mocks.actualizarMutate).toHaveBeenCalledTimes(1);
    });

    expect(mocks.actualizarMutate.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        asignacion_id: 8,
        fecha: '2026-12-03',
        animo: 'Excelente',
      }),
    );

    expect(screen.getByText('Página del listado')).toBeInTheDocument();
  });

  it('muestra el error devuelto por el backend', async () => {
    const user = userEvent.setup();

    mocks.crearMutate.mockImplementation(
      (_payload: unknown, opciones: { onError: (error: Error) => void }) => {
        opciones.onError(new Error('No se pudo guardar el parte'));
      },
    );

    renderFormularioPage('/partes-diarios/nuevo');

    await user.selectOptions(screen.getByLabelText('Asignación'), '8');
    fireEvent.change(screen.getByLabelText('Fecha'), { target: { value: '2026-12-03' } });

    await user.click(screen.getByRole('button', { name: 'Guardar parte' }));

    expect(
      await screen.findByText('No se pudo guardar el parte'),
    ).toBeInTheDocument();
  });
});

describe('parteDiarioSchema', () => {
  const datosValidos = {
    asignacion_id: 8,
    fecha: '2026-12-03',
    animo: 'Bueno',
    alimentacion: 'Correcta',
    descanso: 'Bueno',
    higiene: 'Correcta',
    novedades: '',
    observaciones: '',
  };

  it('acepta datos válidos', () => {
    expect(parteDiarioSchema.safeParse(datosValidos).success).toBe(true);
  });

  it('rechaza una asignación no positiva', () => {
    const resultado = parteDiarioSchema.safeParse({
      ...datosValidos,
      asignacion_id: 0,
    });

    expect(resultado.success).toBe(false);

    if (!resultado.success) {
      expect(resultado.error.issues[0].message).toBe('Elegí una asignación');
    }
  });

  it('rechaza una asignación decimal', () => {
    expect(
      parteDiarioSchema.safeParse({
        ...datosValidos,
        asignacion_id: 1.5,
      }).success,
    ).toBe(false);
  });

  it('rechaza una fecha vacía', () => {
    const resultado = parteDiarioSchema.safeParse({
      ...datosValidos,
      fecha: '',
    });

    expect(resultado.success).toBe(false);

    if (!resultado.success) {
      expect(resultado.error.issues[0].message).toBe('Ingresá la fecha');
    }
  });

  it('acepta los campos de texto opcionales', () => {
    const resultado = parteDiarioSchema.safeParse({
      asignacion_id: 8,
      fecha: '2026-12-03',
    });

    expect(resultado.success).toBe(true);
  });
});

describe('adaptadores de partes diarios', () => {
  it('devuelve la fecha actual en formato YYYY-MM-DD', () => {
    expect(hoy()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('convierte el formulario en un payload', () => {
    expect(
      formularioAPayload({
        asignacion_id: 8,
        fecha: '2026-12-03',
        animo: 'Bueno',
        alimentacion: ' Correcta ',
        descanso: '',
        higiene: '  ',
        novedades: 'Caminata',
        observaciones: '',
      }),
    ).toEqual({
      asignacion_id: 8,
      fecha: '2026-12-03',
      animo: 'Bueno',
      alimentacion: 'Correcta',
      descanso: null,
      higiene: null,
      novedades: 'Caminata',
      observaciones: null,
    });
  });

  it('convierte los valores nulos del parte en cadenas vacías para el formulario', () => {
    const resultado = parteAFormulario({
      ...parteEjemplo,
      fecha: '2026-12-03T00:00:00.000Z',
      animo: null,
      alimentacion: null,
      descanso: null,
      higiene: null,
      novedades: null,
      observaciones: null,
    });

    expect(resultado).toEqual({
      asignacion_id: 8,
      fecha: '2026-12-03',
      animo: '',
      alimentacion: '',
      descanso: '',
      higiene: '',
      novedades: '',
      observaciones: '',
    });
  });

  it('conserva los textos existentes al adaptar un parte', () => {
    expect(parteAFormulario(parteEjemplo)).toEqual({
      asignacion_id: 8,
      fecha: '2026-12-03',
      animo: 'Bueno',
      alimentacion: 'Almorzó bien',
      descanso: 'Durmió ocho horas',
      higiene: 'Correcta',
      novedades: 'Realizó una caminata',
      observaciones: 'Sin inconvenientes',
    });
  });
});
