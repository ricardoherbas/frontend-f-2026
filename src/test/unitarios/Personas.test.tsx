import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PersonaForm } from '@/features/personas/components/PersonaForm';

describe('PersonaForm', () => {
  it('muestra todos los campos del formulario', () => {
    const onEnviar = vi.fn();
    const onCancelar = vi.fn();

    render(<PersonaForm onEnviar={onEnviar} onCancelar={onCancelar} />);

    expect(screen.getByLabelText('Nombre')).toBeInTheDocument();
    expect(screen.getByLabelText('Apellido')).toBeInTheDocument();
    expect(screen.getByLabelText('DNI')).toBeInTheDocument();
    expect(screen.getByLabelText('Fecha de nacimiento')).toBeInTheDocument();
    expect(screen.getByLabelText('Teléfono')).toBeInTheDocument();
  });

  it('muestra errores cuando se envía el formulario vacío', async () => {
    const user = userEvent.setup();

    render(<PersonaForm onEnviar={vi.fn()} onCancelar={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('El nombre es obligatorio')).toBeInTheDocument();
    expect(screen.getByText('El apellido es obligatorio')).toBeInTheDocument();
    expect(screen.getByText('El DNI es obligatorio')).toBeInTheDocument();
  });

  it('rechaza un DNI que no tiene 7 u 8 números', async () => {
    const user = userEvent.setup();
    const onEnviar = vi.fn();

    render(<PersonaForm onEnviar={onEnviar} onCancelar={vi.fn()} />);

    await user.type(screen.getByLabelText('Nombre'), 'Juan');
    await user.type(screen.getByLabelText('Apellido'), 'Pérez');
    await user.type(screen.getByLabelText('DNI'), '12345');

    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('El DNI debe tener 7 u 8 números, sin puntos')).toBeInTheDocument();
    expect(onEnviar).not.toHaveBeenCalled();
  });

  it('envía los datos válidos convertidos al payload del backend', async () => {
    const user = userEvent.setup();
    const onEnviar = vi.fn();

    render(<PersonaForm onEnviar={onEnviar} onCancelar={vi.fn()} />);

    await user.type(screen.getByLabelText('Nombre'), '  Juan  ');
    await user.type(screen.getByLabelText('Apellido'), '  Pérez  ');
    await user.type(screen.getByLabelText('DNI'), '30123456');
    await user.type(screen.getByLabelText('Fecha de nacimiento'), '1990-05-20');
    await user.type(screen.getByLabelText('Teléfono'), '  291 123456  ');

    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(onEnviar).toHaveBeenCalledWith({
      nombre: 'Juan',
      apellido: 'Pérez',
      dni: '30123456',
      fecha_nacimiento: '1990-05-20',
      telefono: '291 123456',
    });
  });

  it('rechaza una fecha de nacimiento futura', async () => {
    const user = userEvent.setup();
    const onEnviar = vi.fn();

    render(<PersonaForm onEnviar={onEnviar} onCancelar={vi.fn()} />);

    await user.type(screen.getByLabelText('Nombre'), 'Juan');
    await user.type(screen.getByLabelText('Apellido'), 'Pérez');
    await user.type(screen.getByLabelText('DNI'), '30123456');
    await user.type(screen.getByLabelText('Fecha de nacimiento'), '2999-01-01');

    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(
      await screen.findByText('La fecha de nacimiento no puede ser futura'),
    ).toBeInTheDocument();
    expect(onEnviar).not.toHaveBeenCalled();
  });

  it('deshabilita el botón y muestra el texto de carga mientras envía', () => {
    render(
      <PersonaForm
        enviando
        onEnviar={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Guardando…' })).toBeDisabled();
  });

  it('ejecuta la acción de cancelar sin enviar el formulario', async () => {
    const user = userEvent.setup();
    const onEnviar = vi.fn();
    const onCancelar = vi.fn();

    render(<PersonaForm onEnviar={onEnviar} onCancelar={onCancelar} />);

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onCancelar).toHaveBeenCalledOnce();
    expect(onEnviar).not.toHaveBeenCalled();
  });

  it('bloquea los campos y muestra el aviso si la persona ya existe', () => {
    render(
      <PersonaForm
        personaCreadaId={25}
        onEnviar={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    expect(screen.getByRole('status')).toHaveTextContent(
      'La persona ya quedó registrada (#25).',
    );

    expect(screen.getByLabelText('Nombre')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('Apellido')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('DNI')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('Fecha de nacimiento')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('Teléfono')).toHaveAttribute('readonly');
  });

  it('muestra el error general recibido por el formulario', () => {
    render(
      <PersonaForm
        error="No se pudo registrar la persona"
        onEnviar={vi.fn()}
        onCancelar={vi.fn()}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No se pudo registrar la persona',
    );
  });
});
