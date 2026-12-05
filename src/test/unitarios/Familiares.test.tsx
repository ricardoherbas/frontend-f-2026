import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import {
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';

import FamiliaresPage from '@/features/familiares/pages/FamiliaresPage';

const mocks = vi.hoisted(() => ({
  rol: 'administrador' as string | null,
  data: undefined as
    | {
        datos: Array<{
          id: number;
          persona_id: number;
          persona?: {
            nombre: string;
            apellido: string;
            dni?: string;
            telefono?: string;
            fecha_nacimiento?: string;
          };
        }>;
        paginacion: {
          total: number;
          pagina: number;
          totalPaginas: number;
        };
      }
    | undefined,
  isLoading: false,
  error: null as unknown,
  filtros: [] as Array<Record<string, unknown>>,
  crear: vi.fn(),
}));

vi.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({ rol: mocks.rol }),
}));

vi.mock('@/features/familiares/hooks/useFamiliares', () => ({
  useFamiliaresPaginado: (filtros: Record<string, unknown>) => {
    mocks.filtros.push({ ...filtros });

    return {
      data: mocks.data,
      isLoading: mocks.isLoading,
      error: mocks.error,
    };
  },
}));

vi.mock('@/features/familiares/services/familiar.service', () => ({
  familiarService: {
    crear: mocks.crear,
  },
}));

vi.mock('@/features/personas/components/AltaPersonaModal', () => ({
  AltaPersonaModal: ({
    titulo,
    nombrePerfil,
    crearPerfil,
    onCerrar,
  }: {
    titulo: string;
    nombrePerfil: string;
    crearPerfil: (personaId: number) => Promise<unknown>;
    onCerrar: () => void;
  }) => (
    <div role="dialog" aria-label={titulo}>
      <span>{nombrePerfil}</span>
      <button onClick={() => crearPerfil(42)}>
        Crear perfil de prueba
      </button>
      <button onClick={onCerrar}>Cerrar modal</button>
    </div>
  ),
}));

const familiar = {
  id: 1,
  persona_id: 25,
  persona: {
    nombre: 'Juan',
    apellido: 'Pérez',
    dni: '30123456',
    telefono: '2911234567',
    fecha_nacimiento: '1990-05-10',
  },
};

const paginacion = {
  total: 1,
  pagina: 1,
  totalPaginas: 1,
};

function renderPagina() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <FamiliaresPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('FamiliaresPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.rol = 'administrador';
    mocks.data = {
      datos: [familiar],
      paginacion,
    };
    mocks.isLoading = false;
    mocks.error = null;
    mocks.filtros = [];
    mocks.crear.mockResolvedValue({});
  });

  it('muestra el listado de familiares y sus datos personales', () => {
    renderPagina();

    expect(
      screen.getByRole('heading', { name: 'Familiares' }),
    ).toBeInTheDocument();

    expect(screen.getByText('Pérez, Juan')).toBeInTheDocument();
    expect(screen.getByText('30123456')).toBeInTheDocument();
    expect(screen.getByText('2911234567')).toBeInTheDocument();

    expect(
      screen.getByRole('link', { name: 'Ver ficha' }),
    ).toHaveAttribute('href', '/familiares/1');
  });

  it.each(['administrador', 'secretaria'])(
    'permite crear familiares al rol %s',
    (rol) => {
      mocks.rol = rol;
      renderPagina();

      expect(
        screen.getByRole('button', { name: 'Nuevo familiar' }),
      ).toBeInTheDocument();
    },
  );

  it.each(['cuidadora', 'familiar', null])(
    'oculta la creación para el rol %s',
    (rol) => {
      mocks.rol = rol;
      renderPagina();

      expect(
        screen.queryByRole('button', { name: 'Nuevo familiar' }),
      ).not.toBeInTheDocument();
    },
  );

  it('muestra el estado de carga', () => {
    mocks.isLoading = true;
    renderPagina();

    expect(screen.getByText('Cargando familiares…')).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('muestra el estado vacío cuando no hay familiares', () => {
    mocks.data = {
      datos: [],
      paginacion: {
        total: 0,
        pagina: 1,
        totalPaginas: 0,
      },
    };

    renderPagina();

    expect(
      screen.getByText('No hay familiares para mostrar.'),
    ).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: 'Imprimir / guardar PDF' }),
    ).toBeDisabled();
  });

  it('muestra un mensaje cuando falla la consulta', () => {
    mocks.error = new Error('Error de conexión');
    renderPagina();

    expect(
      screen.getByText('No se pudo cargar la información'),
    ).toBeInTheDocument();
  });

  it('inicia la consulta con la primera página y el límite de diez registros', () => {
    renderPagina();

    expect(mocks.filtros[0]).toEqual(
      expect.objectContaining({
        page: 1,
        limit: 10,
        sortBy: 'id',
        order: 'ASC',
      }),
    );
  });

  it('reinicia la página al modificar la búsqueda y aplica el debounce de 300 ms', async () => {
    const user = userEvent.setup();

    renderPagina();

    await user.type(
      screen.getByLabelText(
        'Buscar por nombre, apellido, DNI o teléfono',
      ),
      '  Juan  ',
    );

    expect(mocks.filtros.at(-1)?.search).toBeUndefined();

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 350));
    });

    await waitFor(() => {
      expect(mocks.filtros.at(-1)).toEqual(
        expect.objectContaining({
          page: 1,
          search: 'Juan',
        }),
      );
    });
  });

  it('permite avanzar de página cuando hay una página siguiente', async () => {
    const user = userEvent.setup();

    mocks.data = {
      datos: [familiar],
      paginacion: {
        total: 15,
        pagina: 1,
        totalPaginas: 2,
      },
    };

    renderPagina();

    await user.click(
      screen.getByRole('button', { name: 'Siguiente' }),
    );

    expect(mocks.filtros.at(-1)?.page).toBe(2);
  });

  it('no permite avanzar más allá de la última página', async () => {
    const user = userEvent.setup();

    mocks.data = {
      datos: [familiar],
      paginacion: {
        total: 15,
        pagina: 1,
        totalPaginas: 2,
      },
    };

    renderPagina();

    await user.click(
      screen.getByRole('button', { name: 'Siguiente' }),
    );

    await waitFor(() => {
      expect(mocks.filtros.at(-1)?.page).toBe(2);
    });

    expect(
      screen.getByRole('button', { name: 'Siguiente' }),
    ).toBeDisabled();
  });

  it('abre el modal para crear un familiar', async () => {
    const user = userEvent.setup();

    renderPagina();

    await user.click(
      screen.getByRole('button', { name: 'Nuevo familiar' }),
    );

    expect(
      screen.getByRole('dialog', { name: 'Nuevo familiar' }),
    ).toBeInTheDocument();

    expect(screen.getByText('familiar')).toBeInTheDocument();
  });

  it('crea el perfil familiar con el ID de persona recibido', async () => {
    const user = userEvent.setup();

    renderPagina();

    await user.click(
      screen.getByRole('button', { name: 'Nuevo familiar' }),
    );

    await user.click(
      screen.getByRole('button', { name: 'Crear perfil de prueba' }),
    );

    await waitFor(() => {
      expect(mocks.crear).toHaveBeenCalledWith({
        persona_id: 42,
      });
    });
  });

  it('cierra el modal al cancelar', async () => {
    const user = userEvent.setup();

    renderPagina();

    await user.click(
      screen.getByRole('button', { name: 'Nuevo familiar' }),
    );

    await user.click(
      screen.getByRole('button', { name: 'Cerrar modal' }),
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
