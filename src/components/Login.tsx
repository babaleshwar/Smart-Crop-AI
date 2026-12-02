import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  ShieldCheck,
  Sprout,
  UserPlus,
} from 'lucide-react';
import {
  fetchAuthConfig,
  loginUser,
  loginWithGoogle,
  registerUser,
} from '../services/api';
import type { AuthConfigResponse, AuthSession } from '../types/crop';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: string;
              size?: string;
              width?: number | string;
              text?: string;
              shape?: string;
            }
          ) => void;
        };
      };
    };
  }
}

interface LoginProps {
  onLoginSuccess: (session: AuthSession) => void;
}

export function Login({ onLoginSuccess }: LoginProps) {
  const headingId = useId();
  const usernameId = useId();
  const fullNameId = useId();
  const passwordId = useId();
  const errorId = useId();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [authConfig, setAuthConfig] = useState<AuthConfigResponse>({
    googleClientId: null,
    googleEnabled: false,
    emailEnabled: false,
  });
  const [showGoogleSetup, setShowGoogleSetup] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    void fetchAuthConfig().then((cfg) => {
      if (active) setAuthConfig(cfg);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const clientId = authConfig.googleClientId;
    if (!clientId) return;

    let attempts = 0;
    let timerId: number | undefined;

    const mountGoogleButton = () => {
      const gis = window.google?.accounts?.id;
      const container = googleBtnRef.current;
      if (!gis || !container) {
        if (attempts < 25) {
          attempts++;
          timerId = window.setTimeout(mountGoogleButton, 200);
        }
        return;
      }

      container.innerHTML = '';
      gis.initialize({
        client_id: clientId,
        callback: async (response) => {
          if (!response.credential) {
            setError('Google did not return an ID credential.');
            return;
          }
          setError('');
          setIsSubmitting(true);
          try {
            const result = await loginWithGoogle(response.credential);
            if (result.ok) {
              onLoginSuccess(result.session);
            } else {
              setError(result.error);
            }
          } finally {
            setIsSubmitting(false);
          }
        },
      });

      gis.renderButton(container, {
        theme: 'outline',
        size: 'large',
        width: container.offsetWidth || 380,
        text: 'continue_with',
        shape: 'rectangular',
      });
    };

    mountGoogleButton();
    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [authConfig.googleClientId, onLoginSuccess]);

  const handleAutofill = () => {
    setMode('login');
    setUsername('admin');
    setPassword('admin123');
    setError('');
  };

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (!username.trim() || !password) {
      setError('Please enter both username and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result =
        mode === 'login'
          ? await loginUser(username, password)
          : await registerUser(username, fullName, password);

      if (result.ok) {
        onLoginSuccess(result.session);
      } else {
        setError(result.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-dvh bg-slate-50 flex items-stretch">
      <div className="w-full grid grid-cols-1 lg:grid-cols-2 min-h-dvh">
        {/* Left Brand Hero Panel */}
        <section
          aria-label="Smart Crop AI overview"
          className="relative overflow-hidden bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 text-white p-8 sm:p-12 lg:p-14 flex flex-col justify-between"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-emerald-400/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-teal-300/10 blur-3xl"
          />

          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-10">
              <div className="h-11 w-11 rounded-xl bg-emerald-500/25 border border-emerald-300/30 flex items-center justify-center shadow-sm">
                <Sprout className="h-6 w-6 text-emerald-200" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xl font-bold tracking-tight">Smart Crop AI</p>
                <p className="text-xs text-emerald-200/80 font-medium">
                  Precision Agronomy &amp; ML Crop Advisor
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-700/60 border border-emerald-400/30 px-3.5 py-1 text-xs font-semibold text-emerald-100 mb-6">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
              Google OAuth + Gmail Reports + Random Forest ML
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.12] mb-5">
              Real-world AI crop recommendations for maximum harvest yield.
            </h1>

            <p className="text-emerald-100/90 text-base sm:text-lg max-w-xl leading-relaxed mb-10">
              Sign in with your Gmail account, sync live Open-Meteo weather, run our 22-crop
              Random Forest model, and receive soil reports directly in your inbox.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
              <div className="rounded-xl bg-white/10 border border-white/15 p-4 backdrop-blur-xs">
                <p className="font-semibold text-sm text-white mb-1">Google Sign-In</p>
                <p className="text-xs text-emerald-100/80 leading-relaxed">
                  Verified Gmail OAuth login with welcome &amp; login email alerts
                </p>
              </div>
              <div className="rounded-xl bg-white/10 border border-white/15 p-4 backdrop-blur-xs">
                <p className="font-semibold text-sm text-white mb-1">Gmail Soil Reports</p>
                <p className="text-xs text-emerald-100/80 leading-relaxed">
                  One-click Nodemailer crop guidance delivered to your Gmail
                </p>
              </div>
              <div className="rounded-xl bg-white/10 border border-white/15 p-4 backdrop-blur-xs">
                <p className="font-semibold text-sm text-white mb-1">Random Forest ML</p>
                <p className="text-xs text-emerald-100/80 leading-relaxed">
                  35-tree ensemble trained on 2,200 rows across 22 crops
                </p>
              </div>
              <div className="rounded-xl bg-white/10 border border-white/15 p-4 backdrop-blur-xs">
                <p className="font-semibold text-sm text-white mb-1">Live Weather Sync</p>
                <p className="text-xs text-emerald-100/80 leading-relaxed">
                  Real-time city or GPS temperature, humidity &amp; rainfall
                </p>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-10 pt-6 border-t border-emerald-700/60 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-200/80">
            <span>Smart Crop AI • Full-Stack ML Platform</span>
            <span>v2.1 Google OAuth Edition</span>
          </div>
        </section>

        {/* Right Login / Register Panel */}
        <section className="flex items-center justify-center p-6 sm:p-10 lg:p-14 bg-white">
          <div className="w-full max-w-md">
            <div className="mb-6">
              <h2
                id={headingId}
                className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
              >
                {mode === 'login' ? 'Sign in to Dashboard' : 'Create Agronomist Account'}
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Sign in with Google/Gmail or use your Smart Crop AI account.
              </p>
            </div>

            {/* Continue with Google (Option 2) */}
            <div className="mb-5">
              {authConfig.googleEnabled ? (
                <div className="space-y-2">
                  <div
                    ref={googleBtnRef}
                    className="w-full min-h-[44px] flex justify-center"
                  />
                  <p className="text-[11px] text-center text-slate-500 flex items-center justify-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    {authConfig.emailEnabled
                      ? 'Sends a verified login alert & welcome email to your Gmail'
                      : 'Google login ready (add SMTP_EMAIL & SMTP_APP_PASSWORD in .env for emails)'}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setShowGoogleSetup((prev) => !prev)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-800 flex items-center justify-center gap-2.5 transition cursor-pointer"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                    <span>Continue with Google (Setup Required)</span>
                  </button>

                  {showGoogleSetup && (
                    <div className="rounded-lg bg-white border border-emerald-200 p-3 text-xs text-slate-700 space-y-1.5">
                      <p className="font-bold text-emerald-800">
                        Enable Google Sign-In &amp; Gmail Emails in 2 steps:
                      </p>
                      <p>
                        1. Create a <code className="bg-slate-100 px-1 rounded">.env</code> file
                        (copy <code className="bg-slate-100 px-1 rounded">.env.example</code>) with{' '}
                        <code className="bg-slate-100 px-1 rounded">GOOGLE_CLIENT_ID</code> from
                        Google Cloud Console.
                      </p>
                      <p>
                        2. Add <code className="bg-slate-100 px-1 rounded">SMTP_EMAIL</code> &amp;{' '}
                        <code className="bg-slate-100 px-1 rounded">SMTP_APP_PASSWORD</code> (Gmail
                        App Password) and restart the server.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="relative flex py-2 items-center mb-4">
              <div className="flex-grow border-t border-slate-200" />
              <span className="shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Or continue with username
              </span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            {/* Auth Mode Switch */}
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 mb-4">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-emerald-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-emerald-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Create Account
              </button>
            </div>

            {mode === 'login' && (
              <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                  <KeyRound className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  <span className="text-slate-700">
                    Demo:{' '}
                    <code className="rounded bg-white px-1.5 py-0.5 font-semibold text-emerald-800 border border-emerald-200">
                      admin
                    </code>{' '}
                    /{' '}
                    <code className="rounded bg-white px-1.5 py-0.5 font-semibold text-emerald-800 border border-emerald-200">
                      admin123
                    </code>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleAutofill}
                  className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100/70 transition cursor-pointer"
                >
                  Autofill
                </button>
              </div>
            )}

            {error && (
              <div
                id={errorId}
                role="alert"
                className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3.5 flex items-start gap-2.5 text-sm text-red-800"
              >
                <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form
              aria-labelledby={headingId}
              onSubmit={handleSubmit}
              className="space-y-4"
              noValidate
            >
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor={fullNameId}
                    className="block text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id={fullNameId}
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    enterKeyHint="next"
                    placeholder="e.g. Dr. Ramesh Patel"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full min-h-[48px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base text-slate-900 placeholder:text-slate-400 transition hover:border-emerald-400 focus:border-emerald-600"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor={usernameId}
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  Username
                </label>
                <input
                  id={usernameId}
                  name="username"
                  type="text"
                  required
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="next"
                  placeholder={mode === 'login' ? 'e.g. admin' : '3–24 letters or numbers'}
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (error) setError('');
                  }}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? errorId : undefined}
                  className="w-full min-h-[48px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base text-slate-900 placeholder:text-slate-400 transition hover:border-emerald-400 focus:border-emerald-600"
                />
              </div>

              <div>
                <label
                  htmlFor={passwordId}
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id={passwordId}
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    enterKeyHint="done"
                    placeholder={mode === 'login' ? 'Enter password' : 'Minimum 6 characters'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? errorId : undefined}
                    className="w-full min-h-[48px] rounded-xl border border-slate-300 bg-white pl-4 pr-12 py-2.5 text-base text-slate-900 placeholder:text-slate-400 transition hover:border-emerald-400 focus:border-emerald-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-1 my-1 px-3 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 flex items-center justify-center transition cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[48px] rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-sm px-5 py-3 shadow-sm shadow-emerald-900/15 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {mode === 'register' && <UserPlus className="h-4 w-4" aria-hidden="true" />}
                <span>
                  {isSubmitting
                    ? 'Please wait...'
                    : mode === 'login'
                    ? 'Sign In to System'
                    : 'Create Account & Sign In'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              <span>Google OAuth 2.0 • Nodemailer Gmail SMTP • SQLite</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
