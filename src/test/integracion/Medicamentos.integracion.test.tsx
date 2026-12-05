import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import MedicamentosPage from '@/features/medicamentos/pages/MedicamentosPage';
import { httpClient } from '@/core/api/httpClient';

const mocks = vi.hoisted(() => ({
  rol: 'administrador' as string | null,
}));

vi.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({ rol: mocks.rol }),
}));

const respuestaMedicamento = {
  mensaje: 'Medicamento creado correctamente',
  medicamento: {
    id: 15,
    nombre: 'Paracetamol',
    presentacion: 'Comprimidos 500 mg',
    cantidad: 20,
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
      <MemoryRouter initialEntries={['/medicamentos']}>
        <MedicamentosPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  return { ...resultado, queryClient };
}

async function abrirFormularioYCompletar() {
  const user = userEvent.setup();

  await user.click(
    screen.getByRole('button', { name: 'Nuevo medicamento' }),
  );

  await user.type(screen.getByLabelText('Nombre'), 'Paracetamol');
  await user.type(
    screen.getByLabelText('Presentación'),
    'Comprimidos 500 mg',
  );
  await user.type(screen.getByLabelText('Cantidad'), '20');

  return user;
}

describe('Integración: alta de medicamentos', () => {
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

    vi.spyOn(httpClient, 'post').mockResolvedValue({
      data: respuestaMedicamento,
    } as never);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('crea un medicamento con los datos del formulario e invalida las consultas', async () => {
    const { queryClient } = prepararIntegracion();
    const invalidarConsultas = vi.spyOn(queryClient, 'invalidateQueries');

    const user = await abrirFormularioYCompletar();

    await user.click(
      screen.getByRole('button', { name: 'Guardar medicamento' }),
    );

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(httpClient.post).toHaveBeenCalledOnce();
    expect(httpClient.post).toHaveBeenCalledWith('/medicamentos', {
      nombre: 'Paracetamol',
      presentacion: 'Comprimidos 500 mg',
      cantidad: 20,
    });

    expect(invalidarConsultas).toHaveBeenCalledWith({
      queryKey: ['medicamentos'],
    });
  });

  it('no envía la solicitud cuando los datos del formulario son inválidos', async () => {
    const user = userEvent.setup();

    prepararIntegracion();

    await user.click(
      screen.getByRole('button', { name: 'Nuevo medicamento' }),
    );

    await user.type(screen.getByLabelText('Nombre'), 'Paracetamol');
    await user.type(
      screen.getByLabelText('Presentación'),
      'Comprimidos 500 mg',
    );
    await user.type(screen.getByLabelText('Cantidad'), '0');

    await user.click(
      screen.getByRole('button', { name: 'Guardar medicamento' }),
    );

    expect(
      await screen.findByText(/mayor a 0/i),
    ).toBeInTheDocument();

    expect(httpClient.post).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('muestra el error del servidor y permite reintentar el alta', async () => {
    vi.mocked(httpClient.post)
      .mockRejectedValueOnce(new Error('Error de conexión'))
      .mockResolvedValueOnce({ data: respuestaMedicamento } as never);

    prepararIntegracion();

    const user = await abrirFormularioYCompletar();

    await user.click(
      screen.getByRole('button', { name: 'Guardar medicamento' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Error de conexión',
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(httpClient.post).toHaveBeenCalledOnce();

    await user.click(
      screen.getByRole('button', { name: 'Guardar medicamento' }),
    );

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(httpClient.post).toHaveBeenCalledTimes(2);

    expect(httpClient.post).toHaveBeenNthCalledWith(1, '/medicamentos', {
      nombre: 'Paracetamol',
      presentacion: 'Comprimidos 500 mg',
      cantidad: 20,
    });

    expect(httpClient.post).toHaveBeenNthCalledWith(2, '/medicamentos', {
      nombre: 'Paracetamol',
      presentacion: 'Comprimidos 500 mg',
      cantidad: 20,
    });
  });
});
