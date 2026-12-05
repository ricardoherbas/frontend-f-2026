import { useState } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { AltaPersonaModal } from '@/features/personas/components/AltaPersonaModal';
import { httpClient } from '@/core/api/httpClient';

const respuestaPersona = {
  mensaje: 'Persona creada correctamente',
  persona: {
    id: 25,
    nombre: 'Juan',
    apellido: 'Pérez',
    dni: '30123456',
    fecha_nacimiento: '1990-05-20',
    telefono: '291123456',
  },
};

function prepararIntegracion(
  crearPerfil: (personaId: number) => Promise<unknown>,
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  function Contenedor() {
    const [abierto, setAbierto] = useState(true);

    return (
      <QueryClientProvider client={queryClient}>
        <AltaPersonaModal
          abierto={abierto}
          titulo="Nueva cuidadora"
          nombrePerfil="cuidadora"
          claveQuery="cuidadoras"
          crearPerfil={crearPerfil}
          onCerrar={() => setAbierto(false)}
        />
      </QueryClientProvider>
    );
  }

  const resultado = render(<Contenedor />);

  return { ...resultado, queryClient };
}

async function completarFormulario() {
  const user = userEvent.setup();

  await user.type(screen.getByLabelText('Nombre'), 'Juan');
  await user.type(screen.getByLabelText('Apellido'), 'Pérez');
  await user.type(screen.getByLabelText('DNI'), '30123456');
  await user.type(
    screen.getByLabelText('Fecha de nacimiento'),
    '1990-05-20',
  );
  await user.type(
    screen.getByLabelText('Teléfono'),
    '291123456',
  );

  return user;
}

describe('Integración: alta de personas y perfiles', () => {
  beforeEach(() => {
    vi.spyOn(httpClient, 'post').mockResolvedValue({
      data: respuestaPersona,
    } as never);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('crea la persona, crea el perfil con su ID, invalida la consulta y cierra el modal', async () => {
    const crearPerfil = vi.fn().mockResolvedValue(undefined);
    const { queryClient } = prepararIntegracion(crearPerfil);
    const invalidarConsultas = vi.spyOn(queryClient, 'invalidateQueries');

    const user = await completarFormulario();

    await user.click(
      screen.getByRole('button', { name: 'Guardar cuidadora' }),
    );

    await waitFor(() => {
      expect(crearPerfil).toHaveBeenCalledOnce();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(httpClient.post).toHaveBeenCalledOnce();
    expect(httpClient.post).toHaveBeenCalledWith('/personas', {
      nombre: 'Juan',
      apellido: 'Pérez',
      dni: '30123456',
      fecha_nacimiento: '1990-05-20',
      telefono: '291123456',
    });

    expect(crearPerfil).toHaveBeenCalledWith(25);
    expect(invalidarConsultas).toHaveBeenCalledWith({
      queryKey: ['cuidadoras'],
    });
  });

  it('conserva la persona creada si falla el perfil y no duplica la persona al reintentar', async () => {
    const crearPerfil = vi
      .fn()
      .mockRejectedValueOnce(new Error('Perfil no disponible'))
      .mockResolvedValueOnce(undefined);

    prepararIntegracion(crearPerfil);

    const user = await completarFormulario();

    await user.click(
      screen.getByRole('button', { name: 'Guardar cuidadora' }),
    );

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent(
      'Se guardaron los datos personales, pero no se pudo crear el cuidadora: Perfil no disponible. Podés reintentar sin duplicar la persona.',
    );

    expect(screen.getByRole('status')).toHaveTextContent(
      'La persona ya quedó registrada (#25).',
    );

    expect(httpClient.post).toHaveBeenCalledOnce();
    expect(crearPerfil).toHaveBeenCalledWith(25);

    await user.click(
      screen.getByRole('button', { name: 'Guardar cuidadora' }),
    );

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(httpClient.post).toHaveBeenCalledOnce();
    expect(crearPerfil).toHaveBeenCalledTimes(2);
    expect(crearPerfil).toHaveBeenNthCalledWith(1, 25);
    expect(crearPerfil).toHaveBeenNthCalledWith(2, 25);
  });

  it('permite volver a intentar el alta de persona si falla el primer paso', async () => {
    vi.spyOn(httpClient, 'post')
      .mockRejectedValueOnce(new Error('Error de conexión'))
      .mockResolvedValueOnce({
        data: respuestaPersona,
      } as never);

    const crearPerfil = vi.fn().mockResolvedValue(undefined);

    prepararIntegracion(crearPerfil);

    const user = await completarFormulario();

    await user.click(
      screen.getByRole('button', { name: 'Guardar cuidadora' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Error de conexión',
    );

    expect(crearPerfil).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole('button', { name: 'Guardar cuidadora' }),
    );

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(httpClient.post).toHaveBeenCalledTimes(2);
    expect(crearPerfil).toHaveBeenCalledWith(25);
  });
});
