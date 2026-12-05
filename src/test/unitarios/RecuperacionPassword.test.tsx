import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import RecuperarPasswordPage from '@/features/auth/pages/RecuperarPasswordPage';
import RestablecerPasswordPage from '@/features/auth/pages/RestablecerPasswordPage';

const mocks = vi.hoisted(() => ({
  solicitarRecuperacion: vi.fn(),
  restablecerPassword: vi.fn(),
  obtenerMensajeError: vi.fn(),
}));

vi.mock('@/features/auth/services/auth.service', () => ({
  authService: {
    solicitarRecuperacion: mocks.solicitarRecuperacion,
    restablecerPassword: mocks.restablecerPassword,
  },
}));

vi.mock('@/core/api/errors', () => ({
  obtenerMensajeError: mocks.obtenerMensajeError,
}));

function renderRecuperacion() {
  return render(
    <MemoryRouter initialEntries={['/recuperar-password']}>
      <Routes>
        <Route path="/recuperar-password" element={<RecuperarPasswordPage />} />
        <Route path="/login" element={<h1>Iniciar sesión</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

function renderRestablecimiento(ruta = '/restablecer-password?token=token-valido') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/restablecer-password" element={<RestablecerPasswordPage />} />
        <Route path="/recuperar-password" element={<h1>Recuperar contraseña</h1>} />
        <Route path="/login" element={<h1>Iniciar sesión</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('RecuperarPasswordPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.solicitarRecuperacion.mockResolvedValue({
      mensaje: 'Si el email existe, recibirás un enlace para recuperar tu contraseña',
    });
    mocks.restablecerPassword.mockResolvedValue({
      mensaje: 'La contraseña se actualizó correctamente',
    });
    mocks.obtenerMensajeError.mockImplementation(
      (error: Error) => error.message,
    );
  });

  it('muestra el encabezado, el campo email y el enlace para volver al login', () => {
    renderRecuperacion();

    expect(
      screen.getByRole('heading', { name: 'Recuperar contraseña' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Te enviaremos un enlace por email/),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Enviar enlace' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Volver a iniciar sesión' }),
    ).toHaveAttribute('href', '/login');
  });

  it('valida que el email sea obligatorio', async () => {
    const user = userEvent.setup();
    renderRecuperacion();

    await user.click(screen.getByRole('button', { name: 'Enviar enlace' }));

    expect(await screen.findByText('Ingresá tu email')).toBeInTheDocument();
    expect(mocks.solicitarRecuperacion).not.toHaveBeenCalled();
  });

  it('valida el formato del email', async () => {
    const user = userEvent.setup();
    renderRecuperacion();

    await user.type(screen.getByLabelText('Email'), 'email-invalido');
    await user.click(screen.getByRole('button', { name: 'Enviar enlace' }));

    expect(await screen.findByText('El email no es válido')).toBeInTheDocument();
    expect(mocks.solicitarRecuperacion).not.toHaveBeenCalled();
  });

  it('solicita la recuperación con el email ingresado', async () => {
    const user = userEvent.setup();
    renderRecuperacion();

    await user.type(screen.getByLabelText('Email'), 'usuario@test.com');
    await user.click(screen.getByRole('button', { name: 'Enviar enlace' }));

    await waitFor(() => {
      expect(mocks.solicitarRecuperacion).toHaveBeenCalledWith(
        'usuario@test.com',
      );
    });

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Si el email existe, recibirás un enlace para recuperar tu contraseña',
    );
    expect(screen.getByRole('status')).toHaveClass('aviso-ok');
  });

  it('muestra el error cuando falla la solicitud de recuperación', async () => {
    const user = userEvent.setup();

    mocks.solicitarRecuperacion.mockRejectedValue(
      new Error('No se pudo enviar el email'),
    );
    mocks.obtenerMensajeError.mockReturnValue('No se pudo enviar el email');

    renderRecuperacion();

    await user.type(screen.getByLabelText('Email'), 'usuario@test.com');
    await user.click(screen.getByRole('button', { name: 'Enviar enlace' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'No se pudo enviar el email',
    );
    expect(screen.getByRole('status')).toHaveClass('aviso-error');
  });
});

