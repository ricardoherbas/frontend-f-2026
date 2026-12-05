import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import CuidadorasPage from '@/features/cuidadoras/pages/CuidadorasPage';
import { httpClient } from '@/core/api/httpClient';

const mocks = vi.hoisted(() => ({
  rol: 'administrador' as string | null,
}));

vi.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({ rol: mocks.rol }),
}));

const respuestaPersona = {
  mensaje: 'Persona creada correctamente',
  persona: {
    id: 42,
    nombre: 'Laura',
    apellido: 'Gómez',
    dni: '30123456',
    fecha_nacimiento: null,
    telefono: null,
  },
};

const respuestaCuidadora = {
  mensaje: 'Cuidadora creada correctamente',
  cuidadora: {
    id: 15,
    persona_id: 42,
  },
};

function prepararIntegracion() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const resultado = render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/cuidadoras']}>
        <CuidadorasPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  return { ...resultado, queryClient };
}

async function abrirAltaYCompletarPersona() {
  const user = userEvent.setup();

  await user.click(
    screen.getByRole('button', { name: 'Nueva cuidadora' }),
  );

  await user.type(screen.getByLabelText('Nombre'), 'Laura');
  await user.type(screen.getByLabelText('Apellido'), 'Gómez');
  await user.type(screen.getByLabelText('DNI'), '30123456');

  return user;
}

describe('Integración: alta de cuidadoras', () => {
  beforeEach(() => {
    vi.spyOn(httpClient, 'get').mockResolvedValue({
      data: {
        datos: [],
        paginacion: {
          total: 0,
          pagina: 1,
          totalPaginas: 0,
        },
      },
    } as never);

    vi.spyOn(httpClient, 'post')
      .mockResolvedValueOnce({ data: respuestaPersona } as never)
      .mockResolvedValueOnce({ data: respuestaCuidadora } as never);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('crea la persona y después la cuidadora con el persona_id recibido', async () => {
    const { queryClient } = prepararIntegracion();
    const invalidarConsultas = vi.spyOn(queryClient, 'invalidateQueries');

    const user = await abrirAltaYCompletarPersona();

    await user.click(
      screen.getByRole('button', { name: 'Guardar cuidadora' }),
    );

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(httpClient.post).toHaveBeenCalledTimes(2);

    expect(httpClient.post).toHaveBeenNthCalledWith(1, '/personas', {
      nombre: 'Laura',
      apellido: 'Gómez',
      dni: '30123456',
      fecha_nacimiento: null,
      telefono: null,
    });

    expect(httpClient.post).toHaveBeenNthCalledWith(2, '/cuidadoras', {
      persona_id: 42,
    });

    expect(invalidarConsultas).toHaveBeenCalledWith({
      queryKey: ['cuidadoras'],
    });
  });

  it('conserva la persona si falla la cuidadora y reintenta sin duplicarla', async () => {
    vi.mocked(httpClient.post)
      .mockReset()
      .mockResolvedValueOnce({ data: respuestaPersona } as never)
      .mockRejectedValueOnce(new Error('No se pudo crear la cuidadora'))
      .mockResolvedValueOnce({ data: respuestaCuidadora } as never);

    prepararIntegracion();

    const user = await abrirAltaYCompletarPersona();

    await user.click(
      screen.getByRole('button', { name: 'Guardar cuidadora' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Se guardaron los datos personales, pero no se pudo crear el cuidadora: No se pudo crear la cuidadora. Podés reintentar sin duplicar la persona.',
    );

    expect(screen.getByRole('status')).toHaveTextContent(
      'La persona ya quedó registrada (#42).',
    );

    expect(httpClient.post).toHaveBeenCalledTimes(2);

    await user.click(
      screen.getByRole('button', { name: 'Guardar cuidadora' }),
    );

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(httpClient.post).toHaveBeenCalledTimes(3);

    expect(httpClient.post).toHaveBeenNthCalledWith(1, '/personas', {
      nombre: 'Laura',
      apellido: 'Gómez',
      dni: '30123456',
      fecha_nacimiento: null,
      telefono: null,
    });

    expect(httpClient.post).toHaveBeenNthCalledWith(2, '/cuidadoras', {
      persona_id: 42,
    });

    expect(httpClient.post).toHaveBeenNthCalledWith(3, '/cuidadoras', {
      persona_id: 42,
    });
  });

  it('no crea la cuidadora si falla la creación de la persona', async () => {
    vi.mocked(httpClient.post)
      .mockReset()
      .mockRejectedValueOnce(new Error('Error de conexión'));

    prepararIntegracion();

    const user = await abrirAltaYCompletarPersona();

    await user.click(
      screen.getByRole('button', { name: 'Guardar cuidadora' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Error de conexión',
    );

    expect(httpClient.post).toHaveBeenCalledOnce();
    expect(httpClient.post).toHaveBeenCalledWith('/personas', {
      nombre: 'Laura',
      apellido: 'Gómez',
      dni: '30123456',
      fecha_nacimiento: null,
      telefono: null,
    });

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
