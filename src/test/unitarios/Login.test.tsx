import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import LoginPage from '@/features/auth/pages/LoginPage';

const mocks = vi.hoisted(() => ({
  iniciarSesion: vi.fn(),
  obtenerCodigoError: vi.fn(),
  obtenerMensajeError: vi.fn(),
  usuario: null as { id: number } | null,
}));

vi.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({
    usuario: mocks.usuario,
    iniciarSesion: mocks.iniciarSesion,
  }),
}));

vi.mock('@/core/api/errors', () => ({
  obtenerCodigoError: mocks.obtenerCodigoError,
  obtenerMensajeError: mocks.obtenerMensajeError,
}));

vi.mock('@/shared/components/Recaptcha', () => ({
  Recaptcha: ({ onChange }: { onChange: (token: string | null) => void }) => (
    <button type="button" onClick={() => onChange('captcha-token')}>
      Completar reCAPTCHA
    </button>
  ),
}));

function Ubicacion() {
  const location = useLocation();

  return (
    <div data-testid="ubicacion">
      {location.pathname}
      {location.search}
    </div>
  );
}

function renderLogin(rutaInicial = '/login') {
  return render(
    <MemoryRouter initialEntries={[rutaInicial]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<h1>Inicio</h1>} />
        <Route path="/verificar-email" element={<Ubicacion />} />
      </Routes>
    </MemoryRouter>,
  );
}

async function completarFormulario(
  email = 'usuario@test.com',
  password = 'password123',
) {
  const user = userEvent.setup();

  await user.type(screen.getByLabelText('Email'), email);
  await user.type(screen.getByLabelText('Contraseña'), password);

  return user;
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.usuario = null;
    mocks.obtenerCodigoError.mockReturnValue(null);
    mocks.obtenerMensajeError.mockImplementation(
      (error: Error) => error.message,
    );
    mocks.iniciarSesion.mockResolvedValue(undefined);
  });

  it('muestra el encabezado y los campos del formulario', () => {
    renderLogin();

    expect(
      screen.getByRole('heading', { name: 'Iniciar sesión' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Contraseña')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Ingresar' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Olvidé mi contraseña' }),
    ).toHaveAttribute('href', '/recuperar-password');
    expect(
      screen.getByRole('link', { name: 'Crear mi cuenta' }),
    ).toHaveAttribute('href', '/registro');
  });

  it('muestra errores si se envía el formulario vacío', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByText('Ingresá tu email')).toBeInTheDocument();
    expect(screen.getByText('Ingresá tu contraseña')).toBeInTheDocument();
    expect(mocks.iniciarSesion).not.toHaveBeenCalled();
  });

  it('valida el formato del email', async () => {
    const user = userEvent.setup();
    renderLogin();

    await user.type(screen.getByLabelText('Email'), 'email-invalido');
    await user.type(screen.getByLabelText('Contraseña'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByText('El email no es válido')).toBeInTheDocument();
    expect(mocks.iniciarSesion).not.toHaveBeenCalled();
  });

  it('no inicia sesión si no se completó el reCAPTCHA', async () => {
    const user = userEvent.setup();
    renderLogin();

    await completarFormulario();
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Completá el reCAPTCHA para continuar');
    expect(mocks.iniciarSesion).not.toHaveBeenCalled();
  });

  it('inicia sesión y redirige al inicio cuando los datos son correctos', async () => {
    const user = userEvent.setup();
    renderLogin();

    await completarFormulario();
    await user.click(screen.getByRole('button', { name: 'Completar reCAPTCHA' }));
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    await waitFor(() => {
      expect(mocks.iniciarSesion).toHaveBeenCalledWith(
        'usuario@test.com',
        'password123',
        'captcha-token',
      );
    });

    expect(await screen.findByRole('heading', { name: 'Inicio' })).toBeInTheDocument();
  });

  it('muestra el mensaje devuelto cuando falla el inicio de sesión', async () => {
    const user = userEvent.setup();
    mocks.iniciarSesion.mockRejectedValue(new Error('Credenciales incorrectas'));
    mocks.obtenerMensajeError.mockReturnValue('Credenciales incorrectas');

    renderLogin();

    await completarFormulario();
    await user.click(screen.getByRole('button', { name: 'Completar reCAPTCHA' }));
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Credenciales incorrectas',
    );
  });

  it('redirige a verificar email cuando la cuenta todavía no está verificada', async () => {
    const user = userEvent.setup();
    const error = new Error('Email no verificado');

    mocks.iniciarSesion.mockRejectedValue(error);
    mocks.obtenerCodigoError.mockReturnValue('EMAIL_NO_VERIFICADO');

    renderLogin();

    await completarFormulario('usuario@test.com');
    await user.click(screen.getByRole('button', { name: 'Completar reCAPTCHA' }));
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByTestId('ubicacion')).toHaveTextContent(
      '/verificar-email?email=usuario%40test.com',
    );
  });

  it('redirige al inicio si ya existe un usuario autenticado', () => {
    mocks.usuario = { id: 1 };

    renderLogin();

    expect(screen.getByRole('heading', { name: 'Inicio' })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Iniciar sesión' }),
    ).not.toBeInTheDocument();
  });

  it('muestra el error de conexión cuando falla la autenticación sin respuesta del servidor', async () => {
    const user = userEvent.setup();

    mocks.iniciarSesion.mockRejectedValue(new Error('Error de conexión'));
    mocks.obtenerMensajeError.mockReturnValue(
      'No se pudo conectar con el servidor',
    );

    renderLogin();

    await completarFormulario();
    await user.click(screen.getByRole('button', { name: 'Completar reCAPTCHA' }));
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo conectar con el servidor',
    );
  });
});
