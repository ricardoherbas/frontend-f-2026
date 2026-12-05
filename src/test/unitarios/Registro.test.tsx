import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import RegistroFamiliarPage from '@/features/auth/pages/RegistroFamiliarPage';

const mocks = vi.hoisted(() => ({
  registrarFamiliar: vi.fn(),
  obtenerMensajeError: vi.fn(),
}));

vi.mock('@/features/auth/services/auth.service', () => ({
  authService: {
    registrarFamiliar: mocks.registrarFamiliar,
  },
}));

vi.mock('@/core/api/errors', () => ({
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

function renderRegistro(rutaInicial = '/registro') {
  return render(
    <MemoryRouter initialEntries={[rutaInicial]}>
      <Routes>
        <Route path="/registro" element={<RegistroFamiliarPage />} />
        <Route path="/verificar-email" element={<Ubicacion />} />
      </Routes>
    </MemoryRouter>,
  );
}

async function completarFormulario(
  user: ReturnType<typeof userEvent.setup>,
) {
  await user.type(screen.getByLabelText('Código de vinculación'), 'CODIGO123');
  await user.type(screen.getByLabelText('Nombre'), 'Juan');
  await user.type(screen.getByLabelText('Apellido'), 'Pérez');
  await user.type(screen.getByLabelText('DNI'), '30123456');
  await user.type(screen.getByLabelText('Email'), 'juan@test.com');
  await user.type(screen.getByLabelText('Contraseña'), 'password123');
  await user.type(screen.getByLabelText('Repetir contraseña'), 'password123');
}

describe('RegistroFamiliarPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.registrarFamiliar.mockResolvedValue({
      mensaje: 'Registro iniciado',
      email: 'juan@test.com',
    });
    mocks.obtenerMensajeError.mockImplementation(
      (error: Error) => error.message,
    );
  });

  it('muestra el encabezado y los campos del registro', () => {
    renderRegistro();

    expect(
      screen.getByRole('heading', { name: 'Crear cuenta de familiar' }),
    ).toBeInTheDocument();

    expect(screen.getByLabelText('Código de vinculación')).toBeInTheDocument();
    expect(screen.getByLabelText('Nombre')).toBeInTheDocument();
    expect(screen.getByLabelText('Apellido')).toBeInTheDocument();
    expect(screen.getByLabelText('DNI')).toBeInTheDocument();
    expect(screen.getByLabelText('Teléfono (opcional)')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Fecha de nacimiento (opcional)'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Contraseña')).toBeInTheDocument();
    expect(screen.getByLabelText('Repetir contraseña')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Crear cuenta' }),
    ).toBeInTheDocument();
  });

  it('precarga el código de vinculación recibido desde el QR', () => {
    renderRegistro('/registro?codigo=QR-ABC-123');

    expect(screen.getByLabelText('Código de vinculación')).toHaveValue(
      'QR-ABC-123',
    );
  });

  it('muestra errores al enviar el formulario vacío', async () => {
    const user = userEvent.setup();
    renderRegistro();

    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(
      await screen.findByText('Ingresá el código de vinculación'),
    ).toBeInTheDocument();
    expect(screen.getByText('Ingresá tu nombre')).toBeInTheDocument();
    expect(screen.getByText('Ingresá tu apellido')).toBeInTheDocument();
    expect(screen.getByText('Ingresá tu DNI')).toBeInTheDocument();
    expect(screen.getByText('Ingresá tu email')).toBeInTheDocument();
    expect(
      screen.getByText('La contraseña debe tener al menos 8 caracteres'),
    ).toBeInTheDocument();
    expect(mocks.registrarFamiliar).not.toHaveBeenCalled();
  });

  it('valida el formato del email', async () => {
    const user = userEvent.setup();
    renderRegistro();

    await user.type(screen.getByLabelText('Código de vinculación'), 'CODIGO123');
    await user.type(screen.getByLabelText('Nombre'), 'Juan');
    await user.type(screen.getByLabelText('Apellido'), 'Pérez');
    await user.type(screen.getByLabelText('DNI'), '30123456');
    await user.type(screen.getByLabelText('Email'), 'email-invalido');
    await user.type(screen.getByLabelText('Contraseña'), 'password123');
    await user.type(screen.getByLabelText('Repetir contraseña'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(await screen.findByText('El email no es válido')).toBeInTheDocument();
    expect(mocks.registrarFamiliar).not.toHaveBeenCalled();
  });

  it('valida que las contraseñas coincidan', async () => {
    const user = userEvent.setup();
    renderRegistro();

    await user.type(screen.getByLabelText('Código de vinculación'), 'CODIGO123');
    await user.type(screen.getByLabelText('Nombre'), 'Juan');
    await user.type(screen.getByLabelText('Apellido'), 'Pérez');
    await user.type(screen.getByLabelText('DNI'), '30123456');
    await user.type(screen.getByLabelText('Email'), 'juan@test.com');
    await user.type(screen.getByLabelText('Contraseña'), 'password123');
    await user.type(screen.getByLabelText('Repetir contraseña'), 'otra12345');
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(
      await screen.findByText('Las contraseñas no coinciden'),
    ).toBeInTheDocument();
    expect(mocks.registrarFamiliar).not.toHaveBeenCalled();
  });

  it('no registra la cuenta si no se completó el reCAPTCHA', async () => {
    const user = userEvent.setup();
    renderRegistro();

    await completarFormulario(user);
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Completá el reCAPTCHA para continuar',
    );
    expect(mocks.registrarFamiliar).not.toHaveBeenCalled();
  });

  it('registra al familiar y redirige a verificar el email', async () => {
    const user = userEvent.setup();
    renderRegistro();

    await completarFormulario(user);
    await user.click(screen.getByRole('button', { name: 'Completar reCAPTCHA' }));
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(mocks.registrarFamiliar).toHaveBeenCalledWith({
        codigo_vinculacion: 'CODIGO123',
        nombre: 'Juan',
        apellido: 'Pérez',
        dni: '30123456',
        fecha_nacimiento: null,
        telefono: null,
        email: 'juan@test.com',
        password: 'password123',
        captcha_token: 'captcha-token',
      });
    });

    expect(await screen.findByTestId('ubicacion')).toHaveTextContent(
      '/verificar-email?email=juan%40test.com',
    );
  });

  it('envía fecha de nacimiento y teléfono cuando se completan', async () => {
    const user = userEvent.setup();
    renderRegistro();

    await completarFormulario(user);
    await user.type(
      screen.getByLabelText('Teléfono (opcional)'),
      '2915551234',
    );
    await user.type(
      screen.getByLabelText('Fecha de nacimiento (opcional)'),
      '1990-05-20',
    );
    await user.click(screen.getByRole('button', { name: 'Completar reCAPTCHA' }));
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    await waitFor(() => {
      expect(mocks.registrarFamiliar).toHaveBeenCalledWith(
        expect.objectContaining({
          fecha_nacimiento: '1990-05-20',
          telefono: '2915551234',
        }),
      );
    });
  });

  it('muestra el error devuelto por el backend', async () => {
    const user = userEvent.setup();
    mocks.registrarFamiliar.mockRejectedValue(
      new Error('El código de vinculación no es válido'),
    );
    mocks.obtenerMensajeError.mockReturnValue(
      'El código de vinculación no es válido',
    );

    renderRegistro();

    await completarFormulario(user);
    await user.click(screen.getByRole('button', { name: 'Completar reCAPTCHA' }));
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El código de vinculación no es válido',
    );
  });

  it('muestra el enlace para volver al login', () => {
    renderRegistro();

    expect(
      screen.getByRole('link', { name: 'Ya tengo cuenta' }),
    ).toHaveAttribute('href', '/login');
  });
});
