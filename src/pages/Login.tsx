import { useCallback, useState, type FormEvent } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import api, { API_ORIGIN } from '../lib/axios';
import { useVisiblePolling } from '../lib/useVisiblePolling';
import { ArrowRight, Lock, Mail, Moon, ShieldAlert, ShieldCheck, Sun } from 'lucide-react';
import { useTranslation } from '../store/useSettingsStore';

const inputStyle = 'w-full rounded-xl border border-text/10 bg-surface-hover/50 py-3 pl-10 pr-4 text-text placeholder:text-text-muted/60 focus:outline-none focus:ring-2 focus:ring-primary-500/50';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [databaseStatus, setDatabaseStatus] = useState<'checking' | 'connected' | 'unavailable'>('checking');
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const { t, lang, setLang, theme, toggleTheme } = useTranslation();

  const checkDatabase = useCallback(async (signal: AbortSignal) => {
    try {
      const { data } = await axios.get<{ status: string }>(`${API_ORIGIN}/healthz`, { signal, timeout: 5000 });
      if (!signal.aborted) setDatabaseStatus(data?.status === 'ok' ? 'connected' : 'unavailable');
    } catch {
      if (!signal.aborted) setDatabaseStatus('unavailable');
    }
  }, []);
  useVisiblePolling(checkDatabase, 30000);

  const statusText = {
    checking: t('databaseChecking', 'Checking database connection…'),
    connected: t('databaseConnected', 'Database connected'),
    unavailable: t('databaseUnavailable', 'Database connection unavailable'),
  }[databaseStatus];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setLoading(true);

    try {
      const { data } = await api.post('/auth/login', { email: email.trim(), password }, { timeout: 10000 });
      if (typeof data?.token !== 'string' || !data.token || typeof data?.user?.id !== 'string'
        || typeof data.user.email !== 'string' || typeof data.user.role !== 'string') {
        setError(t('signInServiceUnavailable', 'Could not reach the sign-in service. Try again or contact your administrator.'));
        return;
      }
      login(data.user, data.token);
      navigate('/');
    } catch (err) {
      if (!axios.isAxiosError<{ message?: string }>(err)) {
        setError(t('signInFailed', 'Could not sign in. Please try again.'));
        return;
      }
      const status = err.response?.status;
      const message = err.response?.data?.message;
      if (status === 401) {
        setError(t('signInWrongAccount', 'Invalid email or password. Use an account created on this server.'));
      } else if (typeof message === 'string' && (status === 400 || status === 403 || status === 429)) {
        setError(message);
      } else {
        setError(t('signInServiceUnavailable', 'Could not reach the sign-in service. Try again or contact your administrator.'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={`flex min-h-dvh items-center justify-center bg-background p-4 ${theme === 'dark' ? 'bg-[radial-gradient(ellipse_at_top_left,#15284b,transparent_48%),radial-gradient(ellipse_at_bottom_right,#15334a,transparent_40%)]' : ''}`}>
      <div className="glass-card relative w-full max-w-md rounded-3xl p-5 min-[400px]:p-8">
        {/* Theme & Language Controls */}
        <div className="absolute top-5 right-5 flex gap-2 min-[400px]:top-6 min-[400px]:right-6">
          <button
            onClick={toggleTheme}
            type="button"
            aria-label={theme === 'dark' ? t('switchLight', 'Switch to light mode') : t('switchDark', 'Switch to dark mode')}
            className="p-2 bg-white/5 hover:bg-white/10 text-text-muted hover:text-text border border-white/10 rounded-xl transition-all cursor-pointer hover:scale-105 active:scale-95 flex items-center justify-center shrink-0"
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
          <button
            onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
            type="button"
            aria-label={lang === 'en' ? 'বাংলা' : 'English'}
            className="px-2.5 py-1.5 bg-white/5 hover:bg-white/10 text-text-muted hover:text-text border border-white/10 rounded-xl text-xs font-bold transition-all cursor-pointer hover:scale-105 active:scale-95 shrink-0"
          >
            {lang === 'en' ? 'বাং' : 'EN'}
          </button>
        </div>

        <div className="mb-8 text-center">
          <img src={`${import.meta.env.BASE_URL}SCTN.png`} alt="SCTN" width={88} height={88} className="mx-auto size-[88px] object-contain min-[400px]:-mt-3" />
          <h1 className="mt-1 bg-gradient-to-r from-primary-400 to-accent bg-clip-text text-3xl font-bold text-transparent">
            {t('welcomeback', 'Welcome Back')}
          </h1>
          <p className="mt-2 text-sm text-text-muted">{t('verifyoncetrusteverywhere', 'Verify Once, Trust Everywhere')}</p>
        </div>

        {error && (
          <div role="alert" className="mb-4 rounded-lg border border-danger/20 bg-danger/10 p-3 text-sm text-danger">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-1">
            <label htmlFor="login-email" className="block text-sm font-medium text-text-muted">{t('emailaddress', 'Email Address')}</label>
            <div className="relative">
              <Mail aria-hidden="true" size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-text-muted" />
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputStyle}
                placeholder={t('enteremail', 'Enter your email')}
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <label htmlFor="login-password" className="text-sm font-medium text-text-muted">{t('password', 'Password')}</label>
              <a href="https://sctn.webda.in/login#" className="text-xs font-medium text-primary-400 hover:underline">
                {t('forgotpassword', 'Forgot password?')}
              </a>
            </div>
            <div className="relative">
              <Lock aria-hidden="true" size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-text-muted" />
              <input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputStyle}
                placeholder={t('enterpassword', 'Enter your password')}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary-600 to-primary-500 px-4 py-3 font-semibold text-white shadow-lg shadow-primary-500/20 transition-colors hover:from-primary-700 hover:to-primary-600 disabled:opacity-70"
          >
            {loading ? t('signingIn', 'Signing in…') : t('signin', 'Sign In')}
            {!loading && <ArrowRight size={17} aria-hidden="true" />}
          </button>
        </form>

        <footer className="mt-8 border-t border-text/15 pt-6 text-center text-sm text-text-muted">
          <p>{t('secureauth', 'Secure authentication powered by SCTN')}</p>
          <p role="status" title={statusText} className="mt-4 flex min-h-6 items-center justify-center gap-2">
            {databaseStatus === 'connected' && <ShieldCheck size={24} aria-hidden="true" className="text-success" />}
            {databaseStatus === 'unavailable' && <ShieldAlert size={24} aria-hidden="true" className="shrink-0 text-danger" />}
            <span className={databaseStatus === 'connected' ? 'sr-only' : undefined}>{statusText}</span>
          </p>
          <p className="mt-6">
            {t('donthaveaccount', "Don't have an account?")}{' '}
            <Link to="/register" className="font-medium text-accent hover:underline">
              {t('registerascitizen', 'Register as Citizen')}
            </Link>
          </p>
        </footer>
      </div>
    </main>
  );
};

export default Login;
