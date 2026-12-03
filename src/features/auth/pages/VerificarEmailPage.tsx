import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useSearchParams } from 'react-router-dom';
import { obtenerMensajeError } from '@/core/api/errors';
import { FormField } from '@/shared/components/FormField';
import { Button } from '@/shared/components/ui/Button';
import { authService } from '../services/auth.service';
import { verificarEmailSchema, type VerificarEmailForm } from '../validators/auth.validator';

const ESPERA_REENVIO_SEGUNDOS = 60;

/** Se llega acá después del registro, o desde el login si la cuenta todavía no verificó su email: /verificar-email?email=... */
export default function VerificarEmailPage() {
  const [params] = useSearchParams();
  const emailInicial = params.get('email') ?? '';
  const [verificado, setVerificado] = useState(false);
  const [resultado, setResultado] = useState<{ ok: boolean; texto: string } | null>(null);
  const [espera, setEspera] = useState(0);
  const {
    register,
    handleSubmit,
    getValues,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<VerificarEmailForm>({
    resolver: zodResolver(verificarEmailSchema),
    defaultValues: { email: emailInicial, codigo: '' },
  });

  // Cuenta regresiva para volver a pedir un código (el backend también limita los reenvíos)
  useEffect(() => {
    if (espera <= 0) return;
    const temporizador = setTimeout(() => setEspera((segundos) => segundos - 1), 1000);
    return () => clearTimeout(temporizador);
  }, [espera]);

  const alEnviar = handleSubmit(async ({ email, codigo }) => {
    setResultado(null);
    try {
      const { mensaje } = await authService.verificarEmail(email, codigo);
      setResultado({ ok: true, texto: mensaje });
      setVerificado(true);
    } catch (e) {
      setResultado({ ok: false, texto: obtenerMensajeError(e) });
    }
  });

  const reenviar = async () => {
    if (!(await trigger('email'))) return;
    setResultado(null);
    try {
      const { mensaje } = await authService.reenviarCodigo(getValues('email'));
      setResultado({ ok: true, texto: mensaje });
      setEspera(ESPERA_REENVIO_SEGUNDOS);
    } catch (e) {
      setResultado({ ok: false, texto: obtenerMensajeError(e) });
    }
  };

  if (verificado && resultado) {
    return (
      <>
        <div className="aviso aviso-ok" role="status">{resultado.texto}</div>
        <Link className="btn btn-primario" to="/login">Iniciar sesión</Link>
      </>
    );
  }

  return (
    <>
      <div>
        <h1>Verificá tu email</h1>
        <p>
          {emailInicial
            ? `Te enviamos un código de 6 dígitos a ${emailInicial}. Vence a los 15 minutos.`
            : 'Ingresá tu email y el código de 6 dígitos que te enviamos. Vence a los 15 minutos.'}
        </p>
      </div>
      <form className="form-grid" onSubmit={alEnviar} noValidate>
        {resultado && (
          <div className={`aviso ${resultado.ok ? 'aviso-ok' : 'aviso-error'}`} role={resultado.ok ? 'status' : 'alert'}>
            {resultado.texto}
          </div>
        )}
        <FormField etiqueta="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <FormField
          etiqueta="Código de verificación"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          error={errors.codigo?.message}
          {...register('codigo')}
        />
        <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Verificando…' : 'Verificar email'}</Button>
        <Button variante="secundario" onClick={reenviar} disabled={espera > 0}>
          {espera > 0 ? `Reenviar código (${espera} s)` : 'Reenviar código'}
        </Button>
      </form>
      <div className="acceso-pie"><Link to="/login">Volver a iniciar sesión</Link></div>
    </>
  );
}
