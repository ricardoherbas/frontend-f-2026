import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { httpClient } from '@/core/api/httpClient';
import PagosPage from '@/features/pagos/pages/PagosPage';
import type { Pago } from '@/features/pagos/interfaces/pago.interface';

const mocks = vi.hoisted(() => ({
  rol: 'administrador' as string | null,
}));

vi.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({ rol: mocks.rol }),
}));

const pagoPendiente: Pago = {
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

const respuestaPago = {
  mensaje: 'Pago actualizado correctamente',
  pago: {
    ...pagoPendiente,
    estado: 'pagado',
    medio_pago: 'transferencia',
    fecha_pago: '2026-12-04',
  },
};

const paciente = {
  id: 10,
  persona_id: 100,
  activo: true,
  persona: {
    id: 100,
    nombre: 'Juan',
    apellido: 'Pérez',
    dni: '12345678',
      fecha_nacimiento: null,
      telefono: null,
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
      <MemoryRouter initialEntries={['/pagos']}>
        <PagosPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  return { queryClient, invalidarConsultas };
}

async function abrirModalCobro() {
  const user = userEvent.setup();

  await user.click(
    await screen.findByRole('button', { name: 'Registrar cobro' }),
  );

  expect(
    screen.getByRole('dialog', { name: 'Registrar cobro' }),
  ).toBeInTheDocument();

  return user;
}

async function completarCobro(
  user: ReturnType<typeof userEvent.setup>,
) {
  const dialog = screen.getByRole('dialog', { name: 'Registrar cobro' });

  await user.selectOptions(
    within(dialog).getByLabelText('Medio de pago'),
    'transferencia',
  );

  await user.clear(within(dialog).getByLabelText('Fecha de pago'));
  await user.type(
    within(dialog).getByLabelText('Fecha de pago'),
    '2026-12-04',
  );
}

async function enviarCobro(user: ReturnType<typeof userEvent.setup>) {
  const dialog = screen.getByRole('dialog', { name: 'Registrar cobro' });

  await user.click(
    within(dialog).getByRole('button', { name: 'Registrar cobro' }),
  );
}

describe('Integración: registro de cobros', () => {
  beforeEach(() => {
    mocks.rol = 'administrador';

    vi.spyOn(httpClient, 'get').mockImplementation((url) => {
      if (String(url).includes('/pacientes')) {
        return Promise.resolve({ data: [paciente] });
      }

      if (String(url).includes('/pagos')) {
        return Promise.resolve({
          data: {
            datos: [pagoPendiente],
            paginacion: {
              total: 1,
              pagina: 1,
              limite: 10,
              totalPaginas: 1,
            },
          },
        });
      }

      return Promise.resolve({ data: [] });
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('registra un cobro con los datos ingresados e invalida las consultas', async () => {
    const put = vi.spyOn(httpClient, 'put').mockResolvedValue({
      data: respuestaPago,
    } as never);

    const { invalidarConsultas } = prepararIntegracion();

    const user = await abrirModalCobro();
    await completarCobro(user);
    await enviarCobro(user);

    await waitFor(() => {
      expect(put).toHaveBeenCalledWith('/pagos/1', {
        paciente_id: 10,
        periodo: '2026-11-01',
        monto: 25000,
        estado: 'pagado',
        medio_pago: 'transferencia',
        fecha_pago: '2026-12-04',
        observaciones: 'Cuota mensual',
      });
    });

    await waitFor(() => {
      expect(invalidarConsultas).toHaveBeenCalledWith({
        queryKey: ['pagos'],
      });
    });

    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: 'Registrar cobro' }),
      ).not.toBeInTheDocument();
    });
  });

  it('no envía la solicitud cuando falta el medio de pago', async () => {
    const put = vi.spyOn(httpClient, 'put').mockResolvedValue({
      data: respuestaPago,
    } as never);

    prepararIntegracion();

    const user = await abrirModalCobro();
    await enviarCobro(user);

    expect(
      await within(
        screen.getByRole('dialog', { name: 'Registrar cobro' }),
      ).findByRole('alert'),
    ).toHaveTextContent('Elegí cómo se pagó');

    expect(put).not.toHaveBeenCalled();

    expect(
      screen.getByRole('dialog', { name: 'Registrar cobro' }),
    ).toBeInTheDocument();
  });

  it('muestra el error del servidor y permite reintentar el cobro', async () => {
    const put = vi.spyOn(httpClient, 'put')
      .mockRejectedValueOnce(new Error('Error de conexión'))
      .mockResolvedValueOnce({ data: respuestaPago } as never);

    prepararIntegracion();

    const user = await abrirModalCobro();
    await completarCobro(user);
    await enviarCobro(user);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Error de conexión',
    );

    expect(
      screen.getByRole('dialog', { name: 'Registrar cobro' }),
    ).toBeInTheDocument();

    await enviarCobro(user);

    await waitFor(() => {
      expect(put).toHaveBeenCalledTimes(2);
    });

    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: 'Registrar cobro' }),
      ).not.toBeInTheDocument();
    });
  });
});
