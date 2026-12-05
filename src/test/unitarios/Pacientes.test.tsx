import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { PacienteForm } from '@/features/pacientes/components/PacienteForm';
import { PacienteAltaForm } from '@/features/pacientes/components/PacienteAltaForm';
import {
  formularioAPayload,
  pacienteAFormulario,
  altaAPayloadPerfil,
  nombreCompleto,
} from '@/features/pacientes/adapters/paciente.adapter';
import { pacienteSchema, pacienteAltaSchema } from '@/features/pacientes/validators/paciente.validator';

const mocks = vi.hoisted(() => ({
  enviar: vi.fn(),
  crear: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock('@/features/personas/hooks/useAltaPersonaPerfil', () => ({
  useAltaPersonaPerfil: () => ({
    enviar: mocks.enviar,
    enviando: false,
    error: null,
    personaId: null,
  }),
}));

vi.mock('@/features/pacientes/services/paciente.service', () => ({
  pacienteService: {
    crear: mocks.crear,
  },
}));

vi.mock('react-router-dom', async (importOriginal) => {
  const original = await importOriginal<typeof import('react-router-dom')>();

  return {
    ...original,
    useNavigate: () => mocks.navigate,
  };
});

describe('PacienteForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('muestra los campos del formulario', () => {
    render(
      <MemoryRouter>
        <PacienteForm onEnviar={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText('ID de la persona')).toBeInTheDocument();
    expect(screen.getByLabelText('Dirección')).toBeInTheDocument();
    expect(screen.getByLabelText('Obra social')).toBeInTheDocument();
    expect(screen.getByLabelText('Observaciones')).toBeInTheDocument();
  });

  it('rechaza un ID de persona igual a cero', async () => {
    const user = userEvent.setup();
    const onEnviar = vi.fn();

    render(
      <MemoryRouter>
        <PacienteForm onEnviar={onEnviar} />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('ID de la persona'), '0');
    await user.click(screen.getByRole('button', { name: 'Guardar paciente' }));

    expect(await screen.findByText('Debe ser mayor a 0')).toBeInTheDocument();
    expect(onEnviar).not.toHaveBeenCalled();
  });

  it('envía los datos válidos del paciente', async () => {
    const user = userEvent.setup();
    const onEnviar = vi.fn();

    render(
      <MemoryRouter>
        <PacienteForm onEnviar={onEnviar} />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('ID de la persona'), '25');
    await user.type(screen.getByLabelText('Dirección'), 'Calle 123');
    await user.type(screen.getByLabelText('Obra social'), 'OSDE');
    await user.type(screen.getByLabelText('Observaciones'), 'Observación de prueba');

    await user.click(screen.getByRole('button', { name: 'Guardar paciente' }));

    await waitFor(() => {
      expect(onEnviar).toHaveBeenCalled();
      expect(onEnviar.mock.calls[0][0]).toEqual({
        persona_id: 25,
        direccion: 'Calle 123',
        obra_social: 'OSDE',
        observaciones: 'Observación de prueba',
      });
    });
  });

  it('deshabilita el ID de persona durante la edición', () => {
    render(
      <MemoryRouter>
        <PacienteForm
          esEdicion
          valoresIniciales={{
            persona_id: 25,
            direccion: 'Calle 123',
            obra_social: 'OSDE',
            observaciones: '',
            activo: true,
          }}
          onEnviar={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText('ID de la persona')).toBeDisabled();
  });

  it('muestra el estado activo únicamente durante la edición', () => {
    const { unmount } = render(
      <MemoryRouter>
        <PacienteForm onEnviar={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.queryByLabelText('Paciente activo')).not.toBeInTheDocument();

    unmount();

    render(
      <MemoryRouter>
        <PacienteForm
          esEdicion
          valoresIniciales={{
            persona_id: 25,
            direccion: '',
            obra_social: '',
            observaciones: '',
            activo: true,
          }}
          onEnviar={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText('Paciente activo')).toBeChecked();
  });

  it('muestra el texto de carga y deshabilita el botón', () => {
    render(
      <MemoryRouter>
        <PacienteForm enviando onEnviar={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('button', { name: 'Guardando…' })).toBeDisabled();
  });
});

describe('PacienteAltaForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.enviar.mockImplementation(
      async (
        _persona: unknown,
        crearPerfil: (personaId: number) => Promise<unknown>,
      ) => crearPerfil(42),
    );

    mocks.crear.mockResolvedValue({});
  });

  it('muestra los campos personales y los específicos del paciente', () => {
    render(
      <MemoryRouter>
        <PacienteAltaForm />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText('Nombre')).toBeInTheDocument();
    expect(screen.getByLabelText('Apellido')).toBeInTheDocument();
    expect(screen.getByLabelText('DNI')).toBeInTheDocument();
    expect(screen.getByLabelText('Dirección')).toBeInTheDocument();
    expect(screen.getByLabelText('Obra social')).toBeInTheDocument();
    expect(screen.getByLabelText('Observaciones')).toBeInTheDocument();
  });

  it('no intenta crear el paciente si los datos personales son inválidos', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <PacienteAltaForm />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Guardar paciente' }));

    expect(await screen.findByText('El nombre es obligatorio')).toBeInTheDocument();
    expect(mocks.enviar).not.toHaveBeenCalled();
    expect(mocks.crear).not.toHaveBeenCalled();
  });

  it('envía los datos personales y crea el perfil con el ID recibido', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <PacienteAltaForm />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('Nombre'), 'Juan');
    await user.type(screen.getByLabelText('Apellido'), 'Pérez');
    await user.type(screen.getByLabelText('DNI'), '30123456');
    await user.type(screen.getByLabelText('Dirección'), '  Calle 123  ');
    await user.type(screen.getByLabelText('Obra social'), '  OSDE  ');
    await user.type(screen.getByLabelText('Observaciones'), '  Control médico  ');

    await user.click(screen.getByRole('button', { name: 'Guardar paciente' }));

    await waitFor(() => {
      expect(mocks.enviar).toHaveBeenCalledOnce();
      expect(mocks.crear).toHaveBeenCalledWith({
        persona_id: 42,
        direccion: 'Calle 123',
        obra_social: 'OSDE',
        observaciones: 'Control médico',
      });
    });

    expect(mocks.enviar.mock.calls[0][0]).toEqual(
      expect.objectContaining({
        nombre: 'Juan',
        apellido: 'Pérez',
        dni: '30123456',
      }),
    );
  });
});