describe('RestablecerPasswordPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.solicitarRecuperacion.mockResolvedValue({
      mensaje: 'Solicitud recibida',
    });
    mocks.restablecerPassword.mockResolvedValue({
      mensaje: 'La contraseña se actualizó correctamente',
    });
    mocks.obtenerMensajeError.mockImplementation(
      (error: Error) => error.message,
    );
  });

  it('muestra un aviso y un enlace para pedir otro token cuando falta el token', () => {
    renderRestablecimiento('/restablecer-password');

    expect(screen.getByRole('alert')).toHaveTextContent(
      'El enlace no es válido. Pedí uno nuevo para continuar.',
    );
    expect(
      screen.getByRole('link', { name: 'Pedir un enlace nuevo' }),
    ).toHaveAttribute('href', '/recuperar-password');
    expect(
      screen.queryByRole('button', { name: 'Guardar contraseña' }),
    ).not.toBeInTheDocument();
    expect(mocks.restablecerPassword).not.toHaveBeenCalled();
  });

  it('muestra el formulario de nueva contraseña cuando existe un token', () => {
    renderRestablecimiento();

    expect(
      screen.getByRole('heading', { name: 'Nueva contraseña' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Nueva contraseña')).toBeInTheDocument();
    expect(screen.getByLabelText('Repetir contraseña')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Guardar contraseña' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Ir a iniciar sesión' }),
    ).toHaveAttribute('href', '/login');
  });

  it('valida que la nueva contraseña tenga al menos 8 caracteres', async () => {
    const user = userEvent.setup();
    renderRestablecimiento();

    await user.type(screen.getByLabelText('Nueva contraseña'), 'corta');
    await user.type(screen.getByLabelText('Repetir contraseña'), 'corta');
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(
      await screen.findByText('La contraseña debe tener al menos 8 caracteres'),
    ).toBeInTheDocument();
    expect(mocks.restablecerPassword).not.toHaveBeenCalled();
  });

  it('valida que las contraseñas coincidan', async () => {
    const user = userEvent.setup();
    renderRestablecimiento();

    await user.type(screen.getByLabelText('Nueva contraseña'), 'password123');
    await user.type(screen.getByLabelText('Repetir contraseña'), 'password456');
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(
      await screen.findByText('Las contraseñas no coinciden'),
    ).toBeInTheDocument();
    expect(mocks.restablecerPassword).not.toHaveBeenCalled();
  });

  it('restablece la contraseña enviando el token y la nueva contraseña', async () => {
    const user = userEvent.setup();
    renderRestablecimiento('/restablecer-password?token=mi-token');

    await user.type(screen.getByLabelText('Nueva contraseña'), 'password123');
    await user.type(screen.getByLabelText('Repetir contraseña'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    await waitFor(() => {
      expect(mocks.restablecerPassword).toHaveBeenCalledWith(
        'mi-token',
        'password123',
      );
    });

    expect(await screen.findByRole('status')).toHaveTextContent(
      'La contraseña se actualizó correctamente',
    );
    expect(screen.getByRole('status')).toHaveClass('aviso-ok');
    expect(
      screen.getByRole('button', { name: 'Guardar contraseña' }),
    ).toBeDisabled();
  });

  it('muestra el error cuando falla el restablecimiento', async () => {
    const user = userEvent.setup();

    mocks.restablecerPassword.mockRejectedValue(
      new Error('El enlace venció o no es válido'),
    );
    mocks.obtenerMensajeError.mockReturnValue(
      'El enlace venció o no es válido',
    );

    renderRestablecimiento();

    await user.type(screen.getByLabelText('Nueva contraseña'), 'password123');
    await user.type(screen.getByLabelText('Repetir contraseña'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'El enlace venció o no es válido',
    );
    expect(screen.getByRole('status')).toHaveClass('aviso-error');
    expect(
      screen.getByRole('button', { name: 'Guardar contraseña' }),
    ).toBeEnabled();
  });
});
