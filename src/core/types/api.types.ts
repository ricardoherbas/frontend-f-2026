/** Forma de error que devuelve el backend: { mensaje } y, a veces, un código de negocio */
export interface ErrorApi {
  mensaje: string;
  codigo?: string;
}