describe('Validaciones y adaptadores de pacientes', () => {
  it('acepta un paciente con persona_id válido', () => {
    expect(
      pacienteSchema.safeParse({
        persona_id: 25,
        direccion: 'Calle 123',
        obra_social: 'OSDE',
        observaciones: '',
      }).success,
    ).toBe(true);
  });

  it('rechaza un persona_id negativo', () => {
    expect(
      pacienteSchema.safeParse({ persona_id: -1 }).success,
    ).toBe(false);
  });

  it('valida los datos personales requeridos para el alta', () => {
    expect(
      pacienteAltaSchema.safeParse({
        nombre: '',
        apellido: 'Pérez',
        dni: '30123456',
      }).success,
    ).toBe(false);
  });

  it('convierte los campos vacíos en null al generar el payload', () => {
    expect(
      formularioAPayload({
        persona_id: 25,
        direccion: '  ',
        obra_social: '',
        observaciones: '  ',
      }),
    ).toEqual({
      persona_id: 25,
      direccion: null,
      obra_social: null,
      observaciones: null,
    });
  });

  it('conserva el estado activo al generar el payload', () => {
    expect(
      formularioAPayload({
        persona_id: 25,
        direccion: '',
        obra_social: '',
        observaciones: '',
        activo: false,
      }),
    ).toEqual({
      persona_id: 25,
      direccion: null,
      obra_social: null,
      observaciones: null,
      activo: false,
    });
  });

  it('convierte un paciente a los valores iniciales del formulario', () => {
    expect(
      pacienteAFormulario({
        id: 1,
        persona_id: 25,
        direccion: null,
        obra_social: 'OSDE',
        observaciones: null,
        activo: true,
        creado_en: '2026-01-01',
      }),
    ).toEqual({
      persona_id: 25,
      direccion: '',
      obra_social: 'OSDE',
      observaciones: '',
      activo: true,
    });
  });

  it('arma el nombre completo usando apellido y nombre', () => {
    expect(
      nombreCompleto({
        id: 1,
        persona_id: 25,
        direccion: null,
        obra_social: null,
        observaciones: null,
        activo: true,
        creado_en: '2026-01-01',
        persona: {
          id: 25,
          nombre: 'Juan',
          apellido: 'Pérez',
        } as never,
      }),
    ).toBe('Pérez, Juan');
  });

  it('usa el ID de persona como alternativa si no hay datos personales', () => {
    expect(
      nombreCompleto({
        id: 1,
        persona_id: 25,
        direccion: null,
        obra_social: null,
        observaciones: null,
        activo: true,
        creado_en: '2026-01-01',
      }),
    ).toBe('Persona #25');
  });

  it('arma el payload del perfil usando el ID de persona creado', () => {
    expect(
      altaAPayloadPerfil(
        {
          nombre: 'Juan',
          apellido: 'Pérez',
          dni: '30123456',
          direccion: '  Calle 123 ',
          obra_social: ' OSDE ',
          observaciones: '',
        },
        42,
      ),
    ).toEqual({
      persona_id: 42,
      direccion: 'Calle 123',
      obra_social: 'OSDE',
      observaciones: null,
    });
  });
});
