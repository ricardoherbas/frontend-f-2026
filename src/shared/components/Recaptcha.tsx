import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

interface OpcionesRecaptcha {
  sitekey: string;
  callback: (token: string) => void;
  'expired-callback': () => void;
  'error-callback': () => void;
}

interface ApiRecaptcha {
  ready: (callback: () => void) => void;
  render: (contenedor: HTMLElement, opciones: OpcionesRecaptcha) => number;
  reset: (widgetId?: number) => void;
}

declare global {
  interface Window {
    grecaptcha?: ApiRecaptcha;
  }
}

const URL_SCRIPT = 'https://www.google.com/recaptcha/api.js?render=explicit';
let promesaScript: Promise<void> | null = null;

/** Carga el script de Google una sola vez para toda la app. */
function cargarScript(): Promise<void> {
  if (window.grecaptcha?.render) return Promise.resolve();
  if (!promesaScript) {
    promesaScript = new Promise<void>((resolver, rechazar) => {
      const script = document.createElement('script');
      script.src = URL_SCRIPT;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        if (window.grecaptcha) window.grecaptcha.ready(resolver);
        else rechazar(new Error('reCAPTCHA no disponible'));
      };
      script.onerror = () => {
        promesaScript = null;
        rechazar(new Error('No se pudo cargar reCAPTCHA'));
      };
      document.head.appendChild(script);
    });
  }
  return promesaScript;
}

export interface RecaptchaHandle {
  /** Reinicia el widget. El token de reCAPTCHA es de un solo uso: hay que llamarlo después de cada intento fallido. */
  reset: () => void;
}

interface Props {
  /** Recibe el token cuando la persona completa el reCAPTCHA, o null si vence, falla o se reinicia. */
  onChange: (token: string | null) => void;
}

export const Recaptcha = forwardRef<RecaptchaHandle, Props>(({ onChange }, ref) => {
  const contenedor = useRef<HTMLDivElement>(null);
  const widgetId = useRef<number | null>(null);
  const onChangeRef = useRef(onChange);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const claveSitio = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useImperativeHandle(
    ref,
    () => ({
      reset: () => {
        if (widgetId.current !== null) window.grecaptcha?.reset(widgetId.current);
        onChangeRef.current(null);
      },
    }),
    [],
  );

  useEffect(() => {
    if (!claveSitio) return;
    let cancelado = false;

    cargarScript()
      .then(() => {
        if (cancelado || !contenedor.current || widgetId.current !== null || !window.grecaptcha) return;
        widgetId.current = window.grecaptcha.render(contenedor.current, {
          sitekey: claveSitio,
          callback: (token) => onChangeRef.current(token),
          'expired-callback': () => onChangeRef.current(null),
          'error-callback': () => onChangeRef.current(null),
        });
      })
      .catch(() => {
        if (!cancelado) setErrorCarga('No se pudo cargar el reCAPTCHA. Revisá tu conexión y recargá la página.');
      });

    return () => {
      cancelado = true;
    };
  }, [claveSitio]);

  if (!claveSitio) {
    return (
      <div className="aviso aviso-error" role="alert">
        Falta configurar VITE_RECAPTCHA_SITE_KEY para mostrar el reCAPTCHA.
      </div>
    );
  }

  return (
    <>
      <div ref={contenedor} style={{ display: 'flex', justifyContent: 'center' }} />
      {errorCarga && (
        <div className="aviso aviso-error" role="alert">
          {errorCarga}
        </div>
      )}
    </>
  );
});
Recaptcha.displayName = 'Recaptcha';
