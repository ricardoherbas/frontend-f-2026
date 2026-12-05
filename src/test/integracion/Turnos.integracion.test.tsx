import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { httpClient } from '@/core/api/httpClient';
import TurnosPage from '@/features/turnos/pages/TurnosPage';

const mocks = vi.hoisted(() => ({
  rol: 'administrador' as string | null,
}));

vi.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({ rol: mocks.rol }),
}));

const respuestaTurno = {
  mensaje: 'Turno creado correctamente',
  turno: {
    id: 15,
    dia_semana: 'lunes',
    hora_inicio: '08:00',
    hora_fin: '12:00',
    activo: true,
    creado_en: '2026-12-04T10:00:00.000Z',
  },
};

function prepararIntegracion() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const invalidarConsultas = vi.spyOn(queryClient, 'invalidateQueries');

  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <TurnosPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  return { queryClient, invalidarConsultas };
}

async function completarFormulario(
  user: ReturnType<typeof userEvent.setup>,
) {
  await user.selectOptions(
    within(screen.getByRole('dialog')).getByLabelText('Día de la semana'),
    'lunes',
  );
  await user.type(screen.getByLabelText('Hora de inicio'), '08:00');
  await user.type(screen.getByLabelText('Hora de fin'), '12:00');
}

describe('Integración: alta de turnos', () => {
  beforeEach(() => {
    mocks.rol = 'administrador';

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
      data: respuestaTurno,
    } as never);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('crea un turno con los datos del formulario e invalida las consultas', async () => {
    const user = userEvent.setup();
    const { invalidarConsultas } = prepararIntegracion();

    await user.click(screen.getByRole('button', { name: 'Nuevo turno' }));

    expect(screen.getByRole('heading', { name: 'Nuevo turno' })).toBeInTheDocument();

    await completarFormulario(user);
    await user.click(screen.getByRole('button', { name: 'Guardar turno' }));

    await waitFor(() => {
      expect(httpClient.post).toHaveBeenCalledWith(
        '/turnos',
        {
          dia_semana: 'lunes',
          hora_inicio: '08:00',
          hora_fin: '12:00',
          activo: true,
        },
      );
    });

    await waitFor(() => {
      expect(invalidarConsultas).toHaveBeenCalledWith({
        queryKey: ['turnos'],
      });
    });

    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Nuevo turno' })).not.toBeInTheDocument();
    });
  });

  it('no envía la solicitud cuando la hora de fin no es posterior a la de inicio', async () => {
    const user = userEvent.setup();
    prepararIntegracion();

    await user.click(screen.getByRole('button', { name: 'Nuevo turno' }));

    await user.selectOptions(
      within(screen.getByRole('dialog')).getByLabelText('Día de la semana'),
      'lunes',
    );
    await user.type(screen.getByLabelText('Hora de inicio'), '12:00');
    await user.type(screen.getByLabelText('Hora de fin'), '08:00');

    await user.click(screen.getByRole('button', { name: 'Guardar turno' }));

    expect(
      await screen.findByText('La hora de fin debe ser posterior a la de inicio'),
    ).toBeInTheDocument();

    expect(httpClient.post).not.toHaveBeenCalled();
  });

  it('muestra el error del servidor y permite reintentar el alta', async () => {
    const user = userEvent.setup();

    const post = vi.spyOn(httpClient, 'post')
      .mockRejectedValueOnce(new Error('Error de conexión'))
      .mockResolvedValueOnce({ data: respuestaTurno } as never);

    prepararIntegracion();

    await user.click(screen.getByRole('button', { name: 'Nuevo turno' }));
    await completarFormulario(user);

    await user.click(screen.getByRole('button', { name: 'Guardar turno' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Error de conexión');

    expect(screen.getByRole('heading', { name: 'Nuevo turno' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Guardar turno' }));

    await waitFor(() => {
      expect(post).toHaveBeenCalledTimes(2);
    });

    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Nuevo turno' })).not.toBeInTheDocument();
    });
  });
});
