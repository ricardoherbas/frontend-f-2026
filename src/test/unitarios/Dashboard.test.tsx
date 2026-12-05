import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import InicioPage from '@/features/inicio/pages/InicioPage';
import type { Rol } from '@/core/permissions/roles';

const mocks = vi.hoisted(() => ({
  usuario: null as { email: string } | null,
  rol: null as Rol | null,
}));

vi.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({
    usuario: mocks.usuario,
    rol: mocks.rol,
  }),
}));

vi.mock('@/shared/components/PageHeader', () => ({
  PageHeader: ({ titulo, descripcion }: { titulo: string; descripcion: string }) => (
    <header>
      <h1>{titulo}</h1>
      <p>{descripcion}</p>
    </header>
  ),
}));

vi.mock('@/features/inicio/components/TarjetaEstadistica', () => ({
  TarjetaEstadistica: ({ estadistica }: { estadistica: { etiqueta: string; ruta: string } }) => (
    <a href={estadistica.ruta}>{estadistica.etiqueta}</a>
  ),
}));

vi.mock('@/features/inicio/components/PanelPartesRecientes', () => ({
  PanelPartesRecientes: () => <section>Panel de partes recientes</section>,
}));

vi.mock('@/features/inicio/components/PanelPagosPorCobrar', () => ({
  PanelPagosPorCobrar: () => <section>Panel de pagos por cobrar</section>,
}));

vi.mock('@/features/inicio/components/GraficosInicio', () => ({
  default: () => <div>Gráficos del inicio</div>,
}));

function renderInicio(rol: Rol) {
  mocks.rol = rol;
  mocks.usuario = { email: 'usuario@test.com' };

  return render(
    <MemoryRouter>
      <InicioPage />
    </MemoryRouter>,
  );
}

