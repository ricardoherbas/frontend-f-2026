import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/core/auth/useAuth';
import { obtenerCodigoError, obtenerMensajeError } from '@/core/api/errors';
import { FormField } from '@/shared/components/FormField';
import { Button } from '@/shared/components/ui/Button';
import { Recaptcha } from '@/shared/components/Recaptcha';
import { loginSchema, type LoginForm } from '../validators/auth.validator';

export default function LoginPage() {
  const { usuario, iniciarSesion } = useAuth();
  const navigate = useNavigate();
  const [errorApi, setErrorApi] = useState<string | null>(null);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [captchaVersion, setCaptchaVersion] = useState(0);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  if (usuario) return <Navigate to="/" replace />;

  const alEnviar = handleSubmit(async ({ email, password }) => {
    setErrorApi(null);

    if (!captcha) {
      setErrorApi('Completá el reCAPTCHA para continuar');
      return;
    }

    try {
      await iniciarSesion(email, password, captcha);
      navigate('/', { replace: true });
    } catch (e) {
      // El token de reCAPTCHA es de un solo uso: hay que generar uno nuevo.
      setCaptcha(null);
      setCaptchaVersion((version) => version + 1);

      if (obtenerCodigoError(e) === 'EMAIL_NO_VERIFICADO') {
        navigate(`/verificar-email?email=${encodeURIComponent(email)}`);
        return;
      }

      setErrorApi(obtenerMensajeError(e));
    }
  });

  return (
    <>
      <div>
        <h1>Iniciar sesión</h1>
        <p>Ingresá con tu email y contraseña.</p>
      </div>

      <form className="form-grid" onSubmit={alEnviar} noValidate>
        {errorApi && (
          <div className="aviso aviso-error" role="alert">
            {errorApi}
          </div>
        )}

        <FormField
          etiqueta="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />

        <FormField
          etiqueta="Contraseña"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />

        <Recaptcha key={captchaVersion} onChange={setCaptcha} />

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Ingresando…' : 'Ingresar'}
        </Button>
      </form>

      <div className="acceso-pie">
        <Link to="/recuperar-password">Olvidé mi contraseña</Link>
        <span>
          ¿Sos familiar y tenés un código? <Link to="/registro">Crear mi cuenta</Link>
        </span>
      </div>
    </>
  );
}
