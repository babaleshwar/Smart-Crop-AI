import { recommendCrop } from '../config/cropRules';
import type {
  AuthConfigResponse,
  AuthSession,
  DashboardSummary,
  LiveWeatherResponse,
  RecommendationResult,
  SoilInput,
  SoilTestRecord,
} from '../types/crop';

const SESSION_KEY = 'smart_crop_ai_session';
const LOCAL_TESTS_KEY = 'smart_crop_ai_local_tests';

const DEMO_CREDENTIALS = {
  username: 'admin',
  password: 'admin123',
};

export function getSavedSession(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  sessionStorage.removeItem(SESSION_KEY);
}

function getLocalTests(): SoilTestRecord[] {
  try {
    const raw = sessionStorage.getItem(LOCAL_TESTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SoilTestRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalTests(tests: SoilTestRecord[]): void {
  sessionStorage.setItem(LOCAL_TESTS_KEY, JSON.stringify(tests));
}

function computeLocalSummary(): DashboardSummary {
  const tests = getLocalTests();
  const avgPh =
    tests.length > 0
      ? Number((tests.reduce((acc, r) => acc + r.ph, 0) / tests.length).toFixed(1))
      : null;

  const counts = new Map<string, number>();
  for (const row of tests) {
    if (row.recommendedCrop === 'Review Soil pH') continue;
    counts.set(row.recommendedCrop, (counts.get(row.recommendedCrop) ?? 0) + 1);
  }
  let topCrop: string | null = null;
  let topFreq = 0;
  for (const [crop, freq] of counts.entries()) {
    if (freq > topFreq) {
      topFreq = freq;
      topCrop = crop;
    }
  }

  return {
    totalAnalyses: tests.length,
    averagePh: avgPh,
    topCrop,
    status: 'Online',
    backendConnected: false,
    recentTests: tests,
  };
}

export async function loginUser(
  username: string,
  password: string
): Promise<{ ok: true; session: AuthSession } | { ok: false; error: string }> {
  const cleanUser = username.trim();

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: cleanUser, password }),
    });

    if (res.ok) {
      const session = (await res.json()) as AuthSession;
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      return { ok: true, session };
    }

    if (res.status === 401 || res.status === 400) {
      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      return {
        ok: false,
        error: errData.error ?? 'Invalid username or password.',
      };
    }
  } catch {
    // Backend unreachable — fall back cleanly to local demo auth
  }

  if (cleanUser === DEMO_CREDENTIALS.username && password === DEMO_CREDENTIALS.password) {
    const session: AuthSession = {
      username: DEMO_CREDENTIALS.username,
      fullName: 'Admin Specialist',
      role: 'Agronomy Specialist',
      token: 'local-demo-token',
      mode: 'offline',
      loggedInAt: new Date().toISOString(),
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { ok: true, session };
  }

  return {
    ok: false,
    error: 'Backend server unavailable. Demo login: admin / admin123.',
  };
}

export async function fetchAuthConfig(): Promise<AuthConfigResponse> {
  try {
    const res = await fetch('/api/auth/config');
    if (res.ok) {
      return (await res.json()) as AuthConfigResponse;
    }
  } catch {
    // Ignore when backend is offline
  }
  return { googleClientId: null, googleEnabled: false, emailEnabled: false };
}

export async function loginWithGoogle(
  credential: string
): Promise<{ ok: true; session: AuthSession } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential }),
    });
    if (res.ok) {
      const session = (await res.json()) as AuthSession;
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      return { ok: true, session };
    }
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    return { ok: false, error: err.error ?? 'Google Sign-In failed.' };
  } catch {
    return { ok: false, error: 'Cannot reach backend server for Google Sign-In.' };
  }
}

export async function emailCropReport(
  recommendation: RecommendationResult,
  recipientEmail: string,
  session: AuthSession
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/email-report', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify({ recommendation, recipientEmail }),
    });
    if (res.ok) {
      const data = (await res.json()) as { message: string };
      return { ok: true, message: data.message };
    }
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    return { ok: false, error: err.error ?? 'Could not send email report.' };
  } catch {
    return { ok: false, error: 'Backend server unavailable to send email.' };
  }
}

export async function registerUser(
  username: string,
  fullName: string,
  password: string
): Promise<{ ok: true; session: AuthSession } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: username.trim(), fullName: fullName.trim(), password }),
    });

    if (res.ok) {
      const session = (await res.json()) as AuthSession;
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      return { ok: true, session };
    }

    const errData = (await res.json().catch(() => ({}))) as { error?: string };
    return { ok: false, error: errData.error ?? 'Registration failed.' };
  } catch {
    return {
      ok: false,
      error: 'Start the backend server (`npm run dev` or `npm start`) to register new accounts.',
    };
  }
}

export async function logoutUser(session: AuthSession | null): Promise<void> {
  if (session?.mode === 'backend') {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.token}` },
      });
    } catch {
      // Ignore network errors on logout
    }
  }
  clearSession();
}

export async function fetchDashboardSummary(session: AuthSession): Promise<DashboardSummary> {
  if (session.mode === 'backend') {
    try {
      const res = await fetch('/api/dashboard', {
        headers: { Authorization: `Bearer ${session.token}` },
      });
      if (res.ok) {
        return (await res.json()) as DashboardSummary;
      }
    } catch {
      // Fall back to local summary
    }
  }
  return computeLocalSummary();
}

export async function fetchLiveWeather(
  params: { city: string } | { lat: number; lon: number },
  session: AuthSession
): Promise<{ ok: true; data: LiveWeatherResponse } | { ok: false; error: string }> {
  const qs =
    'city' in params
      ? `city=${encodeURIComponent(params.city)}`
      : `lat=${params.lat}&lon=${params.lon}`;

  try {
    const res = await fetch(`/api/weather?${qs}`, {
      headers: { Authorization: `Bearer ${session.token}` },
    });
    if (res.ok) {
      const data = (await res.json()) as LiveWeatherResponse;
      return { ok: true, data };
    }
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    return { ok: false, error: err.error ?? 'Failed to fetch live weather.' };
  } catch {
    return { ok: false, error: 'Cannot reach backend weather endpoint right now.' };
  }
}

export async function submitSoilAnalysis(
  input: SoilInput,
  session: AuthSession
): Promise<{ recommendation: RecommendationResult; record: SoilTestRecord }> {
  if (session.mode === 'backend') {
    try {
      const res = await fetch('/api/recommend', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify(input),
      });
      if (res.ok) {
        return (await res.json()) as {
          recommendation: RecommendationResult;
          record: SoilTestRecord;
        };
      }
    } catch {
      // Fallback to client-side recommendation engine
    }
  }

  const recommendation = recommendCrop(input, 'local');
  const existing = getLocalTests();
  const nextId = existing.reduce((max, r) => Math.max(max, r.id), 0) + 1;
  const record: SoilTestRecord = {
    id: nextId,
    date: new Date().toISOString().slice(0, 10),
    ...input,
    recommendedCrop: recommendation.crop,
    reason: recommendation.matchedRule,
    confidence: recommendation.confidence,
  };
  saveLocalTests([record, ...existing]);

  return { recommendation, record };
}

export async function deleteAnalysisRecord(
  id: number,
  session: AuthSession
): Promise<boolean> {
  if (session.mode === 'backend') {
    try {
      const res = await fetch(`/api/analyses/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.token}` },
      });
      if (res.ok) return true;
    } catch {
      // Fallback below
    }
  }

  const next = getLocalTests().filter((row) => row.id !== id);
  saveLocalTests(next);
  return true;
}