describe('InicioPage / Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.usuario = null;
    mocks.rol = null;
  });

  it('muestra el encabezado con el email y el rol del usuario', () => {
    renderInicio('administrador');

    expect(screen.getByRole('heading', { name: 'Inicio' })).toBeInTheDocument();
    expect(screen.getByText('usuario@test.com · Administrador')).toBeInTheDocument();
  });

  it('muestra las secciones principales del dashboard', () => {
    renderInicio('administrador');

    expect(screen.getByRole('heading', { name: 'Acciones rápidas' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Resumen' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Estadísticas' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Accesos rápidos' })).toBeInTheDocument();
    expect(screen.getByText('Gráficos del inicio')).toBeInTheDocument();
  });

  it('muestra las acciones rápidas de administrador', () => {
    renderInicio('administrador');

    expect(screen.getByRole('link', { name: 'Nuevo parte diario' })).toHaveAttribute('href', '/partes-diarios/nuevo');
    expect(screen.getByRole('link', { name: 'Nuevo paciente' })).toHaveAttribute('href', '/pacientes/nuevo');
    expect(screen.getByRole('link', { name: 'Nuevo tratamiento' })).toHaveAttribute('href', '/tratamientos/nuevo');
    expect(screen.getByRole('link', { name: 'Nuevo pago' })).toHaveAttribute('href', '/pagos/nuevo');
  });

  it('muestra las acciones rápidas de secretaria', () => {
    renderInicio('secretaria');

    expect(screen.getByRole('link', { name: 'Nuevo parte diario' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nuevo paciente' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nuevo tratamiento' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Nuevo pago' })).toBeInTheDocument();
  });

  it('muestra a cuidadora solo la acción rápida de nuevo parte diario', () => {
    renderInicio('cuidadora');

    expect(screen.getByRole('link', { name: 'Nuevo parte diario' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nuevo paciente' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nuevo tratamiento' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nuevo pago' })).not.toBeInTheDocument();
  });

  it('no muestra acciones rápidas a familiar', () => {
    renderInicio('familiar');

    expect(screen.queryByRole('heading', { name: 'Acciones rápidas' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nuevo parte diario' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nuevo pago' })).not.toBeInTheDocument();
  });

  it('filtra las estadísticas de administrador según sus permisos', () => {
    renderInicio('administrador');

    expect(screen.getByText('Pacientes activos')).toBeInTheDocument();
    expect(screen.getByText('Tratamientos activos')).toBeInTheDocument();
    expect(screen.getAllByText('Cuidadoras').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Familiares').length).toBeGreaterThan(0);
    expect(screen.getByText('Turnos activos')).toBeInTheDocument();
    expect(screen.getByText('Asignaciones activas')).toBeInTheDocument();
    expect(screen.getAllByText('Medicamentos').length).toBeGreaterThan(0);
    expect(screen.getByText('Pagos pendientes')).toBeInTheDocument();
    expect(screen.getByText('Pagos vencidos')).toBeInTheDocument();
  });

  it('filtra las estadísticas de cuidadora', () => {
    renderInicio('cuidadora');

    expect(screen.getByText('Pacientes activos')).toBeInTheDocument();
    expect(screen.getByText('Tratamientos activos')).toBeInTheDocument();
    expect(screen.getByText('Partes diarios de hoy')).toBeInTheDocument();
    expect(screen.getByText('Turnos activos')).toBeInTheDocument();
    expect(screen.getByText('Asignaciones activas')).toBeInTheDocument();
    expect(screen.getAllByText('Medicamentos').length).toBeGreaterThan(0);

    expect(screen.queryByText('Cuidadoras')).not.toBeInTheDocument();
    expect(screen.queryByText('Familiares')).not.toBeInTheDocument();
    expect(screen.queryByText('Pagos pendientes')).not.toBeInTheDocument();
    expect(screen.queryByText('Pagos vencidos')).not.toBeInTheDocument();
  });

  it('filtra las estadísticas de familiar', () => {
    renderInicio('familiar');

    expect(screen.getByText('Pacientes activos')).toBeInTheDocument();
    expect(screen.getByText('Tratamientos activos')).toBeInTheDocument();
    expect(screen.getByText('Partes diarios de hoy')).toBeInTheDocument();
    expect(screen.getByText('Pagos pendientes')).toBeInTheDocument();
    expect(screen.getByText('Pagos vencidos')).toBeInTheDocument();

    expect(screen.queryByText('Cuidadoras')).not.toBeInTheDocument();
    expect(screen.queryByText('Turnos activos')).not.toBeInTheDocument();
    expect(screen.queryByText('Asignaciones activas')).not.toBeInTheDocument();
    expect(screen.queryByText('Medicamentos')).not.toBeInTheDocument();
  });

  it('muestra el panel de partes recientes a todos los roles', () => {
    for (const rol of ['administrador', 'secretaria', 'cuidadora', 'familiar'] as Rol[]) {
      const { unmount } = renderInicio(rol);

      expect(screen.getByText('Panel de partes recientes')).toBeInTheDocument();

      unmount();
    }
  });

  it('muestra el panel de pagos a administrador, secretaria y familiar', () => {
    for (const rol of ['administrador', 'secretaria', 'familiar'] as Rol[]) {
      const { unmount } = renderInicio(rol);

      expect(screen.getByText('Panel de pagos por cobrar')).toBeInTheDocument();

      unmount();
    }
  });

  it('no muestra el panel de pagos a cuidadora', () => {
    renderInicio('cuidadora');

    expect(screen.queryByText('Panel de pagos por cobrar')).not.toBeInTheDocument();
  });

  it('muestra accesos a usuarios para administrador y secretaria', () => {
    for (const rol of ['administrador', 'secretaria'] as Rol[]) {
      const { unmount } = renderInicio(rol);

      expect(screen.getByRole('link', { name: /Usuarios/ })).toHaveAttribute('href', '/usuarios');

      unmount();
    }
  });

  it('oculta el acceso a usuarios para cuidadora y familiar', () => {
    for (const rol of ['cuidadora', 'familiar'] as Rol[]) {
      const { unmount } = renderInicio(rol);

      expect(screen.queryByRole('link', { name: /Usuarios/ })).not.toBeInTheDocument();

      unmount();
    }
  });

  it('muestra accesos rápidos de pacientes y tratamientos para todos los roles', () => {
    for (const rol of ['administrador', 'secretaria', 'cuidadora', 'familiar'] as Rol[]) {
      const { unmount } = renderInicio(rol);

      expect(screen.getAllByRole('link', { name: /Pacientes/ }).length).toBeGreaterThan(0);
      expect(screen.getAllByRole('link', { name: /Tratamientos/ }).length).toBeGreaterThan(0);

      unmount();
    }
  });

  it('muestra el acceso a pagos para administrador, secretaria y familiar', () => {
    for (const rol of ['administrador', 'secretaria', 'familiar'] as Rol[]) {
      const { unmount } = renderInicio(rol);

      expect(screen.getByRole('link', { name: /^Pagos Seguimiento mensual de cobros\./ })).toHaveAttribute('href', '/pagos');

      unmount();
    }
  });

  it('oculta el acceso a pagos para cuidadora', () => {
    renderInicio('cuidadora');

    expect(screen.queryByRole('link', { name: /^Pagos Seguimiento mensual de cobros\./ })).not.toBeInTheDocument();
  });

  it('muestra el acceso a turnos para administrador, secretaria y cuidadora', () => {
    for (const rol of ['administrador', 'secretaria', 'cuidadora'] as Rol[]) {
      const { unmount } = renderInicio(rol);

      expect(screen.getByRole('link', { name: /^Turnos Días y franjas horarias de cuidado\./ })).toHaveAttribute('href', '/turnos');

      unmount();
    }
  });

  it('oculta el acceso a turnos para familiar', () => {
    renderInicio('familiar');

    expect(screen.queryByRole('link', { name: /^Turnos Días y franjas horarias de cuidado\./ })).not.toBeInTheDocument();
  });
});
