import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { PacienteAltaForm } from '@/features/pacientes/components/PacienteAltaForm';
import { httpClient } from '@/core/api/httpClient';

const respuestaPersona = {
  mensaje: 'Persona creada correctamente',
  persona: {
    id: 42,
    nombre: 'Juan',
    apellido: 'Pérez',
    dni: '30123456',
    fecha_nacimiento: null,
    telefono: null,
  },
};

const respuestaPaciente = {
  mensaje: 'Paciente creado correctamente',
  paciente: {
    id: 10,
    persona_id: 42,
    direccion: 'Calle 123',
    obra_social: 'OSDE',
    observaciones: 'Control médico',
    activo: true,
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
      <MemoryRouter initialEntries={['/pacientes/nuevo']}>
        <PacienteAltaForm />
      </MemoryRouter>
    </QueryClientProvider>,
  );

  return { ...resultado, queryClient };
}

async function completarFormulario() {
  const user = userEvent.setup();

  await user.type(screen.getByLabelText('Nombre'), 'Juan');
  await user.type(screen.getByLabelText('Apellido'), 'Pérez');
  await user.type(screen.getByLabelText('DNI'), '30123456');
  await user.type(screen.getByLabelText('Dirección'), '  Calle 123  ');
  await user.type(screen.getByLabelText('Obra social'), '  OSDE  ');
  await user.type(
    screen.getByLabelText('Observaciones'),
    '  Control médico  ',
  );

  return user;
}

describe('Integración: alta de pacientes', () => {
  beforeEach(() => {
    vi.spyOn(httpClient, 'post')
      .mockResolvedValueOnce({ data: respuestaPersona } as never)
      .mockResolvedValueOnce({ data: respuestaPaciente } as never);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('crea primero la persona y después el paciente con el persona_id recibido', async () => {
    const { queryClient } = prepararIntegracion();
    const invalidarConsultas = vi.spyOn(queryClient, 'invalidateQueries');

    const user = await completarFormulario();

    await user.click(
      screen.getByRole('button', { name: 'Guardar paciente' }),
    );

    await waitFor(() => {
      expect(httpClient.post).toHaveBeenCalledTimes(2);
    });

    expect(httpClient.post).toHaveBeenNthCalledWith(1, '/personas', {
      nombre: 'Juan',
      apellido: 'Pérez',
      dni: '30123456',
      fecha_nacimiento: null,
      telefono: null,
    });

    expect(httpClient.post).toHaveBeenNthCalledWith(2, '/pacientes', {
      persona_id: 42,
      direccion: 'Calle 123',
      obra_social: 'OSDE',
      observaciones: 'Control médico',
    });

    await waitFor(() => {
      expect(invalidarConsultas).toHaveBeenCalledWith({
        queryKey: ['pacientes'],
      });
    });
  });

  it('no crea registros si los datos personales son inválidos', async () => {
    const user = userEvent.setup();

    prepararIntegracion();

    await user.click(
      screen.getByRole('button', { name: 'Guardar paciente' }),
    );

    expect(
      await screen.findByText('El nombre es obligatorio'),
    ).toBeInTheDocument();

    expect(httpClient.post).not.toHaveBeenCalled();
  });

  it('conserva la persona si falla el paciente y reintenta sin duplicarla', async () => {
    vi.mocked(httpClient.post)
      .mockReset()
      .mockResolvedValueOnce({ data: respuestaPersona } as never)
      .mockRejectedValueOnce(new Error('No se pudo crear el paciente'))
      .mockResolvedValueOnce({ data: respuestaPaciente } as never);

    prepararIntegracion();

    const user = await completarFormulario();

    await user.click(
      screen.getByRole('button', { name: 'Guardar paciente' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Se guardaron los datos personales, pero no se pudo crear el paciente: No se pudo crear el paciente. Podés reintentar sin duplicar la persona.',
    );

    expect(screen.getByRole('status')).toHaveTextContent(
      'La persona ya quedó registrada (#42).',
    );

    expect(httpClient.post).toHaveBeenCalledTimes(2);

    await user.click(
      screen.getByRole('button', { name: 'Guardar paciente' }),
    );

    await waitFor(() => {
      expect(httpClient.post).toHaveBeenCalledTimes(3);
    });

    expect(httpClient.post).toHaveBeenNthCalledWith(1, '/personas', {
      nombre: 'Juan',
      apellido: 'Pérez',
      dni: '30123456',
      fecha_nacimiento: null,
      telefono: null,
    });

    expect(httpClient.post).toHaveBeenNthCalledWith(2, '/pacientes', {
      persona_id: 42,
      direccion: 'Calle 123',
      obra_social: 'OSDE',
      observaciones: 'Control médico',
    });

    expect(httpClient.post).toHaveBeenNthCalledWith(3, '/pacientes', {
      persona_id: 42,
      direccion: 'Calle 123',
      obra_social: 'OSDE',
      observaciones: 'Control médico',
    });
  });
});
