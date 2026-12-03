
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { Rol } from '@/core/permissions/roles';

/**
 * UNICA FUENTE de rutas y permisos del front.
 * lo leen: el router, el ProtectedRoute y el Sidebar.
 * los roles replican los verificarRol(...) de cada archivo de routes/ del backend.
 */
export interface RutaApp {
  path: string;
  etiqueta: string;
  roles: Rol[];
  /** true -->aparece en el menu lateral */
  menu?: boolean;
  Componente: LazyExoticComponent<ComponentType>;
}

const TODOS: Rol[] = ['administrador', 'secretaria', 'cuidadora', 'familiar'];
const ADMIN_SEC: Rol[] = ['administrador', 'secretaria'];
const ADMIN_SEC_CUID: Rol[] = ['administrador', 'secretaria', 'cuidadora'];
const ADMIN_SEC_FAM: Rol[] = ['administrador', 'secretaria', 'familiar'];

export const RUTAS_PUBLICAS = [
  { path: '/login', Componente: lazy(() => import('@/features/auth/pages/LoginPage')) },
  { path: '/registro', Componente: lazy(() => import('@/features/auth/pages/RegistroFamiliarPage')) },
  { path: '/verificar-email', Componente: lazy(() => import('@/features/auth/pages/VerificarEmailPage')) },
  { path: '/recuperar-password', Componente: lazy(() => import('@/features/auth/pages/RecuperarPasswordPage')) },
  // El backend arma este link en el email de recuperación: /restablecer-password?token=...
  { path: '/restablecer-password', Componente: lazy(() => import('@/features/auth/pages/RestablecerPasswordPage')) },
];

