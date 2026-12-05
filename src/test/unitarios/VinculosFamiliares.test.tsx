import type { ReactNode, ComponentProps } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';

import VinculosPage from '@/features/vinculos-familiares/pages/VinculosPage';
import { VinculoFormModal } from '@/features/vinculos-familiares/components/VinculoFormModal';
import { vinculoSchema } from '@/features/vinculos-familiares/validators/vinculoFamiliar.validator';
import type { VinculoFamiliar } from '@/features/vinculos-familiares/interfaces/vinculoFamiliar.interface';

const mocks = vi.hoisted(() => ({
  rol: 'administrador' as string | null,
  listarVinculos: vi.fn(),
  crearVinculo: vi.fn(),
  regenerarCodigo: vi.fn(),
  activar: vi.fn(),
  desactivar: vi.fn(),
  listarFamiliares: vi.fn(),
  listarPacientes: vi.fn(),
}));

vi.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({ rol: mocks.rol }),
}));

vi.mock('@/features/vinculos-familiares/services/vinculoFamiliar.service', () => ({
  vinculoFamiliarService: {
    listar: mocks.listarVinculos,
    crear: mocks.crearVinculo,
    regenerarCodigo: mocks.regenerarCodigo,
    activar: mocks.activar,
    desactivar: mocks.desactivar,
  },
  urlRegistroConCodigo: (codigo: string) =>
    `${window.location.origin}/registro?codigo=${encodeURIComponent(codigo)}`,
}));

vi.mock('@/features/familiares/services/familiar.service', () => ({
  familiarService: {
    listar: mocks.listarFamiliares,
  },
}));

vi.mock('@/features/pacientes/services/paciente.service', () => ({
  pacienteService: {
    listar: mocks.listarPacientes,
  },
}));

vi.mock('@/features/pacientes/adapters/paciente.adapter', () => ({
  nombreCompleto: (paciente: {
    persona?: { nombre: string; apellido: string };
    persona_id: number;
  }) =>
    paciente.persona
      ? `${paciente.persona.apellido}, ${paciente.persona.nombre}`
      : `Persona #${paciente.persona_id}`,
}));

vi.mock('qrcode.react', () => ({
  QRCodeSVG: ({ value }: { value: string }) => (
    <svg data-testid="codigo-qr" data-value={value} />
  ),
}));

const familiar = {
  id: 10,
  persona_id: 20,
  persona: {
    id: 20,
    nombre: 'Laura',
    apellido: 'Gómez',
    dni: '30123456',
    fecha_nacimiento: null,
    telefono: '2911234567',
  },
};

const paciente = {
  id: 30,
  persona_id: 40,
  direccion: null,
  obra_social: null,
  observaciones: null,
  activo: true,
  creado_en: '2026-01-01T10:00:00.000Z',
  persona: {
    id: 40,
    nombre: 'Carlos',
    apellido: 'Pérez',
    dni: '30111222',
    fecha_nacimiento: null,
    telefono: null,
  },
};

const vinculoDisponible: VinculoFamiliar = {
  id: 1,
  familiar_id: 10,
  paciente_id: 30,
  parentesco: 'Hija',
  es_contacto_principal: true,
  codigo_vinculacion: 'ABC123',
  codigo_usado: false,
  expira_en: '2099-12-31T23:59:59.000Z',
  activo: true,
  creado_en: '2026-01-01T10:00:00.000Z',
  familiar,
  paciente,
};

const vinculoUsado: VinculoFamiliar = {
  ...vinculoDisponible,
  id: 2,
  codigo_usado: true,
};

const vinculoVencido: VinculoFamiliar = {
  ...vinculoDisponible,
  id: 3,
  expira_en: '2020-01-01T00:00:00.000Z',
};

const vinculoInactivo: VinculoFamiliar = {
  ...vinculoDisponible,
  id: 4,
  activo: false,
};

const respuestaCodigo = {
  mensaje: 'Código generado correctamente',
  vinculo: {
    codigo_vinculacion: 'NUEVO123',
    expira_en: '2099-12-31T23:59:59.000Z',
  },
};

function crearQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

function renderConQueryClient(ui: ReactNode) {
  const queryClient = crearQueryClient();

  return render(
    <QueryClientProvider client={queryClient}>
      {ui}
    </QueryClientProvider>,
  );
}

function renderPagina() {
  return renderConQueryClient(<VinculosPage />);
}

function renderFormulario(
  props?: Partial<ComponentProps<typeof VinculoFormModal>>,
) {
  const onCerrar = vi.fn();
  const onEnviar = vi.fn();

  renderConQueryClient(
    <VinculoFormModal
      abierto
      enviando={false}
      error={null}
      onCerrar={onCerrar}
      onEnviar={onEnviar}
      {...props}
    />,
  );

  return { onCerrar, onEnviar };
}

async function cargarOpcionesFormulario() {
  await waitFor(() => {
    expect(
      screen.getByRole('option', { name: 'Gómez, Laura' }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole('option', { name: 'Pérez, Carlos' }),
    ).toBeInTheDocument();
  });
}

describe('Vínculos Familiares', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.rol = 'administrador';

    mocks.listarVinculos.mockResolvedValue([vinculoDisponible]);
    mocks.crearVinculo.mockResolvedValue(respuestaCodigo);
    mocks.regenerarCodigo.mockResolvedValue(respuestaCodigo);
    mocks.activar.mockResolvedValue({});
    mocks.desactivar.mockResolvedValue({});
    mocks.listarFamiliares.mockResolvedValue([familiar]);
    mocks.listarPacientes.mockResolvedValue([paciente]);
  });

  describe('VinculosPage', () => {
    it('muestra el encabezado y la descripción', async () => {
      renderPagina();

      expect(
        screen.getByRole('heading', { name: 'Vínculos y códigos QR' }),
      ).toBeInTheDocument();

      expect(
        screen.getByText(/Cada vínculo genera un código de un solo uso/),
      ).toBeInTheDocument();

      await screen.findByText('Gómez, Laura');
    });

    it('muestra los datos de los vínculos registrados', async () => {
      renderPagina();

      expect(await screen.findByText('Gómez, Laura')).toBeInTheDocument();
      expect(screen.getByText('Pérez, Carlos')).toBeInTheDocument();
      expect(screen.getByText('Hija')).toBeInTheDocument();
      expect(screen.getByText('Sí')).toBeInTheDocument();
      expect(screen.getByText('Disponible')).toBeInTheDocument();
    });

    it('muestra el estado de carga', () => {
      mocks.listarVinculos.mockReturnValue(new Promise(() => {}));

      renderPagina();

      expect(screen.getByRole('status')).toHaveTextContent('Cargando');
    });

    it('muestra un mensaje cuando no existen vínculos', async () => {
      mocks.listarVinculos.mockResolvedValue([]);

      renderPagina();

      expect(
        await screen.findByText('Todavía no hay vínculos.'),
      ).toBeInTheDocument();
    });

    it('muestra un mensaje cuando falla la consulta', async () => {
      mocks.listarVinculos.mockRejectedValue(
        new Error('Error de conexión'),
      );

      renderPagina();

      expect(
        await screen.findByText('No se pudo cargar la información'),
      ).toBeInTheDocument();
    });

    it('muestra los diferentes estados de los vínculos', async () => {
      mocks.listarVinculos.mockResolvedValue([
        vinculoDisponible,
        vinculoUsado,
        vinculoVencido,
        vinculoInactivo,
      ]);

      renderPagina();

      expect(await screen.findByText('Disponible')).toBeInTheDocument();
      expect(screen.getByText('Usado')).toBeInTheDocument();
      expect(screen.getByText('Vencido')).toBeInTheDocument();
      expect(screen.getByText('Inactivo')).toBeInTheDocument();
    });

    it('permite iniciar la creación de un vínculo', async () => {
      const user = userEvent.setup();

      renderPagina();

      await user.click(
        screen.getByRole('button', { name: 'Nuevo vínculo' }),
      );

      expect(
        screen.getByRole('dialog', { name: 'Nuevo vínculo familiar' }),
      ).toBeInTheDocument();
    });

    it('permite regenerar el QR de un vínculo activo y sin usar', async () => {
      const user = userEvent.setup();

      renderPagina();

      await screen.findByText('Gómez, Laura');

      await user.click(
        screen.getByRole('button', { name: 'Generar nuevo QR' }),
      );

      expect(
        screen.getByRole('dialog', { name: 'Generar nuevo QR' }),
      ).toBeInTheDocument();

      expect(
        screen.getByText(/Se invalidará el código anterior/),
      ).toBeInTheDocument();
    });

    it('no permite regenerar el QR de un vínculo usado', async () => {
      mocks.listarVinculos.mockResolvedValue([vinculoUsado]);

      renderPagina();

      await screen.findByText('Usado');

      expect(
        screen.queryByRole('button', { name: 'Generar nuevo QR' }),
      ).not.toBeInTheDocument();
    });

    it('permite regenerar el QR de un vínculo vencido si está activo y sin usar', async () => {
      mocks.listarVinculos.mockResolvedValue([vinculoVencido]);

      renderPagina();

      await screen.findByText('Vencido');

      expect(
        screen.getByRole('button', { name: 'Generar nuevo QR' }),
      ).toBeInTheDocument();
    });

    it('permite desactivar vínculos al administrador', async () => {
      const user = userEvent.setup();

      renderPagina();

      await screen.findByText('Disponible');

      await user.click(
        screen.getByRole('button', { name: 'Desactivar' }),
      );

      await waitFor(() => {
        expect(mocks.desactivar).toHaveBeenCalledWith(1);
      });
    });

    it('permite activar vínculos inactivos al administrador', async () => {
      const user = userEvent.setup();

      mocks.listarVinculos.mockResolvedValue([vinculoInactivo]);

      renderPagina();

      await screen.findByText('Inactivo');

      await user.click(
        screen.getByRole('button', { name: 'Activar' }),
      );

      await waitFor(() => {
        expect(mocks.activar).toHaveBeenCalledWith(4);
      });
    });

    it('no muestra acciones de activar o desactivar a secretaria', async () => {
      mocks.rol = 'secretaria';

      renderPagina();

      await screen.findByText('Disponible');

      expect(
        screen.queryByRole('button', { name: 'Desactivar' }),
      ).not.toBeInTheDocument();

      expect(
        screen.queryByRole('button', { name: 'Activar' }),
      ).not.toBeInTheDocument();
    });

    it('crea un vínculo y muestra el código QR', async () => {
      const user = userEvent.setup();

      renderPagina();

      await user.click(
        screen.getByRole('button', { name: 'Nuevo vínculo' }),
      );

      await cargarOpcionesFormulario();

      await user.selectOptions(
        screen.getByLabelText('Familiar'),
        '10',
      );

      await user.selectOptions(
        screen.getByLabelText('Paciente'),
        '30',
      );

      await user.type(
        screen.getByLabelText('Parentesco'),
        'Hija',
      );

      await user.click(
        screen.getByRole('checkbox', {
          name: 'Es el contacto principal',
        }),
      );

      await user.click(
        screen.getByRole('button', { name: 'Crear vínculo' }),
      );

      await waitFor(() => {
        expect(mocks.crearVinculo.mock.calls[0][0]).toEqual({
          familiar_id: 10,
          paciente_id: 30,
          parentesco: 'Hija',
          es_contacto_principal: true,
        });
      });

      expect(
        await screen.findByRole('dialog', {
          name: 'Código de vinculación',
        }),
      ).toBeInTheDocument();

      expect(screen.getByTestId('codigo-qr')).toHaveAttribute(
        'data-value',
        `${window.location.origin}/registro?codigo=NUEVO123`,
      );

      expect(screen.getByText('NUEVO123')).toBeInTheDocument();
    });

    it('regenera el código al confirmar la operación', async () => {
      const user = userEvent.setup();

      renderPagina();

      await screen.findByText('Disponible');

      await user.click(
        screen.getByRole('button', { name: 'Generar nuevo QR' }),
      );

      await user.click(
        screen.getByRole('button', { name: 'Generar' }),
      );

      await waitFor(() => {
        expect(mocks.regenerarCodigo).toHaveBeenCalledWith(1);
      });

      expect(
        await screen.findByRole('dialog', {
          name: 'Código de vinculación',
        }),
      ).toBeInTheDocument();

      expect(screen.getByText('NUEVO123')).toBeInTheDocument();
    });

    it('muestra un error cuando falla la creación del vínculo', async () => {
      const user = userEvent.setup();

      mocks.crearVinculo.mockRejectedValue(
        new Error('No se pudo crear el vínculo'),
      );

      renderPagina();

      await user.click(
        screen.getByRole('button', { name: 'Nuevo vínculo' }),
      );

      await cargarOpcionesFormulario();

      await user.selectOptions(
        screen.getByLabelText('Familiar'),
        '10',
      );

      await user.selectOptions(
        screen.getByLabelText('Paciente'),
        '30',
      );

      await user.type(
        screen.getByLabelText('Parentesco'),
        'Hija',
      );

      await user.click(
        screen.getByRole('button', { name: 'Crear vínculo' }),
      );

      expect(await screen.findByRole('alert')).toBeInTheDocument();
    });

    it('cierra el modal del QR', async () => {
      const user = userEvent.setup();

      mocks.listarVinculos.mockResolvedValue([]);

      renderPagina();

      await user.click(
        screen.getByRole('button', { name: 'Nuevo vínculo' }),
      );

      await cargarOpcionesFormulario();

      await user.selectOptions(
        screen.getByLabelText('Familiar'),
        '10',
      );

      await user.selectOptions(
        screen.getByLabelText('Paciente'),
        '30',
      );

      await user.type(
        screen.getByLabelText('Parentesco'),
        'Hija',
      );

      await user.click(
        screen.getByRole('button', { name: 'Crear vínculo' }),
      );

      await screen.findByRole('dialog', {
        name: 'Código de vinculación',
      });

      await user.click(
        screen.getByRole('button', { name: 'Cerrar' }),
      );

      expect(
        screen.queryByRole('dialog', {
          name: 'Código de vinculación',
        }),
      ).not.toBeInTheDocument();
    });
  });

  describe('VinculoFormModal', () => {
    it('muestra los campos del formulario', async () => {
      renderFormulario();

      await cargarOpcionesFormulario();

      expect(screen.getByLabelText('Familiar')).toBeInTheDocument();
      expect(screen.getByLabelText('Paciente')).toBeInTheDocument();
      expect(screen.getByLabelText('Parentesco')).toBeInTheDocument();

      expect(
        screen.getByRole('checkbox', {
          name: 'Es el contacto principal',
        }),
      ).toBeInTheDocument();
    });

    it('deshabilita el botón mientras se envía el formulario', async () => {
      renderFormulario({ enviando: true });

      await cargarOpcionesFormulario();

      expect(
        screen.getByRole('button', { name: 'Creando…' }),
      ).toBeDisabled();
    });

    it('muestra el error recibido desde el componente padre', async () => {
      renderFormulario({
        error: 'No se pudo guardar el vínculo',
      });

      await cargarOpcionesFormulario();

      expect(screen.getByRole('alert')).toHaveTextContent(
        'No se pudo guardar el vínculo',
      );
    });

    it('no envía el formulario cuando faltan campos obligatorios', async () => {
      const user = userEvent.setup();
      const { onEnviar } = renderFormulario();

      await cargarOpcionesFormulario();

      await user.click(
        screen.getByRole('button', { name: 'Crear vínculo' }),
      );

      const errores = await screen.findAllByRole('alert');
      const mensajes = errores.map((error) => error.textContent);

      expect(mensajes).toContain('Elegí un familiar');
      expect(mensajes).toContain('Elegí un paciente');
      expect(mensajes).toContain('Ingresá el parentesco');

      expect(onEnviar).not.toHaveBeenCalled();
    });

    it('envía los datos válidos del formulario', async () => {
      const user = userEvent.setup();
      const { onEnviar } = renderFormulario();

      await cargarOpcionesFormulario();

      await user.selectOptions(
        screen.getByLabelText('Familiar'),
        '10',
      );

      await user.selectOptions(
        screen.getByLabelText('Paciente'),
        '30',
      );

      await user.type(
        screen.getByLabelText('Parentesco'),
        'Hijo',
      );

      await user.click(
        screen.getByRole('button', { name: 'Crear vínculo' }),
      );

      await waitFor(() => {
        expect(onEnviar.mock.calls[0][0]).toEqual({
          familiar_id: 10,
          paciente_id: 30,
          parentesco: 'Hijo',
          es_contacto_principal: false,
        });
      });
    });

    it('permite cancelar el formulario', async () => {
      const user = userEvent.setup();
      const { onCerrar } = renderFormulario();

      await cargarOpcionesFormulario();

      await user.click(
        screen.getByRole('button', { name: 'Cancelar' }),
      );

      expect(onCerrar).toHaveBeenCalledTimes(1);
    });

    it('muestra un mensaje cuando no hay familiares disponibles', async () => {
      mocks.listarFamiliares.mockResolvedValue([]);

      renderFormulario();

      expect(
        await screen.findByText(
          'No hay familiares registrados para vincular.',
        ),
      ).toBeInTheDocument();

      expect(
        screen.getByRole('button', { name: 'Crear vínculo' }),
      ).toBeDisabled();
    });

    it('muestra un error cuando no se pueden cargar los familiares', async () => {
      mocks.listarFamiliares.mockRejectedValue(
        new Error('Error al cargar familiares'),
      );

      renderFormulario();

      expect(
        await screen.findByText(/No se pudieron cargar los familiares/),
      ).toBeInTheDocument();

      expect(
        screen.getByRole('button', { name: 'Reintentar' }),
      ).toBeInTheDocument();

      expect(
        screen.getByRole('button', { name: 'Crear vínculo' }),
      ).toBeDisabled();
    });

    it('muestra un error cuando no se pueden cargar los pacientes', async () => {
      mocks.listarPacientes.mockRejectedValue(
        new Error('Error al cargar pacientes'),
      );

      renderFormulario();

      expect(
        await screen.findByText(/No se pudieron cargar los pacientes/),
      ).toBeInTheDocument();

      expect(
        screen.getByRole('button', { name: 'Crear vínculo' }),
      ).toBeDisabled();
    });
  });

  describe('vinculoSchema', () => {
    it('acepta datos válidos', () => {
      const resultado = vinculoSchema.safeParse({
        familiar_id: 10,
        paciente_id: 30,
        parentesco: 'Hija',
        es_contacto_principal: true,
      });

      expect(resultado.success).toBe(true);
    });

    it('rechaza un familiar con ID cero', () => {
      const resultado = vinculoSchema.safeParse({
        familiar_id: 0,
        paciente_id: 30,
        parentesco: 'Hija',
      });

      expect(resultado.success).toBe(false);
    });

    it('rechaza un paciente con ID negativo', () => {
      const resultado = vinculoSchema.safeParse({
        familiar_id: 10,
        paciente_id: -1,
        parentesco: 'Hija',
      });

      expect(resultado.success).toBe(false);
    });

    it('rechaza IDs decimales', () => {
      const resultado = vinculoSchema.safeParse({
        familiar_id: 10.5,
        paciente_id: 30,
        parentesco: 'Hija',
      });

      expect(resultado.success).toBe(false);
    });

    it('rechaza un parentesco vacío', () => {
      const resultado = vinculoSchema.safeParse({
        familiar_id: 10,
        paciente_id: 30,
        parentesco: '',
      });

      expect(resultado.success).toBe(false);
    });

    it('permite omitir el contacto principal', () => {
      const resultado = vinculoSchema.safeParse({
        familiar_id: 10,
        paciente_id: 30,
        parentesco: 'Hijo',
      });

      expect(resultado.success).toBe(true);
    });
  });
});
