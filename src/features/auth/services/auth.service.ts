import { httpClient } from '@/core/api/httpClient';
import type {
  DatosLogin,
  DatosRegistroFamiliar,
  PerfilUsuario,
  RespuestaLogin,
  RespuestaRegistroFamiliar,
} from '../interfaces/auth.interface';

export const authService = {
  login: async (datos: DatosLogin): Promise<RespuestaLogin> =>
    (await httpClient.post<RespuestaLogin>('/auth/login', datos)).data,

  registrarFamiliar: async (datos: DatosRegistroFamiliar): Promise<RespuestaRegistroFamiliar> =>
    (await httpClient.post<RespuestaRegistroFamiliar>('/auth/registro', datos)).data,

  verificarEmail: async (email: string, codigo: string): Promise<{ mensaje: string }> =>
    (await httpClient.post('/auth/verificar-email', { email, codigo })).data,

  reenviarCodigo: async (email: string): Promise<{ mensaje: string }> =>
    (await httpClient.post('/auth/reenviar-codigo', { email })).data,

  perfil: async (): Promise<PerfilUsuario> =>
    (await httpClient.get<PerfilUsuario>('/auth/perfil')).data,

  solicitarRecuperacion: async (email: string): Promise<{ mensaje: string }> =>
    (await httpClient.post('/auth/recuperar-password', { email })).data,

  restablecerPassword: async (token: string, nuevaPassword: string): Promise<{ mensaje: string }> =>
    (await httpClient.post('/auth/restablecer-password', { token, nuevaPassword })).data,
};
