import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Rol } from '@/core/permissions/roles';
import UsuariosPage from '@/features/usuarios/pages/UsuariosPage';

const mocks = vi.hoisted(() => ({
  rol: 'administrador' as string | null,
  usuarioActual: { id: 1 } as { id: number } | null,
  listar: vi.fn(),
  crear: vi.fn(),
  actualizar: vi.fn(),
  activar: vi.fn(),
  desactivar: vi.fn(),
}));

vi.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({
    usuario: mocks.usuarioActual,
    rol: mocks.rol,
  }),
}));

vi.mock('@/features/usuarios/services/usuario.service', () => ({
  usuarioService: {
    listar: mocks.listar,
    crear: mocks.crear,
    actualizar: mocks.actualizar,
    activar: mocks.activar,
    desactivar: mocks.desactivar,
  },
}));

type ValoresPrueba = {
  nombre: string;
  apellido: string;
  dni: string;
  fecha_nacimiento: string | null;
  telefono: string | null;
  email: string;
  rol: Rol;
  password?: string;
};

vi.mock('@/features/usuarios/components/UsuarioFormModal', () => ({
  UsuarioFormModal: ({
    abierto,
    usuario,
    rolesPermitidos,
    enviando,
    error,
    onCerrar,
    onEnviar,
  }: {
    abierto: boolean;
    usuario: { id: number } | null;
    rolesPermitidos?: Rol[];
    enviando: boolean;
    error: string | null;
    onCerrar: () => void;
    onEnviar: (valores: ValoresPrueba) => void;
  }) =>
    abierto ? (
      <div role="dialog" aria-label={usuario ? 'Editar usuario' : 'Nuevo usuario'}>
        <p>{usuario ? 'Edición' : 'Alta'}</p>
        <p>
          Roles permitidos: {rolesPermitidos?.join(', ') ?? 'todos'}
        </p>
        {error && <p role="alert">{error}</p>}
        <button
          disabled={enviando}
          onClick={() =>
            onEnviar({
              nombre: 'Laura',
              apellido: 'Gómez',
              dni: '30123456',
              fecha_nacimiento: null,
              telefono: null,
              email: 'laura@example.com',
              rol: rolesPermitidos?.[0] ?? 'administrador',
              password: usuario ? undefined : 'Password123',
            })
          }
        >
          {usuario ? 'Enviar edición prueba' : 'Enviar alta prueba'}
        </button>
        <button onClick={onCerrar}>Cerrar modal</button>
      </div>
    ) : null,
}));

const usuarioAdmin = {
  id: 1,
  persona_id: 10,
  email: 'admin@example.com',
  rol: 'administrador' as const,
  activo: true,
  persona: {
    id: 10,
    nombre: 'Ricardo',
    apellido: 'Pérez',
    dni: '30111222',
    fecha_nacimiento: null,
    telefono: null,
  },
};

