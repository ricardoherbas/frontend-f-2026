import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import {
  MemoryRouter,
  Route,
  Routes,
} from 'react-router-dom';

import CuidadorasPage from '@/features/cuidadoras/pages/CuidadorasPage';
import CuidadoraDetallePage from '@/features/cuidadoras/pages/CuidadoraDetallePage';
import CuidadoraFormPage from '@/features/cuidadoras/pages/CuidadoraFormPage';

const mocks = vi.hoisted(() => ({
  rol: 'administrador' as string | null,
  listarPaginado: vi.fn(),
  obtener: vi.fn(),
  crear: vi.fn(),
  actualizarPersona: vi.fn(),
  crearPersona: vi.fn(),
  invalidateQueries: vi.fn(),
  navigate: vi.fn(),
  params: { id: '1' },
}));

vi.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({ rol: mocks.rol }),
}));

vi.mock('@/core/permissions/roles', () => ({
  tieneRol: (rol: string | null, permitidos: string[]) =>
    rol !== null && permitidos.includes(rol),
}));

vi.mock('@/features/cuidadoras/hooks/useCuidadoras', () => ({
  useCuidadorasPaginado: (filtros: unknown) => ({
    data: mocks.listarPaginado(filtros),
    isLoading: false,
    error: null,
  }),
  useCuidadora: (id: number) => ({
    data: mocks.obtener(id),
    isLoading: false,
    error: null,
  }),
}));

vi.mock('@/features/cuidadoras/services/cuidadora.service', () => ({
  cuidadoraService: {
    crear: mocks.crear,
  },
}));

vi.mock('@/features/personas/services/persona.service', () => ({
  personaService: {
    crear: mocks.crearPersona,
    actualizar: mocks.actualizarPersona,
  },
}));

vi.mock('@tanstack/react-query', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-query')>();

  return {
    ...actual,
    useQueryClient: () => ({
      invalidateQueries: mocks.invalidateQueries,
    }),
  };
});

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();

  return {
    ...actual,
    useNavigate: () => mocks.navigate,
    useParams: () => mocks.params,
  };
});

vi.mock('@/shared/components/BotonExportar', () => ({
  BotonExportar: () => <button type="button">Exportar</button>,
}));

const persona = {
  id: 20,
  nombre: 'Laura',
  apellido: 'Gómez',
  dni: '30123456',
  fecha_nacimiento: '1990-05-15',
  telefono: '2911234567',
};

const cuidadora = {
  id: 1,
  persona_id: 20,
  persona,
};

const cuidadoraSinPersona = {
  id: 2,
  persona_id: 21,
};

const datosPersonales = {
  nombre: 'Ana',
  apellido: 'Pérez',
  dni: '32123456',
  fecha_nacimiento: '1992-04-10',
  telefono: '2914567890',
};

function crearQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

