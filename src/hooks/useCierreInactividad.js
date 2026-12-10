import { useEffect } from 'react';
import { supabase } from '../services/supabaseClient';

// Minutos sin actividad antes de cerrar la sesion, segun el rol.
// admin: maneja pagos y datos personales. profesor: tablet del dojo (mas margen para no
// sacarlo en medio de una clase).
export const MINUTOS_INACTIVIDAD = {
  admin: 30,
  profesor: 180
};

// Claves de localStorage (se comparten entre pestanas del mismo navegador).
export const CLAVE_ULTIMA_ACTIVIDAD = 'taekwondo:ultima-actividad';
export const CLAVE_MOTIVO_CIERRE = 'taekwondo:motivo-cierre';

const EVENTOS_ACTIVIDAD = ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'wheel'];
const INTERVALO_REVISION_MS = 30 * 1000;
const MIN_ENTRE_REGISTROS_MS = 15 * 1000;

export const registrarActividad = () => {
  localStorage.setItem(CLAVE_ULTIMA_ACTIVIDAD, String(Date.now()));
};

/**
 * Cierra la sesion cuando pasan `minutos` sin actividad (mouse, teclado, toque, scroll).
 * Tambien cierra al volver a abrir la pagina o despertar el equipo despues de ese tiempo.
 * @param {number} minutos - Tiempo de inactividad permitido.
 * @param {boolean} activo - Solo corre si hay una sesion iniciada con rol valido.
 */
export default function useCierreInactividad(minutos, activo) {
  useEffect(() => {
    if (!activo || !minutos) return undefined;

    const limiteMs = minutos * 60 * 1000;
    let ultimoRegistro = 0;
    let cerrando = false;

    const estaVencida = () => {
      const ultima = Number(localStorage.getItem(CLAVE_ULTIMA_ACTIVIDAD));
      return Boolean(ultima) && Date.now() - ultima >= limiteMs;
    };

    const cerrarPorInactividad = async () => {
      if (cerrando) return;
      cerrando = true;
      localStorage.setItem(CLAVE_MOTIVO_CIERRE, 'inactividad');
      localStorage.removeItem(CLAVE_ULTIMA_ACTIVIDAD);
      // scope 'local': cierra solo ESTA sesion, sin sacar a otros dispositivos que usen la misma cuenta.
      await supabase.auth.signOut({ scope: 'local' });
    };

    const revisar = () => {
      if (estaVencida()) cerrarPorInactividad();
    };

    const alHaberActividad = () => {
      const ahora = Date.now();
      if (ahora - ultimoRegistro < MIN_ENTRE_REGISTROS_MS) return;
      ultimoRegistro = ahora;
      // Si ya se vencio (ej. el equipo estuvo dormido), mover el mouse NO renueva la sesion.
      if (estaVencida()) {
        cerrarPorInactividad();
        return;
      }
      registrarActividad();
    };

    const alVolverAVer = () => {
      if (document.visibilityState === 'visible') revisar();
    };

    // Al cargar: si la ultima actividad ya esta vencida, cerrar; si no (o si no hay registro), empezar a contar.
    if (estaVencida()) {
      cerrarPorInactividad();
    } else {
      registrarActividad();
      ultimoRegistro = Date.now();
    }

    EVENTOS_ACTIVIDAD.forEach((evento) =>
      window.addEventListener(evento, alHaberActividad, { passive: true })
    );
    document.addEventListener('visibilitychange', alVolverAVer);
    window.addEventListener('focus', revisar);
    const intervalo = setInterval(revisar, INTERVALO_REVISION_MS);

    return () => {
      EVENTOS_ACTIVIDAD.forEach((evento) => window.removeEventListener(evento, alHaberActividad));
      document.removeEventListener('visibilitychange', alVolverAVer);
      window.removeEventListener('focus', revisar);
      clearInterval(intervalo);
    };
  }, [minutos, activo]);
}
