import { useEffect, useState } from 'react';

/**
 * Devuelve `valor` recién después de que dejó de cambiar durante `demoraMs`.
 * Se usa en los buscadores para no consultar al backend en cada tecla (300 ms por defecto).
 */
export function useDebounce<T>(valor: T, demoraMs = 300): T {
  const [valorDiferido, setValorDiferido] = useState(valor);

  useEffect(() => {
    const temporizador = setTimeout(() => setValorDiferido(valor), demoraMs);
    return () => clearTimeout(temporizador);
  }, [valor, demoraMs]);

  return valorDiferido;
}