function renderConProviders(ui: ReactNode, initialEntry = '/') {
  return render(
    <QueryClientProvider client={crearQueryClient()}>
      <MemoryRouter initialEntries={[initialEntry]}>
        {ui}
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function renderListado() {
  return renderConProviders(<CuidadorasPage />);
}

function renderDetalle() {
  return renderConProviders(
    <Routes>
      <Route path="/cuidadoras/:id" element={<CuidadoraDetallePage />} />
    </Routes>,
    '/cuidadoras/1',
  );
}

function renderEdicion() {
  return renderConProviders(
    <Routes>
      <Route path="/cuidadoras/:id/editar" element={<CuidadoraFormPage />} />
    </Routes>,
    '/cuidadoras/1/editar',
  );
}

describe('Cuidadoras', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.rol = 'administrador';
    mocks.params.id = '1';

    mocks.listarPaginado.mockReturnValue({
      datos: [cuidadora],
      paginacion: {
        total: 1,
        pagina: 1,
        totalPaginas: 1,
        limite: 10,
      },
    });

    mocks.obtener.mockReturnValue({
      ...cuidadora,
    });

    mocks.crear.mockResolvedValue({});
    mocks.crearPersona.mockResolvedValue({
      persona: { id: 50 },
    });
    mocks.actualizarPersona.mockResolvedValue({});
    mocks.invalidateQueries.mockResolvedValue({});
  });

  describe('CuidadorasPage', () => {
    it('muestra el encabezado y la descripción', () => {
      renderListado();

      expect(
        screen.getByRole('heading', { name: 'Cuidadoras' }),
      ).toBeInTheDocument();

      expect(
        screen.getByText('Personal de cuidado registrado.'),
      ).toBeInTheDocument();
    });

    it('muestra las cuidadoras y sus datos', () => {
      renderListado();

      expect(screen.getByText('Gómez, Laura')).toBeInTheDocument();
      expect(screen.getByText('30123456')).toBeInTheDocument();
      expect(screen.getByText('2911234567')).toBeInTheDocument();
    });

    it('muestra el enlace para ver la ficha', () => {
      renderListado();

      expect(
        screen.getByRole('link', { name: 'Ver ficha' }),
      ).toHaveAttribute('href', '/cuidadoras/1');
    });

    it('permite crear cuidadoras al administrador', () => {
      renderListado();

      expect(
        screen.getByRole('button', { name: 'Nueva cuidadora' }),
      ).toBeInTheDocument();
    });

    it('permite crear cuidadoras a secretaria', () => {
      mocks.rol = 'secretaria';

      renderListado();

      expect(
        screen.getByRole('button', { name: 'Nueva cuidadora' }),
      ).toBeInTheDocument();
    });

    it('no permite crear cuidadoras a otros roles', () => {
      mocks.rol = 'cuidadora';

      renderListado();

      expect(
        screen.queryByRole('button', { name: 'Nueva cuidadora' }),
      ).not.toBeInTheDocument();
    });

    it('no permite crear cuidadoras cuando no hay rol', () => {
      mocks.rol = null;

      renderListado();

      expect(
        screen.queryByRole('button', { name: 'Nueva cuidadora' }),
      ).not.toBeInTheDocument();
    });

    it('muestra el estado vacío', () => {
      mocks.listarPaginado.mockReturnValue({
        datos: [],
        paginacion: {
          total: 0,
          pagina: 1,
          totalPaginas: 0,
          limite: 10,
        },
      });

      renderListado();

      expect(
        screen.getByText('No hay cuidadoras para mostrar.'),
      ).toBeInTheDocument();

      expect(
        screen.getByRole('button', { name: 'Imprimir / guardar PDF' }),
      ).toBeDisabled();
    });

    it('muestra el total de cuidadoras encontradas', () => {
      renderListado();

      expect(
        screen.getByText('Se encontraron 1 cuidadoras.'),
      ).toBeInTheDocument();
    });

    it('envía los filtros iniciales al hook', () => {
      renderListado();

      expect(mocks.listarPaginado).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 1,
          limit: 10,
          search: undefined,
          sortBy: 'id',
          order: 'ASC',
        }),
      );
    });

    it('permite escribir una búsqueda', async () => {
      const user = userEvent.setup();

      renderListado();

      await user.type(
        screen.getByLabelText(
          'Buscar por nombre, apellido, DNI o teléfono',
        ),
        'Laura',
      );

      expect(
        screen.getByLabelText(
          'Buscar por nombre, apellido, DNI o teléfono',
        ),
      ).toHaveValue('Laura');
    });

    it('abre el modal de alta', async () => {
      const user = userEvent.setup();

      renderListado();

      await user.click(
        screen.getByRole('button', { name: 'Nueva cuidadora' }),
      );

      expect(
        screen.getByRole('dialog', { name: 'Nueva cuidadora' }),
      ).toBeInTheDocument();

      expect(screen.getByLabelText('Nombre')).toBeInTheDocument();
      expect(screen.getByLabelText('Apellido')).toBeInTheDocument();
      expect(screen.getByLabelText('DNI')).toBeInTheDocument();
    });

    it('permite cerrar el modal de alta', async () => {
      const user = userEvent.setup();

      renderListado();

      await user.click(
        screen.getByRole('button', { name: 'Nueva cuidadora' }),
      );

      await user.click(
        screen.getByRole('button', { name: 'Cancelar' }),
      );

      expect(
        screen.queryByRole('dialog', { name: 'Nueva cuidadora' }),
      ).not.toBeInTheDocument();
    });

    it('muestra la paginación cuando hay resultados', () => {
      mocks.listarPaginado.mockReturnValue({
        datos: [cuidadora],
        paginacion: {
          total: 15,
          pagina: 1,
          totalPaginas: 2,
          limite: 10,
        },
      });

      renderListado();

      expect(screen.getByText(/Mostrando 1 de 15 cuidadoras/)).toBeInTheDocument();
      expect(screen.getByText(/Página 1 de 2/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled();
    });

    it('permite avanzar a la página siguiente', async () => {
      const user = userEvent.setup();

      mocks.listarPaginado.mockReturnValue({
        datos: [cuidadora],
        paginacion: {
          total: 15,
          pagina: 1,
          totalPaginas: 2,
          limite: 10,
        },
      });

      renderListado();

      await user.click(screen.getByRole('button', { name: 'Siguiente' }));

      expect(mocks.listarPaginado).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2 }),
      );
    });

    it('no permite avanzar más allá de la última página', () => {
      mocks.listarPaginado.mockReturnValue({
        datos: [cuidadora],
        paginacion: {
          total: 10,
          pagina: 1,
          totalPaginas: 1,
          limite: 10,
        },
      });

      renderListado();

      expect(
        screen.getByRole('button', { name: 'Siguiente' }),
      ).toBeDisabled();
    });

    it('muestra el identificador alternativo cuando falta la persona', () => {
      mocks.listarPaginado.mockReturnValue({
        datos: [cuidadoraSinPersona],
        paginacion: {
          total: 1,
          pagina: 1,
          totalPaginas: 1,
          limite: 10,
        },
      });

      renderListado();

      expect(screen.getByText('Persona #21')).toBeInTheDocument();
    });
  });

  describe('Alta de cuidadora', () => {
    it('crea primero la persona y luego el perfil de cuidadora', async () => {
      const user = userEvent.setup();

      renderListado();

      await user.click(
        screen.getByRole('button', { name: 'Nueva cuidadora' }),
      );

      await user.type(screen.getByLabelText('Nombre'), 'Ana');
      await user.type(screen.getByLabelText('Apellido'), 'Pérez');
      await user.type(screen.getByLabelText('DNI'), '32123456');
      await user.type(
        screen.getByLabelText('Fecha de nacimiento'),
        '1992-04-10',
      );
      await user.type(
        screen.getByLabelText('Teléfono'),
        '2914567890',
      );

      await user.click(
        screen.getByRole('button', { name: 'Guardar cuidadora' }),
      );

      await waitFor(() => {
        expect(mocks.crearPersona).toHaveBeenCalledWith(datosPersonales);
        expect(mocks.crear).toHaveBeenCalledWith({ persona_id: 50 });
      });
    });

    it('cierra el modal cuando el alta termina correctamente', async () => {
      const user = userEvent.setup();

      renderListado();

      await user.click(
        screen.getByRole('button', { name: 'Nueva cuidadora' }),
      );

      await user.type(screen.getByLabelText('Nombre'), 'Ana');
      await user.type(screen.getByLabelText('Apellido'), 'Pérez');
      await user.type(screen.getByLabelText('DNI'), '32123456');
      await user.type(
        screen.getByLabelText('Fecha de nacimiento'),
        '1992-04-10',
      );
      await user.type(
        screen.getByLabelText('Teléfono'),
        '2914567890',
      );

      await user.click(
        screen.getByRole('button', { name: 'Guardar cuidadora' }),
      );

      await waitFor(() => {
        expect(
          screen.queryByRole('dialog', { name: 'Nueva cuidadora' }),
        ).not.toBeInTheDocument();
      });
    });

    it('muestra errores de validación si faltan datos personales', async () => {
      const user = userEvent.setup();

      renderListado();

      await user.click(
        screen.getByRole('button', { name: 'Nueva cuidadora' }),
      );

      await user.click(
        screen.getByRole('button', { name: 'Guardar cuidadora' }),
      );

      expect(await screen.findByText('El nombre es obligatorio')).toBeInTheDocument();
      expect(screen.getByText('El apellido es obligatorio')).toBeInTheDocument();
    });

    it('no crea el perfil si falla la creación de la persona', async () => {
      const user = userEvent.setup();

      mocks.crearPersona.mockRejectedValue(
        new Error('No se pudo crear la persona'),
      );

      renderListado();

      await user.click(
        screen.getByRole('button', { name: 'Nueva cuidadora' }),
      );

      await user.type(screen.getByLabelText('Nombre'), 'Ana');
      await user.type(screen.getByLabelText('Apellido'), 'Pérez');
      await user.type(screen.getByLabelText('DNI'), '32123456');
      await user.type(
        screen.getByLabelText('Fecha de nacimiento'),
        '1992-04-10',
      );
      await user.type(
        screen.getByLabelText('Teléfono'),
        '2914567890',
      );

      await user.click(
        screen.getByRole('button', { name: 'Guardar cuidadora' }),
      );

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'No se pudo crear la persona',
      );

      expect(mocks.crear).not.toHaveBeenCalled();
    });

    it('conserva la persona creada si falla el alta del perfil', async () => {
      const user = userEvent.setup();

      mocks.crear.mockRejectedValueOnce(
        new Error('No se pudo crear el perfil'),
      );

      renderListado();

      await user.click(
        screen.getByRole('button', { name: 'Nueva cuidadora' }),
      );

      await user.type(screen.getByLabelText('Nombre'), 'Ana');
      await user.type(screen.getByLabelText('Apellido'), 'Pérez');
      await user.type(screen.getByLabelText('DNI'), '32123456');
      await user.type(
        screen.getByLabelText('Fecha de nacimiento'),
        '1992-04-10',
      );
      await user.type(
        screen.getByLabelText('Teléfono'),
        '2914567890',
      );

      await user.click(
        screen.getByRole('button', { name: 'Guardar cuidadora' }),
      );

      expect(await screen.findByRole('status')).toHaveTextContent(
        'La persona ya quedó registrada',
      );

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'no se pudo crear el cuidadora',
      );

      expect(mocks.crearPersona).toHaveBeenCalledTimes(1);
    });
  });

  describe('CuidadoraDetallePage', () => {
    it('muestra los datos personales de la cuidadora', () => {
      renderDetalle();

      expect(
        screen.getByRole('heading', { name: 'Gómez, Laura' }),
      ).toBeInTheDocument();

      expect(screen.getByText('Laura')).toBeInTheDocument();
      expect(screen.getByText('Gómez')).toBeInTheDocument();
      expect(screen.getByText('30123456')).toBeInTheDocument();
      expect(screen.getByText('2911234567')).toBeInTheDocument();
    });

    it('muestra el enlace para editar la cuidadora', () => {
      renderDetalle();

      expect(
        screen.getByRole('link', { name: 'Editar' }),
      ).toHaveAttribute('href', '/cuidadoras/1/editar');
    });

    it('muestra un guion cuando faltan datos personales', () => {
      mocks.obtener.mockReturnValue(cuidadoraSinPersona);

      renderDetalle();

      expect(
        screen.getByRole('heading', { name: 'Ficha de la cuidadora' }),
      ).toBeInTheDocument();

      expect(screen.getAllByText('—').length).toBeGreaterThan(0);
    });
  });

  describe('CuidadoraFormPage', () => {
    it('muestra los datos actuales en el formulario', () => {
      renderEdicion();

      expect(screen.getByLabelText('Nombre')).toHaveValue('Laura');
      expect(screen.getByLabelText('Apellido')).toHaveValue('Gómez');
      expect(screen.getByLabelText('DNI')).toHaveValue('30123456');
      expect(screen.getByLabelText('Teléfono')).toHaveValue('2911234567');
    });

    it('actualiza los datos personales de la persona asociada', async () => {
      const user = userEvent.setup();

      renderEdicion();

      const nombre = screen.getByLabelText('Nombre');

      await user.clear(nombre);
      await user.type(nombre, 'Laura actualizada');

      await user.click(
        screen.getByRole('button', { name: 'Guardar cambios' }),
      );

      await waitFor(() => {
        expect(mocks.actualizarPersona).toHaveBeenCalledWith(
          20,
          expect.objectContaining({
            nombre: 'Laura actualizada',
            apellido: 'Gómez',
            dni: '30123456',
          }),
        );
      });
    });

    it('navega a la ficha después de actualizar', async () => {
      const user = userEvent.setup();

      renderEdicion();

      await user.click(
        screen.getByRole('button', { name: 'Guardar cambios' }),
      );

      await waitFor(() => {
        expect(mocks.navigate).toHaveBeenCalledWith('/cuidadoras/1');
      });
    });

    it('muestra el error cuando falla la actualización', async () => {
      const user = userEvent.setup();

      mocks.actualizarPersona.mockRejectedValue(
        new Error('No se pudieron guardar los cambios'),
      );

      renderEdicion();

      await user.click(
        screen.getByRole('button', { name: 'Guardar cambios' }),
      );

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'No se pudieron guardar los cambios',
      );
    });

    it('muestra un error si la cuidadora no tiene persona asociada', () => {
      mocks.obtener.mockReturnValue(cuidadoraSinPersona);

      renderEdicion();

      expect(screen.getByRole('alert')).toHaveTextContent(
        'No se encontraron los datos personales asociados a esta cuidadora.',
      );
    });

    it('muestra el enlace para cancelar la edición', () => {
      renderEdicion();

      expect(
        screen.getByRole('link', { name: 'Cancelar' }),
      ).toHaveAttribute('href', '/cuidadoras');
    });
  });
});
