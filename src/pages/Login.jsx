import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import { registrarActividad, CLAVE_MOTIVO_CIERRE } from '../hooks/useCierreInactividad';
import { useTheme } from '../contexts/ThemeContext';
import { ArrowRight, Lock, Mail, Loader2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Turnstile } from '@marsidev/react-turnstile';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // Aviso si la sesion anterior se cerro sola por inactividad.
  const [aviso] = useState(() =>
    localStorage.getItem(CLAVE_MOTIVO_CIERRE) === 'inactividad'
      ? 'Tu sesión se cerró por inactividad. Inicia sesión de nuevo.'
      : ''
  );
  const navigate = useNavigate();
  const { isDark } = useTheme();

  useEffect(() => {
    localStorage.removeItem(CLAVE_MOTIVO_CIERRE);
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    
    if (!captchaToken) {
      setError('Por favor, completa la verificación de seguridad (CAPTCHA).');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
        options: {
          captchaToken,
        }
      });

      if (authError) {
        throw new Error('Credenciales incorrectas o error de conexión');
      }

      if (data.session) {
        // Consultar el rol real desde la tabla segura
        const { data: roleData } = await supabase
          .from('usuarios_roles')
          .select('role')
          .eq('id', data.session.user.id)
          .single();

        // Sin rol asignado no se asume admin: se cierra la sesión y se avisa.
        if (!roleData?.role) {
          await supabase.auth.signOut();
          setError('Tu cuenta no tiene un rol asignado. Contacta al administrador.');
          return;
        }

        const userRole = roleData.role;

        // Reinicia el contador de inactividad para esta nueva sesion.
        registrarActividad();

        if (userRole === 'profesor') {
          navigate('/profesor/horarios');
        } else {
          navigate('/dashboard');
        }
      }
    } catch (err) {
      // Cero fuga de información: Mensaje genérico
      setError('Credenciales incorrectas o error de conexión');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[linear-gradient(135deg,#8B0D1A_0%,#650710_100%)] dark:bg-none dark:bg-[#050505] text-slate-900 dark:text-white flex flex-col items-center justify-center p-3 sm:p-4 relative overflow-hidden font-sans transition-colors duration-500" style={{ '--libre': 'calc(100dvh - 310px)' }}>

      <div className="login-escala w-full max-w-md flex flex-col items-center gap-[clamp(0.75rem,calc(var(--libre)*0.102),2.5rem)] z-10 py-[clamp(0.25rem,calc(var(--libre)*0.0816),2rem)]">

        {/* Login Container (Double-Bezel Architecture) */}
        <div className="w-full relative mt-10 sm:mt-12 [@media(max-height:640px)]:mt-10">

          {/* Logo sobre el borde superior de la tarjeta */}
          {/* Se anima igual que la tarjeta para que suban juntos */}
          <div className="absolute -top-10 sm:-top-12 [@media(max-height:640px)]:-top-10 inset-x-0 flex justify-center z-20 pointer-events-none">
            <img
              src="/logo-fertex.webp"
              alt="Fertex"
              className="w-20 h-20 sm:w-24 sm:h-24 [@media(max-height:640px)]:w-20 [@media(max-height:640px)]:h-20 rounded-full bg-white border-4 border-white dark:border-[#141414] shadow-[0_8px_24px_rgba(0,0,0,0.35)] animate-in fade-in slide-in-from-bottom-6 duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] fill-mode-both"
            />
          </div>

          {/* Outer Shell */}
          <div className="p-2 border border-transparent border-t-[4px] border-t-transparent dark:bg-white/[0.04] dark:border-white/15 dark:border-t-red-600 rounded-[2rem] dark:shadow-2xl dark:backdrop-blur-xl animate-in fade-in slide-in-from-bottom-6 duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] fill-mode-both transition-colors">

            {/* Inner Core */}
            <div className="px-5 sm:px-10 py-[clamp(1rem,calc(var(--libre)*0.102),2.5rem)] bg-white dark:bg-[#141414] rounded-[calc(2rem-0.5rem)] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.45)] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)] flex flex-col gap-[clamp(0.875rem,calc(var(--libre)*0.0816),2rem)] relative overflow-hidden transition-colors duration-500">

              <div className="flex flex-col gap-2 relative z-10 pt-2 sm:pt-4">
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">Acceder</h2>
                <p className="text-slate-700 dark:text-white/80 text-sm transition-colors duration-500">Ingresa tus credenciales para continuar al sistema.</p>
              </div>

              {aviso && !error && (
                <div className="bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 p-4 rounded-2xl flex items-start gap-3 text-sm animate-in fade-in slide-in-from-top-4 duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <p>{aviso}</p>
                </div>
              )}

              {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl flex items-start gap-3 text-sm animate-in fade-in slide-in-from-top-4 duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <p>{error}</p>
                </div>
              )}

              <form onSubmit={handleLogin} className="flex flex-col gap-[clamp(0.75rem,calc(var(--libre)*0.051),1.25rem)] relative z-10">

                <div className="flex flex-col gap-[clamp(0.5rem,calc(var(--libre)*0.0408),1rem)]">
                  <div className="relative group/input">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Mail className="w-5 h-5 text-slate-400 dark:text-white/30 group-focus-within/input:text-red-500 transition-colors duration-500" strokeWidth={1.5} />
                    </div>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={loading}
                      placeholder="Correo electrónico"
                      className="w-full bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 dark:bg-white/5 dark:border-white/10 dark:text-white dark:placeholder:text-white/30 rounded-2xl py-[clamp(0.625rem,calc(var(--libre)*0.0408),1rem)] pl-11 sm:pl-12 pr-3 sm:pr-4 focus:outline-none focus:border-red-500 focus:bg-white dark:focus:bg-white/10 focus:ring-1 focus:ring-red-500 transition-all duration-300 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed"
                      required
                    />
                  </div>

                  <div className="relative group/input">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Lock className="w-5 h-5 text-slate-400 dark:text-white/30 group-focus-within/input:text-red-500 transition-colors duration-500" strokeWidth={1.5} />
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={loading}
                      placeholder="Contraseña"
                      className="w-full bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 dark:bg-white/5 dark:border-white/10 dark:text-white dark:placeholder:text-white/30 rounded-2xl py-[clamp(0.625rem,calc(var(--libre)*0.0408),1rem)] pl-11 sm:pl-12 pr-11 sm:pr-12 focus:outline-none focus:border-red-500 focus:bg-white dark:focus:bg-white/10 focus:ring-1 focus:ring-red-500 transition-all duration-300 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600 dark:text-white/30 dark:hover:text-white/60 transition-colors focus:outline-none"
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5" strokeWidth={1.5} />
                      ) : (
                        <Eye className="w-5 h-5" strokeWidth={1.5} />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex justify-center my-[clamp(0rem,calc(var(--libre)*0.0204),0.5rem)] h-[65px] items-center">
                  <Turnstile 
                    key={isDark ? 'dark' : 'light'}
                    siteKey="0x4AAAAAAEUYrvEiRv0guF-N"
                    onSuccess={(token) => setCaptchaToken(token)}
                    onExpire={() => setCaptchaToken('')}
                    options={{ theme: isDark ? 'dark' : 'light' }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="group relative w-full flex items-center justify-between bg-red-600 text-white hover:bg-red-700 px-6 py-[clamp(0.625rem,calc(var(--libre)*0.0408),1rem)] rounded-full mt-[clamp(0rem,calc(var(--libre)*0.0204),0.5rem)] font-medium transition-all duration-300 ease-in-out active:scale-[0.98] disabled:opacity-70 disabled:active:scale-100 disabled:cursor-not-allowed overflow-hidden"
                >
                  <span className="relative z-10 flex-1 text-left pl-2">
                    {loading ? 'Autenticando...' : 'Ingresar al sistema'}
                  </span>

                  {/* Nested Icon Wrapper */}
                  <div className="relative z-10 w-10 h-10 rounded-full bg-white text-red-600 shadow-md flex items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105 shrink-0">
                    {loading ? (
                      <Loader2 className="w-5 h-5 animate-spin" strokeWidth={2.5} />
                    ) : (
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]" strokeWidth={2.5} />
                    )}
                  </div>

                  {/* Subtle hover fill effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-red-600/0 via-red-600/5 to-red-600/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
