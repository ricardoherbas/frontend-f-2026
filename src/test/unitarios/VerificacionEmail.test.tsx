import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import VerificarEmailPage from '@/features/auth/pages/VerificarEmailPage';

const mocks = vi.hoisted(() => ({
  verificarEmail: vi.fn(),
  reenviarCodigo: vi.fn(),
  obtenerMensajeError: vi.fn(),
}));

vi.mock('@/features/auth/services/auth.service', () => ({
  authService: {
    verificarEmail: mocks.verificarEmail,
    reenviarCodigo: mocks.reenviarCodigo,
  },
}));

vi.mock('@/core/api/errors', () => ({
  obtenerMensajeError: mocks.obtenerMensajeError,
}));

function renderVerificacion(rutaInicial = '/verificar-email') {
  return render(
    <MemoryRouter initialEntries={[rutaInicial]}>
      <Routes>
        <Route path="/verificar-email" element={<VerificarEmailPage />} />
        <Route path="/login" element={<h1>Iniciar sesión</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('VerificarEmailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.verificarEmail.mockResolvedValue({
      mensaje: 'Email verificado correctamente',
    });
    mocks.reenviarCodigo.mockResolvedValue({
      mensaje: 'Código enviado correctamente',
    });
    mocks.obtenerMensajeError.mockImplementation(
      (error: Error) => error.message,
    );
  });

  it('muestra el encabezado y los campos de verificación', () => {
    renderVerificacion();

    expect(
      screen.getByRole('heading', { name: 'Verificá tu email' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Código de verificación')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Verificar email' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Reenviar código' }),
    ).toBeInTheDocument();
  });

  it('precarga el email recibido por parámetro', () => {
    renderVerificacion('/verificar-email?email=juan%40test.com');

    expect(screen.getByLabelText('Email')).toHaveValue('juan@test.com');
    expect(
      screen.getByText(/Te enviamos un código de 6 dígitos a juan@test.com/),
    ).toBeInTheDocument();
  });

  it('muestra el texto general cuando no recibe un email por parámetro', () => {
    renderVerificacion();

    expect(
      screen.getByText(/Ingresá tu email y el código de 6 dígitos/),
    ).toBeInTheDocument();
  });

  it('valida que el email sea obligatorio', async () => {
    const user = userEvent.setup();
    renderVerificacion();

    await user.type(screen.getByLabelText('Código de verificación'), '123456');
    await user.click(screen.getByRole('button', { name: 'Verificar email' }));

    expect(await screen.findByText('Ingresá tu email')).toBeInTheDocument();
    expect(mocks.verificarEmail).not.toHaveBeenCalled();
  });

  it('valida el formato del email', async () => {
    const user = userEvent.setup();
    renderVerificacion();

    await user.type(screen.getByLabelText('Email'), 'email-invalido');
    await user.type(screen.getByLabelText('Código de verificación'), '123456');
    await user.click(screen.getByRole('button', { name: 'Verificar email' }));

    expect(await screen.findByText('El email no es válido')).toBeInTheDocument();
    expect(mocks.verificarEmail).not.toHaveBeenCalled();
  });

  it('valida que el código tenga seis dígitos', async () => {
    const user = userEvent.setup();
    renderVerificacion();

    await user.type(screen.getByLabelText('Email'), 'juan@test.com');
    await user.type(screen.getByLabelText('Código de verificación'), '12345');
    await user.click(screen.getByRole('button', { name: 'Verificar email' }));

    expect(await screen.findByText('El código tiene 6 dígitos')).toBeInTheDocument();
    expect(mocks.verificarEmail).not.toHaveBeenCalled();
  });

  it('verifica el email y muestra el acceso al login', async () => {
    const user = userEvent.setup();
    renderVerificacion('/verificar-email?email=juan%40test.com');

    await user.type(screen.getByLabelText('Código de verificación'), '123456');
    await user.click(screen.getByRole('button', { name: 'Verificar email' }));

    await waitFor(() => {
      expect(mocks.verificarEmail).toHaveBeenCalledWith(
        'juan@test.com',
        '123456',
      );
    });

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Email verificado correctamente',
    );
    expect(
      screen.getByRole('link', { name: 'Iniciar sesión' }),
    ).toHaveAttribute('href', '/login');
  });

  it('muestra el error cuando el código no puede verificarse', async () => {
    const user = userEvent.setup();
    mocks.verificarEmail.mockRejectedValue(new Error('El código es inválido'));
    mocks.obtenerMensajeError.mockReturnValue('El código es inválido');

    renderVerificacion('/verificar-email?email=juan%40test.com');

    await user.type(screen.getByLabelText('Código de verificación'), '123456');
    await user.click(screen.getByRole('button', { name: 'Verificar email' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El código es inválido',
    );
  });

  it('reenvía el código al email ingresado', async () => {
    const user = userEvent.setup();
    renderVerificacion('/verificar-email?email=juan%40test.com');

    await user.click(screen.getByRole('button', { name: 'Reenviar código' }));

    await waitFor(() => {
      expect(mocks.reenviarCodigo).toHaveBeenCalledWith('juan@test.com');
    });

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Código enviado correctamente',
    );
  });

  it('valida el email antes de reenviar el código', async () => {
    const user = userEvent.setup();
    renderVerificacion();

    await user.click(screen.getByRole('button', { name: 'Reenviar código' }));

    expect(await screen.findByText('Ingresá tu email')).toBeInTheDocument();
    expect(mocks.reenviarCodigo).not.toHaveBeenCalled();
  });

  it('deshabilita el reenvío durante 60 segundos después de enviarlo', async () => {
    const user = userEvent.setup();
    renderVerificacion('/verificar-email?email=juan%40test.com');

    await user.click(screen.getByRole('button', { name: 'Reenviar código' }));

    expect(
      await screen.findByRole('button', { name: 'Reenviar código (60 s)' }),
    ).toBeDisabled();
  });

  it('muestra el error cuando falla el reenvío del código', async () => {
    const user = userEvent.setup();
    mocks.reenviarCodigo.mockRejectedValue(new Error('No se pudo reenviar'));
    mocks.obtenerMensajeError.mockReturnValue('No se pudo reenviar');

    renderVerificacion('/verificar-email?email=juan%40test.com');

    await user.click(screen.getByRole('button', { name: 'Reenviar código' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo reenviar',
    );
  });

  it('muestra el enlace para volver al login', () => {
    renderVerificacion();

    expect(
      screen.getByRole('link', { name: 'Volver a iniciar sesión' }),
    ).toHaveAttribute('href', '/login');
  });
});
