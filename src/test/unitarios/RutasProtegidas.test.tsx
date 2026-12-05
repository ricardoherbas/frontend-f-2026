import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/app/router/ProtectedRoute';
import {
  RUTAS_PRIVADAS,
  RUTAS_PUBLICAS,
  rutaInicial,
  rutasDelMenu,
} from '@/app/router/routes.config';
import type { Rol } from '@/core/permissions/roles';

const mocks = vi.hoisted(() => ({
  usuario: null as { id: number; rol: Rol } | null,
  cargando: false,
}));

vi.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({
    usuario: mocks.usuario,
    cargando: mocks.cargando,
  }),
}));

function renderRuta(
  rutaInicial = '/privada',
  roles?: Rol[],
) {
  return render(
    <MemoryRouter initialEntries={[rutaInicial]}>
      <Routes>
        <Route path="/login" element={<h1>Iniciar sesión</h1>} />
        <Route path="/sin-acceso" element={<h1>Sin acceso</h1>} />
        <Route element={<ProtectedRoute roles={roles} />}>
          <Route path="/privada" element={<h1>Contenido privado</h1>} />
          <Route path="/sin-restriccion" element={<h1>Contenido autenticado</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.usuario = null;
    mocks.cargando = false;
  });

  it('muestra un estado de carga mientras se recupera la sesión', () => {
    mocks.cargando = true;

    renderRuta();

    expect(screen.getByRole('status')).toHaveTextContent('Cargando…');
    expect(screen.queryByRole('heading', { name: 'Contenido privado' })).not.toBeInTheDocument();
  });

  it('redirige al login cuando no hay usuario autenticado', () => {
    renderRuta();

    expect(
      screen.getByRole('heading', { name: 'Iniciar sesión' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Contenido privado' }),
    ).not.toBeInTheDocument();
  });

  it('permite el acceso cuando hay un usuario autenticado y no se restringen roles', () => {
    mocks.usuario = { id: 1, rol: 'familiar' };

    renderRuta('/sin-restriccion');

    expect(
      screen.getByRole('heading', { name: 'Contenido autenticado' }),
    ).toBeInTheDocument();
  });

  it.each([
    'administrador',
    'secretaria',
  ] as Rol[])('permite el acceso al rol %s cuando está autorizado', (rol) => {
    mocks.usuario = { id: 1, rol };

    renderRuta('/privada', ['administrador', 'secretaria']);

    expect(
      screen.getByRole('heading', { name: 'Contenido privado' }),
    ).toBeInTheDocument();
  });

  it.each([
    'cuidadora',
    'familiar',
  ] as Rol[])('deniega el acceso al rol %s cuando no está autorizado', (rol) => {
    mocks.usuario = { id: 1, rol };

    renderRuta('/privada', ['administrador', 'secretaria']);

    expect(
      screen.getByRole('heading', { name: 'Sin acceso' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Contenido privado' }),
    ).not.toBeInTheDocument();
  });

  it('permite el acceso a cualquier rol autenticado si no se especifica una lista de roles', () => {
    mocks.usuario = { id: 1, rol: 'cuidadora' };

    renderRuta();

    expect(
      screen.getByRole('heading', { name: 'Contenido privado' }),
    ).toBeInTheDocument();
  });
});

describe('Configuración de rutas', () => {
  it('define las rutas públicas de autenticación', () => {
    const paths = RUTAS_PUBLICAS.map((ruta) => ruta.path);

    expect(paths).toEqual(
      expect.arrayContaining([
        '/login',
        '/registro',
        '/verificar-email',
        '/recuperar-password',
        '/restablecer-password',
      ]),
    );
  });

  it('define rutas privadas con etiqueta, permisos y componente', () => {
    expect(RUTAS_PRIVADAS.length).toBeGreaterThan(0);

    for (const ruta of RUTAS_PRIVADAS) {
      expect(ruta.path).toBeTruthy();
      expect(ruta.etiqueta).toBeTruthy();
      expect(ruta.roles.length).toBeGreaterThan(0);
      expect(ruta.Componente).toBeDefined();
    }
  });

  it('permite que todos los roles accedan al listado de pacientes', () => {
    const ruta = RUTAS_PRIVADAS.find((item) => item.path === '/pacientes');

    expect(ruta?.roles).toEqual([
      'administrador',
      'secretaria',
      'cuidadora',
      'familiar',
    ]);
  });

  it('reserva la administración de usuarios para administrador y secretaria', () => {
    const ruta = RUTAS_PRIVADAS.find((item) => item.path === '/usuarios');

    expect(ruta?.roles).toEqual(['administrador', 'secretaria']);
  });

  it('permite a cuidadoras acceder a turnos, pero no a pagos', () => {
    const turnos = RUTAS_PRIVADAS.find((item) => item.path === '/turnos');
    const pagos = RUTAS_PRIVADAS.find((item) => item.path === '/pagos');

    expect(turnos?.roles).toContain('cuidadora');
    expect(pagos?.roles).not.toContain('cuidadora');
  });

  it('permite a familiares acceder a pagos, pero no a turnos', () => {
    const pagos = RUTAS_PRIVADAS.find((item) => item.path === '/pagos');
    const turnos = RUTAS_PRIVADAS.find((item) => item.path === '/turnos');

    expect(pagos?.roles).toContain('familiar');
    expect(turnos?.roles).not.toContain('familiar');
  });

  it('calcula el menú según los permisos de cada rol', () => {
    expect(rutasDelMenu('administrador').map((ruta) => ruta.path)).toContain('/usuarios');
    expect(rutasDelMenu('secretaria').map((ruta) => ruta.path)).toContain('/usuarios');

    expect(rutasDelMenu('cuidadora').map((ruta) => ruta.path)).not.toContain('/usuarios');
    expect(rutasDelMenu('familiar').map((ruta) => ruta.path)).not.toContain('/usuarios');
  });

  it('no devuelve rutas de menú cuando no hay rol', () => {
    expect(rutasDelMenu(null)).toEqual([]);
  });

  it.each([
    ['administrador', '/inicio'],
    ['secretaria', '/inicio'],
    ['cuidadora', '/inicio'],
    ['familiar', '/inicio'],
  ] as [Rol, string][])('define /inicio como ruta inicial para %s', (rol, esperada) => {
    expect(rutaInicial(rol)).toBe(esperada);
  });

  it('redirige al login como ruta inicial cuando no hay rol', () => {
    expect(rutaInicial(null)).toBe('/login');
  });
});
