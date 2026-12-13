import type {
  AuthConfigResponse,
  AuthSession,
  CropCatalogItem,
  CropPreset,
  DashboardSummary,
  ExternalCropLookupResult,
  LiveWeatherResponse,
  ModelMetricsSummary,
  RecommendationResult,
  SoilInput,
  SoilTestRecord,
} from '../types/crop';

const SESSION_KEY = 'smart_crop_ai_session';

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

export async function fetchAuthConfig(): Promise<AuthConfigResponse> {
  try {
    const res = await fetch('/api/auth/config');
    if (res.ok) {
      return (await res.json()) as AuthConfigResponse;
    }
  } catch {
    // Ignore when backend is unreachable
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

export async function loginUser(
  username: string,
  password: string
): Promise<{ ok: true; session: AuthSession } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: username.trim(), password }),
    });

    if (res.ok) {
      const session = (await res.json()) as AuthSession;
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      return { ok: true, session };
    }

    const errData = (await res.json().catch(() => ({}))) as { error?: string };
    return {
      ok: false,
      error: errData.error ?? 'Invalid username or password.',
    };
  } catch {
    return {
      ok: false,
      error: 'Cannot reach backend API server. Make sure the server is running.',
    };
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
      body: JSON.stringify({
        username: username.trim(),
        fullName: fullName.trim(),
        password,
      }),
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
      error: 'Cannot reach backend API server to create account.',
    };
  }
}

export async function logoutUser(session: AuthSession | null): Promise<void> {
  if (session?.token) {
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

export async function fetchDashboardSummary(
  session: AuthSession
): Promise<{ summary?: DashboardSummary; unauthorized?: boolean; error?: string }> {
  try {
    const res = await fetch('/api/dashboard', {
      headers: { Authorization: `Bearer ${session.token}` },
    });
    if (res.status === 401) {
      clearSession();
      return { unauthorized: true };
    }
    if (res.ok) {
      return { summary: (await res.json()) as DashboardSummary };
    }
    return { error: 'Failed to load dashboard data.' };
  } catch {
    return { error: 'Backend server unavailable.' };
  }
}

export async function fetchCropCatalog(session: AuthSession): Promise<{
  crops: CropCatalogItem[];
  presets: CropPreset[];
  metrics: ModelMetricsSummary | null;
}> {
  const res = await fetch('/api/crops', {
    headers: { Authorization: `Bearer ${session.token}` },
  });
  if (!res.ok) {
    throw new Error('Failed to load crop dataset catalog from backend.');
  }
  return (await res.json()) as {
    crops: CropCatalogItem[];
    presets: CropPreset[];
    metrics: ModelMetricsSummary | null;
  };
}

export async function searchCropsOnline(
  query: string,
  session: AuthSession
): Promise<{
  query: string;
  matches: CropCatalogItem[];
  externalLookup: ExternalCropLookupResult | null;
}> {
  const res = await fetch(`/api/crops/search?q=${encodeURIComponent(query)}`, {
    headers: { Authorization: `Bearer ${session.token}` },
  });
  if (!res.ok) {
    throw new Error('Crop search failed.');
  }
  return (await res.json()) as {
    query: string;
    matches: CropCatalogItem[];
    externalLookup: ExternalCropLookupResult | null;
  };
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
  const res = await fetch('/api/recommend', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? 'ML crop recommendation request failed.');
  }

  return (await res.json()) as {
    recommendation: RecommendationResult;
    record: SoilTestRecord;
  };
}

export async function deleteAnalysisRecord(
  id: number,
  session: AuthSession
): Promise<boolean> {
  const res = await fetch(`/api/analyses/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${session.token}` },
  });
  return res.ok;
}

export async function retrainMlModel(
  session: AuthSession
): Promise<ModelMetricsSummary> {
  const res = await fetch('/api/ml/retrain', {
    method: 'POST',
    headers: { Authorization: `Bearer ${session.token}` },
  });
  if (!res.ok) {
    throw new Error('Failed to re-evaluate ML model.');
  }
  const data = (await res.json()) as { metrics: ModelMetricsSummary };
  return data.metrics;
}