export const RUTAS_PRIVADAS: RutaApp[] = [
  { path: '/inicio', etiqueta: 'Inicio', roles: TODOS, menu: true, Componente: lazy(() => import('@/features/inicio/pages/InicioPage')) },

  { path: '/usuarios', etiqueta: 'Usuarios', roles: ADMIN_SEC, menu: true, Componente: lazy(() => import('@/features/usuarios/pages/UsuariosPage')) },

  { path: '/pacientes', etiqueta: 'Pacientes', roles: TODOS, menu: true, Componente: lazy(() => import('@/features/pacientes/pages/PacientesPage')) },
  { path: '/pacientes/nuevo', etiqueta: 'Nuevo paciente', roles: ADMIN_SEC, Componente: lazy(() => import('@/features/pacientes/pages/PacienteFormPage')) },
  { path: '/pacientes/:id', etiqueta: 'Ficha del paciente', roles: TODOS, Componente: lazy(() => import('@/features/pacientes/pages/PacienteDetallePage')) },
  { path: '/pacientes/:id/editar', etiqueta: 'Editar paciente', roles: ADMIN_SEC, Componente: lazy(() => import('@/features/pacientes/pages/PacienteFormPage')) },

  { path: '/familiares', etiqueta: 'Familiares', roles: ADMIN_SEC, menu: true, Componente: lazy(() => import('@/features/familiares/pages/FamiliaresPage')) },
  { path: '/familiares/:id', etiqueta: 'Ficha del familiar', roles: ADMIN_SEC, Componente: lazy(() => import('@/features/familiares/pages/FamiliarDetallePage')) },
  { path: '/familiares/:id/editar', etiqueta: 'Editar familiar', roles: ADMIN_SEC, Componente: lazy(() => import('@/features/familiares/pages/FamiliarFormPage')) },

  { path: '/vinculos-familiares', etiqueta: 'Vínculos y QR', roles: ADMIN_SEC, menu: true, Componente: lazy(() => import('@/features/vinculos-familiares/pages/VinculosPage')) },

  { path: '/cuidadoras', etiqueta: 'Cuidadoras', roles: ADMIN_SEC, menu: true, Componente: lazy(() => import('@/features/cuidadoras/pages/CuidadorasPage')) },
  { path: '/cuidadoras/:id', etiqueta: 'Ficha de cuidadora', roles: ADMIN_SEC, Componente: lazy(() => import('@/features/cuidadoras/pages/CuidadoraDetallePage')) },
  { path: '/cuidadoras/:id/editar', etiqueta: 'Editar cuidadora', roles: ADMIN_SEC, Componente: lazy(() => import('@/features/cuidadoras/pages/CuidadoraFormPage')) },

  { path: '/turnos', etiqueta: 'Turnos', roles: ADMIN_SEC_CUID, menu: true, Componente: lazy(() => import('@/features/turnos/pages/TurnosPage')) },
  { path: '/turnos/:id', etiqueta: 'Ficha de turno', roles: ADMIN_SEC_CUID, Componente: lazy(() => import('@/features/turnos/pages/TurnoDetallePage')) },

  { path: '/asignaciones', etiqueta: 'Asignaciones', roles: ADMIN_SEC_CUID, menu: true, Componente: lazy(() => import('@/features/asignaciones/pages/AsignacionesPage')) },
  { path: '/asignaciones/:id', etiqueta: 'Ficha de asignación', roles: ADMIN_SEC_CUID, Componente: lazy(() => import('@/features/asignaciones/pages/AsignacionDetallePage')) },

  { path: '/medicamentos', etiqueta: 'Medicamentos', roles: ADMIN_SEC_CUID, menu: true, Componente: lazy(() => import('@/features/medicamentos/pages/MedicamentosPage')) },

  { path: '/tratamientos', etiqueta: 'Tratamientos', roles: TODOS, menu: true, Componente: lazy(() => import('@/features/tratamientos/pages/TratamientosPage')) },
  { path: '/tratamientos/nuevo', etiqueta: 'Nuevo tratamiento', roles: ADMIN_SEC, Componente: lazy(() => import('@/features/tratamientos/pages/TratamientoFormPage')) },
  { path: '/tratamientos/:id', etiqueta: 'Ficha de tratamiento', roles: TODOS, Componente: lazy(() => import('@/features/tratamientos/pages/TratamientoDetallePage')) },
  { path: '/tratamientos/:id/editar', etiqueta: 'Editar tratamiento', roles: ADMIN_SEC, Componente: lazy(() => import('@/features/tratamientos/pages/TratamientoFormPage')) },

  { path: '/partes-diarios', etiqueta: 'Partes diarios', roles: TODOS, menu: true, Componente: lazy(() => import('@/features/partes-diarios/pages/PartesDiariosPage')) },
  { path: '/partes-diarios/nuevo', etiqueta: 'Nuevo parte diario', roles: ADMIN_SEC_CUID, Componente: lazy(() => import('@/features/partes-diarios/pages/ParteDiarioFormPage')) },
  { path: '/partes-diarios/:id', etiqueta: 'Ficha de parte diario', roles: TODOS, Componente: lazy(() => import('@/features/partes-diarios/pages/ParteDiarioDetallePage')) },
  { path: '/partes-diarios/:id/editar', etiqueta: 'Editar parte diario', roles: ADMIN_SEC_CUID, Componente: lazy(() => import('@/features/partes-diarios/pages/ParteDiarioFormPage')) },

  { path: '/pagos', etiqueta: 'Pagos', roles: ADMIN_SEC_FAM, menu: true, Componente: lazy(() => import('@/features/pagos/pages/PagosPage')) },
  { path: '/pagos/nuevo', etiqueta: 'Nuevo pago', roles: ADMIN_SEC, Componente: lazy(() => import('@/features/pagos/pages/PagoFormPage')) },
  { path: '/pagos/:id', etiqueta: 'Ficha de pago', roles: ADMIN_SEC_FAM, Componente: lazy(() => import('@/features/pagos/pages/PagoDetallePage')) },
  { path: '/pagos/:id/editar', etiqueta: 'Editar pago', roles: ADMIN_SEC, Componente: lazy(() => import('@/features/pagos/pages/PagoFormPage')) },

  { path: '/perfil', etiqueta: 'Mi perfil', roles: TODOS, menu: true, Componente: lazy(() => import('@/features/perfil/pages/PerfilPage')) },
];

export const rutasDelMenu = (rol: Rol | null): RutaApp[] =>
  RUTAS_PRIVADAS.filter((r) => r.menu && rol && r.roles.includes(rol));

/** primera pantalla del menú a la que puede entrar el rol. */
export const rutaInicial = (rol: Rol | null): string => rutasDelMenu(rol)[0]?.path ?? '/login';