const usuarioCuidadora = {
  id: 2,
  persona_id: 20,
  email: 'laura@example.com',
  rol: 'cuidadora' as const,
  activo: true,
  persona: {
    id: 20,
    nombre: 'Laura',
    apellido: 'Gómez',
    dni: '30222333',
    fecha_nacimiento: null,
    telefono: '2911234567',
  },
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
        <UsuariosPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('UsuariosPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.rol = 'administrador';
    mocks.usuarioActual = { id: 1 };

    mocks.listar.mockResolvedValue([usuarioAdmin, usuarioCuidadora]);
    mocks.crear.mockResolvedValue({ mensaje: 'Usuario creado correctamente' });
    mocks.actualizar.mockResolvedValue({ mensaje: 'Usuario actualizado correctamente' });
    mocks.activar.mockResolvedValue({ mensaje: 'Usuario activado correctamente' });
    mocks.desactivar.mockResolvedValue({ mensaje: 'Usuario desactivado correctamente' });
  });

  it('muestra el encabezado y el listado de usuarios', async () => {
    renderPagina();

    expect(
      screen.getByRole('heading', { name: 'Usuarios' }),
    ).toBeInTheDocument();

    expect(await screen.findByText('Pérez, Ricardo')).toBeInTheDocument();
    expect(screen.getByText('Gómez, Laura')).toBeInTheDocument();
    expect(screen.getByText('admin@example.com')).toBeInTheDocument();
    expect(screen.getByText('laura@example.com')).toBeInTheDocument();
  });

  it('muestra el estado de carga', () => {
    mocks.listar.mockReturnValue(new Promise(() => {}));

    renderPagina();

    expect(screen.getByText('Cargando…')).toBeInTheDocument();
  });

  it('muestra un mensaje cuando falla la consulta', async () => {
    mocks.listar.mockRejectedValue(new Error('Error de conexión'));

    renderPagina();

    expect(
      await screen.findByText('No se pudo cargar la información'),
    ).toBeInTheDocument();
  });

  it('muestra un mensaje cuando no hay usuarios', async () => {
    mocks.listar.mockResolvedValue([]);

    renderPagina();

    expect(
      await screen.findByText('Todavía no hay usuarios.'),
    ).toBeInTheDocument();
  });

  it('permite buscar por nombre', async () => {
    const user = userEvent.setup();

    renderPagina();

    await screen.findByText('Pérez, Ricardo');

    await user.type(screen.getByLabelText('Buscar usuarios'), 'Laura');

    expect(screen.getByText('Gómez, Laura')).toBeInTheDocument();
    expect(screen.queryByText('Pérez, Ricardo')).not.toBeInTheDocument();
  });

  it('permite buscar por email', async () => {
    const user = userEvent.setup();

    renderPagina();

    await screen.findByText('Pérez, Ricardo');

    await user.type(
      screen.getByLabelText('Buscar usuarios'),
      'admin@example.com',
    );

    expect(screen.getByText('admin@example.com')).toBeInTheDocument();
    expect(screen.queryByText('laura@example.com')).not.toBeInTheDocument();
  });

  it('permite buscar por DNI', async () => {
    const user = userEvent.setup();

    renderPagina();

    await screen.findByText('Pérez, Ricardo');

    await user.type(
      screen.getByLabelText('Buscar usuarios'),
      '30222333',
    );

    expect(screen.getByText('Gómez, Laura')).toBeInTheDocument();
    expect(screen.queryByText('Pérez, Ricardo')).not.toBeInTheDocument();
  });

  it('permite buscar sin distinguir mayúsculas ni acentos', async () => {
    const user = userEvent.setup();

    renderPagina();

    await screen.findByText('Pérez, Ricardo');

    await user.type(
      screen.getByLabelText('Buscar usuarios'),
      'GOMEZ',
    );

    expect(screen.getByText('Gómez, Laura')).toBeInTheDocument();
    expect(screen.queryByText('Pérez, Ricardo')).not.toBeInTheDocument();
  });

  it('muestra un mensaje cuando la búsqueda no tiene coincidencias', async () => {
    const user = userEvent.setup();

    renderPagina();

    await screen.findByText('Pérez, Ricardo');

    await user.type(
      screen.getByLabelText('Buscar usuarios'),
      'NoExiste',
    );

    expect(
      screen.getByText('No se encontraron usuarios que coincidan con la búsqueda.'),
    ).toBeInTheDocument();
  });

  it('permite abrir el formulario de alta', async () => {
    const user = userEvent.setup();

    renderPagina();

    await user.click(
      screen.getByRole('button', { name: 'Nuevo usuario' }),
    );

    expect(
      screen.getByRole('dialog', { name: 'Nuevo usuario' }),
    ).toBeInTheDocument();
  });

  it('crea un usuario y muestra el mensaje de éxito', async () => {
    const user = userEvent.setup();

    renderPagina();

    await user.click(
      screen.getByRole('button', { name: 'Nuevo usuario' }),
    );

    await user.click(
      screen.getByRole('button', { name: 'Enviar alta prueba' }),
    );

    await waitFor(() => {
      expect(mocks.crear).toHaveBeenCalledWith(
        expect.objectContaining({
          nombre: 'Laura',
          apellido: 'Gómez',
          email: 'laura@example.com',
          rol: 'administrador',
          password: 'Password123',
        }),
      );
    });

    expect(
      await screen.findByText('Usuario creado correctamente'),
    ).toBeInTheDocument();
  });

  it('permite editar un usuario', async () => {
    const user = userEvent.setup();

    renderPagina();

    await screen.findByText('Pérez, Ricardo');

    const botonesEditar = screen.getAllByRole('button', { name: 'Editar' });
    await user.click(botonesEditar[0]);

    expect(
      screen.getByRole('dialog', { name: 'Editar usuario' }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Enviar edición prueba' }),
    );

    await waitFor(() => {
      expect(mocks.actualizar).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          nombre: 'Laura',
          email: 'laura@example.com',
        }),
      );
    });
  });

  it('muestra un error cuando falla la creación', async () => {
    const user = userEvent.setup();

    mocks.crear.mockRejectedValue(new Error('No se pudo crear el usuario'));

    renderPagina();

    await user.click(
      screen.getByRole('button', { name: 'Nuevo usuario' }),
    );

    await user.click(
      screen.getByRole('button', { name: 'Enviar alta prueba' }),
    );

    expect(
      await screen.findByRole('alert'),
    ).toBeInTheDocument();
  });

  it('permite desactivar otro usuario', async () => {
    const user = userEvent.setup();

    renderPagina();

    await screen.findByText('Gómez, Laura');

    const botones = screen.getAllByRole('button', { name: 'Desactivar' });
    await user.click(botones[1]);

    await waitFor(() => {
      expect(mocks.desactivar).toHaveBeenCalledWith(2);
    });
  });

  it('no permite desactivar la propia cuenta activa', async () => {
    renderPagina();

    await screen.findByText('Pérez, Ricardo');

    const botones = screen.getAllByRole('button', { name: 'Desactivar' });

    expect(botones[0]).toBeDisabled();
    expect(mocks.desactivar).not.toHaveBeenCalled();
  });

  it('permite activar un usuario inactivo', async () => {
    const user = userEvent.setup();

    mocks.listar.mockResolvedValue([
      usuarioAdmin,
      { ...usuarioCuidadora, activo: false },
    ]);

    renderPagina();

    await screen.findByText('Gómez, Laura');

    await user.click(
      screen.getByRole('button', { name: 'Activar' }),
    );

    await waitFor(() => {
      expect(mocks.activar).toHaveBeenCalledWith(2);
    });
  });

  it('muestra únicamente cuentas de cuidadoras para secretaria', async () => {
    mocks.rol = 'secretaria';
    mocks.usuarioActual = { id: 99 };

    renderPagina();

    expect(await screen.findByText('Gómez, Laura')).toBeInTheDocument();
    expect(screen.queryByText('Pérez, Ricardo')).not.toBeInTheDocument();
    expect(screen.queryByText('admin@example.com')).not.toBeInTheDocument();
  });

  it('muestra el formulario limitado al rol cuidadora para secretaria', async () => {
    const user = userEvent.setup();

    mocks.rol = 'secretaria';

    renderPagina();

    await user.click(
      screen.getByRole('button', { name: 'Nueva cuidadora' }),
    );

    expect(
      screen.getByText('Roles permitidos: cuidadora'),
    ).toBeInTheDocument();
  });

  it('muestra el enlace para crear pacientes a secretaria', () => {
    mocks.rol = 'secretaria';

    renderPagina();

    expect(
      screen.getByRole('link', { name: 'Nuevo paciente' }),
    ).toHaveAttribute('href', '/pacientes/nuevo');
  });

  it('cierra el formulario al cancelar', async () => {
    const user = userEvent.setup();

    renderPagina();

    await user.click(
      screen.getByRole('button', { name: 'Nuevo usuario' }),
    );

    await user.click(
      screen.getByRole('button', { name: 'Cerrar modal' }),
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
