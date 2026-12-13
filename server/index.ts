import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import {
  predictRandomForest,
  type SerializedRandomForest,
} from '../ml/random-forest.ts';
import {
  RECOMMENDATION_DISCLAIMER,
  getCropProfile,
  validateSoilInputNumbers,
} from '../src/config/cropRules.ts';
import {
  buildDatasetCatalogAndPresets,
  evaluateAndTrainFromCsv,
  filterDatasetCrops,
  lookupExternalCrop,
} from './catalog.ts';
import type {
  ModelMetricsSummary,
  RecommendationResult,
  SoilInput,
} from '../src/types/crop.ts';
import {
  createSession,
  createUserAccount,
  deleteSessionByToken,
  deleteSoilTest,
  findUserByUsername,
  getDashboardSummary,
  getSessionByToken,
  insertSoilTest,
  upsertGoogleUser,
  verifyPassword,
  type DbSession,
} from './db.ts';
import {
  isEmailConfigured,
  sendCropReportEmail,
  sendLoginWelcomeEmail,
} from './mailer.ts';

// Load local .env file if present (Node 24 built-in)
const envFilePath = resolve(process.cwd(), '.env');
if (existsSync(envFilePath)) {
  process.loadEnvFile(envFilePath);
}

const PORT = Number(process.env.PORT ?? 3001);
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID?.trim() || '';
const googleOAuthClient = GOOGLE_CLIENT_ID ? new OAuth2Client(GOOGLE_CLIENT_ID) : null;

// Load trained Random Forest model and evaluation metrics from disk
const MODEL_PATH = resolve(process.cwd(), 'server', 'data', 'crop-rf-model.json');
const METRICS_PATH = resolve(process.cwd(), 'server', 'data', 'model-metrics.json');

let rfModel: SerializedRandomForest | null = null;
let modelMetrics: ModelMetricsSummary | null = null;
const { crops: datasetCrops, presets: datasetPresets } = buildDatasetCatalogAndPresets();

try {
  if (existsSync(MODEL_PATH)) {
    rfModel = JSON.parse(readFileSync(MODEL_PATH, 'utf8')) as SerializedRandomForest;
  }
  if (existsSync(METRICS_PATH)) {
    modelMetrics = JSON.parse(readFileSync(METRICS_PATH, 'utf8')) as ModelMetricsSummary;
  }
} catch (err) {
  console.warn('[Smart Crop AI] Failed to load ML model artifact, using rule fallback:', err);
}

interface AuthedRequest extends Request {
  session?: DbSession;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    res.status(401).json({ error: 'Unauthorized. Please sign in.' });
    return;
  }
  const session = getSessionByToken(token);
  if (!session) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  req.session = session;
  next();
}

const app = express();
app.use(cors());
app.use(express.json());

// Public health & ML readiness endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'Online',
    service: 'Smart Crop AI Backend',
    database: 'SQLite (node:sqlite)',
    mlModel: rfModel
      ? `RandomForest (${rfModel.nTrees} trees, ${rfModel.classes.length} crops)`
      : 'Model Not Loaded',
    accuracy: modelMetrics?.models.primaryRandomForest.accuracy ?? null,
    timestamp: new Date().toISOString(),
  });
});

// Real account registration with salted scrypt password hashing
app.post('/api/auth/register', (req: Request, res: Response) => {
  const { username, fullName, password } = (req.body ?? {}) as {
    username?: string;
    fullName?: string;
    password?: string;
  };

  if (typeof username !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Username and password are required.' });
    return;
  }

  const created = createUserAccount(
    username,
    typeof fullName === 'string' ? fullName : username,
    password
  );
  if (!created.ok) {
    res.status(400).json({ error: created.error });
    return;
  }

  const session = createSession(created.user);
  res.status(201).json({
    token: session.token,
    username: session.username,
    fullName: session.fullName,
    role: session.role,
    mode: 'backend',
    loggedInAt: session.createdAt,
  });
});

// Login verified against SQLite salted scrypt password hashes
app.post('/api/auth/login', (req: Request, res: Response) => {
  const { username, password } = (req.body ?? {}) as {
    username?: string;
    password?: string;
  };

  if (typeof username !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Username and password are required.' });
    return;
  }

  const user = findUserByUsername(username);
  if (!user || !verifyPassword(password, user.salt, user.password_hash)) {
    res.status(401).json({
      error: 'Invalid username or password.',
    });
    return;
  }

  const session = createSession({
    username: user.username,
    fullName: user.full_name,
    role: user.role,
  });

  res.json({
    token: session.token,
    username: session.username,
    fullName: session.fullName,
    role: session.role,
    email: session.email,
    avatarUrl: session.avatarUrl,
    authProvider: session.authProvider,
    mode: 'backend',
    loggedInAt: session.createdAt,
  });
});

// Public auth config so the frontend knows whether Google OAuth & Gmail SMTP are configured
app.get('/api/auth/config', (_req: Request, res: Response) => {
  res.json({
    googleClientId: GOOGLE_CLIENT_ID || null,
    googleEnabled: Boolean(GOOGLE_CLIENT_ID),
    emailEnabled: isEmailConfigured(),
  });
});

// Verify Google Sign-In ID token, upsert user in SQLite, and send welcome/login alert email
app.post('/api/auth/google', async (req: Request, res: Response) => {
  if (!googleOAuthClient || !GOOGLE_CLIENT_ID) {
    res.status(503).json({
      error:
        'Google Sign-In is not configured on the server yet. Add GOOGLE_CLIENT_ID to your .env file.',
    });
    return;
  }

  const { credential } = (req.body ?? {}) as { credential?: string };
  if (typeof credential !== 'string' || !credential.trim()) {
    res.status(400).json({ error: 'Missing Google ID credential token.' });
    return;
  }

  try {
    const ticket = await googleOAuthClient.verifyIdToken({
      idToken: credential,
      audience: GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload?.email || !payload.email_verified || !payload.sub) {
      res.status(401).json({ error: 'Google account email could not be verified.' });
      return;
    }

    const { isNewUser, user } = upsertGoogleUser({
      email: payload.email,
      fullName: payload.name ?? payload.email.split('@')[0],
      avatarUrl: payload.picture,
      googleSub: payload.sub,
    });

    const session = createSession(user);
    const mailResult = await sendLoginWelcomeEmail({
      to: user.email,
      fullName: user.fullName,
      isNewUser,
    });

    res.json({
      token: session.token,
      username: session.username,
      fullName: session.fullName,
      role: session.role,
      email: session.email,
      avatarUrl: session.avatarUrl,
      authProvider: 'google',
      mode: 'backend',
      loggedInAt: session.createdAt,
      emailSent: mailResult.sent,
      emailNote: mailResult.sent
        ? `Login email sent to ${user.email}`
        : mailResult.reason,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid Google token';
    res.status(401).json({ error: `Google verification failed: ${msg}` });
  }
});

// Send soil analysis & crop recommendation report to the user's Gmail
app.post('/api/email-report', requireAuth, async (req: AuthedRequest, res: Response) => {
  const { recommendation, recipientEmail } = (req.body ?? {}) as {
    recommendation?: RecommendationResult;
    recipientEmail?: string;
  };

  if (!recommendation || !recommendation.crop || !recommendation.input) {
    res.status(400).json({ error: 'Missing recommendation report payload.' });
    return;
  }

  const targetEmail = (recipientEmail?.trim() || req.session?.email || '').trim();
  if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
    res.status(400).json({
      error: 'Please enter a valid Gmail/email address to send the report.',
    });
    return;
  }

  const result = await sendCropReportEmail({
    to: targetEmail,
    fullName: req.session?.fullName || req.session?.username || 'Farmer',
    recommendation,
  });

  if (!result.sent) {
    res.status(503).json({
      error: result.reason ?? 'Could not send email.',
    });
    return;
  }

  res.json({
    ok: true,
    sentTo: targetEmail,
    message: `Crop recommendation report sent to ${targetEmail}.`,
  });
});

app.post('/api/auth/logout', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (token) {
    deleteSessionByToken(token);
  }
  res.json({ ok: true });
});

// Live real-world weather proxy using Open-Meteo (free, no API key required)
app.get('/api/weather', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const cityQuery = typeof req.query.city === 'string' ? req.query.city.trim() : '';
    let lat = req.query.lat ? Number(req.query.lat) : NaN;
    let lon = req.query.lon ? Number(req.query.lon) : NaN;
    let resolvedCity = cityQuery || 'Detected Location';
    let country = '';

    if (cityQuery) {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        cityQuery
      )}&count=1&language=en&format=json`;
      const geoRes = await fetch(geoUrl, { signal: AbortSignal.timeout(8000) });
      if (!geoRes.ok) {
        res.status(502).json({ error: 'Weather geocoding service unavailable.' });
        return;
      }
      const geoData = (await geoRes.json()) as {
        results?: Array<{ name: string; country?: string; latitude: number; longitude: number }>;
      };
      const first = geoData.results?.[0];
      if (!first) {
        res.status(404).json({ error: `Could not find location "${cityQuery}".` });
        return;
      }
      lat = first.latitude;
      lon = first.longitude;
      resolvedCity = first.name;
      country = first.country ?? '';
    }

    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      res.status(400).json({ error: 'Provide either a city name or lat/lon coordinates.' });
      return;
    }

    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation&daily=precipitation_sum&forecast_days=3&timezone=auto`;
    const weatherRes = await fetch(weatherUrl, { signal: AbortSignal.timeout(8000) });
    if (!weatherRes.ok) {
      res.status(502).json({ error: 'Live weather forecast service unavailable.' });
      return;
    }

    const weatherJson = (await weatherRes.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        precipitation?: number;
        time?: string;
      };
      daily?: {
        precipitation_sum?: number[];
      };
    };

    const rawTemp = weatherJson.current?.temperature_2m ?? 25;
    const rawHum = weatherJson.current?.relative_humidity_2m ?? 65;
    // Use 3-day precipitation forecast sum (or current precipitation * 10), clamped to 20–300 mm agronomic scale
    const dailyPrecip = (weatherJson.daily?.precipitation_sum ?? []).reduce(
      (sum, v) => sum + (Number.isFinite(v) ? v : 0),
      0
    );
    const clampedTemp = Number(Math.min(45, Math.max(8, rawTemp)).toFixed(1));
    const clampedHumidity = Math.round(Math.min(100, Math.max(10, rawHum)));
    // Keep rainfall within valid 20-300 mm seasonal/analysis range while reflecting dry vs rainy weather
    const estimatedSeasonalRain = Math.round(Math.min(300, Math.max(20, 45 + dailyPrecip * 4)));

    res.json({
      city: resolvedCity,
      country,
      latitude: Number(lat.toFixed(4)),
      longitude: Number(lon.toFixed(4)),
      temperature: clampedTemp,
      humidity: clampedHumidity,
      rainfall: estimatedSeasonalRain,
      observedAt: weatherJson.current?.time ?? new Date().toISOString(),
      provider: 'Open-Meteo Live Weather',
    });
  } catch {
    res.status(502).json({
      error: 'Unable to reach live weather service. Please enter weather values manually.',
    });
  }
});

// Protected dashboard summary + persisted soil tests + ML model metrics
app.get('/api/dashboard', requireAuth, (req: AuthedRequest, res: Response) => {
  res.json(getDashboardSummary(req.session!.username, modelMetrics));
});

// Protected soil analysis using Random Forest ML Model + pH safeguard
app.post('/api/recommend', requireAuth, (req: AuthedRequest, res: Response) => {
  const body = (req.body ?? {}) as Partial<SoilInput>;
  const { isValid, errors } = validateSoilInputNumbers(body);

  if (!isValid) {
    res.status(400).json({
      error: 'Soil and weather parameters failed validation.',
      fields: errors,
    });
    return;
  }

  const cleanInput: SoilInput = {
    nitrogen: Number(body.nitrogen),
    phosphorus: Number(body.phosphorus),
    potassium: Number(body.potassium),
    temperature: Number(body.temperature),
    humidity: Number(body.humidity),
    ph: Number(body.ph),
    rainfall: Number(body.rainfall),
  };

  let recommendation: RecommendationResult;

  // Safeguard extreme pH before ML classification
  if (cleanInput.ph < 4.5 || cleanInput.ph > 8.5) {
    const profile = getCropProfile('Review Soil pH');
    const dir =
      cleanInput.ph < 4.5
        ? `strongly acidic (pH ${cleanInput.ph} < 4.5)`
        : `strongly alkaline (pH ${cleanInput.ph} > 8.5)`;
    recommendation = {
      crop: profile.displayName,
      scientificName: profile.scientificName,
      confidence: 100,
      status: 'Soil Warning',
      matchedRule: 'Agronomic Soil pH Guardrail (4.5–8.5)',
      reason: `Soil pH (${cleanInput.ph}) is ${dir}, which restricts root nutrient absorption. Remediate pH into the 5.5–7.5 window before sowing.`,
      guidance: profile.guidance,
      disclaimer: RECOMMENDATION_DISCLAIMER,
      input: cleanInput,
      modelUsed: 'pH Safety Guardrail + RandomForestClassifier',
      createdAt: new Date().toISOString(),
      source: 'ml-backend',
    };
  } else if (rfModel) {
    const mlPrediction = predictRandomForest(rfModel, [
      cleanInput.nitrogen,
      cleanInput.phosphorus,
      cleanInput.potassium,
      cleanInput.temperature,
      cleanInput.humidity,
      cleanInput.ph,
      cleanInput.rainfall,
    ]);

    const profile = getCropProfile(mlPrediction.label);
    const topMatches = mlPrediction.topMatches
      .filter((m) => m.probability > 0)
      .map((m) => ({
        crop: getCropProfile(m.label).displayName,
        probability: m.probability,
      }));

    const accuracyNote = modelMetrics
      ? ` (${modelMetrics.models.primaryRandomForest.accuracy}% test accuracy across ${modelMetrics.cropClasses} crops)`
      : '';

    recommendation = {
      crop: profile.displayName,
      scientificName: profile.scientificName,
      confidence: mlPrediction.confidence,
      status: mlPrediction.confidence >= 60 ? 'Optimal Match' : 'Moderate Match',
      matchedRule: `Random Forest Ensemble (${rfModel.nTrees} Decision Trees)${accuracyNote}`,
      reason: `Random Forest analyzed your soil NPK (${cleanInput.nitrogen}-${cleanInput.phosphorus}-${cleanInput.potassium}), pH (${cleanInput.ph}), ${cleanInput.temperature}°C temp, ${cleanInput.humidity}% humidity, and ${cleanInput.rainfall} mm rainfall, predicting ${profile.displayName} with ${mlPrediction.confidence}% tree consensus.`,
      guidance: profile.guidance,
      disclaimer: RECOMMENDATION_DISCLAIMER,
      input: cleanInput,
      topMatches,
      modelUsed: `RandomForestClassifier (${rfModel.nTrees} trees, ${rfModel.classes.length} crops)`,
      createdAt: new Date().toISOString(),
      source: 'ml-backend',
    };
  } else {
    res.status(503).json({
      error: 'Trained Random Forest model artifact is missing. Run `npm run train:ml` first.',
    });
    return;
  }

  const savedRecord = insertSoilTest(
    req.session!.username,
    cleanInput,
    recommendation.crop,
    recommendation.reason,
    recommendation.confidence
  );

  res.status(201).json({
    recommendation,
    record: savedRecord,
  });
});

// Delete a soil test record owned by current user
app.delete('/api/analyses/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid record ID.' });
    return;
  }

  const deleted = deleteSoilTest(id, req.session!.username);
  if (!deleted) {
    res.status(404).json({ error: 'Record not found.' });
    return;
  }

  res.json({ ok: true, id });
});

app.get('/api/crops', requireAuth, (_req: Request, res: Response) => {
  res.json({
    crops: datasetCrops,
    presets: datasetPresets,
    metrics: modelMetrics,
  });
});

// Live crop search across the 22-crop dataset + external Wikipedia botanical lookup
app.get('/api/crops/search', requireAuth, async (req: Request, res: Response) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const matches = filterDatasetCrops(datasetCrops, q);

  if (!q || matches.length > 0) {
    res.json({
      query: q,
      matches,
      externalLookup: null,
    });
    return;
  }

  const externalLookup = await lookupExternalCrop(q);
  res.json({
    query: q,
    matches: [],
    externalLookup,
  });
});

// Live ML model re-evaluation on crop_recommendation.csv
app.post('/api/ml/retrain', requireAuth, (_req: Request, res: Response) => {
  const { model, metrics } = evaluateAndTrainFromCsv();
  rfModel = model;
  modelMetrics = metrics;
  res.json({ ok: true, metrics });
});

app.get('/privacy', (_req: Request, res: Response) => {
  res.type('html').send(`<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Privacy Policy | Smart Crop AI</title></head>
<body style="font-family:system-ui,sans-serif;max-width:720px;margin:40px auto;padding:0 20px;line-height:1.6;color:#1e293b;">
  <h1 style="color:#065f46;">Privacy Policy — Smart Crop AI</h1>
  <p><strong>Effective Date:</strong> December 2026</p>
  <p>Smart Crop AI collects only your name, verified email address, and profile avatar when you sign in with Google, plus the soil and weather parameters you voluntarily submit for crop recommendation.</p>
  <ul>
    <li>Your Google email is used solely to authenticate your session, save your soil test history, and send welcome or crop report emails when requested.</li>
    <li>We never sell, rent, or share your personal data with third parties.</li>
    <li>You can delete your saved soil test records anytime inside the Dashboard.</li>
  </ul>
  <p><a href="/" style="color:#065f46;font-weight:600;">&larr; Back to Smart Crop AI</a></p>
</body>
</html>`);
});

app.get('/terms', (_req: Request, res: Response) => {
  res.type('html').send(`<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Terms of Service | Smart Crop AI</title></head>
<body style="font-family:system-ui,sans-serif;max-width:720px;margin:40px auto;padding:0 20px;line-height:1.6;color:#1e293b;">
  <h1 style="color:#065f46;">Terms of Service — Smart Crop AI</h1>
  <p>Crop recommendations generated by Smart Crop AI are indicative only and based on calibrated machine learning models. Always validate recommendations with local agricultural experts and laboratory soil tests before field application.</p>
  <p><a href="/" style="color:#065f46;font-weight:600;">&larr; Back to Smart Crop AI</a></p>
</body>
</html>`);
});

// Serve built production frontend when `dist/` exists (for real-world deployment via `npm start`)
const DIST_DIR = resolve(process.cwd(), 'dist');
if (existsSync(resolve(DIST_DIR, 'index.html'))) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/')) {
      next();
      return;
    }
    res.sendFile(resolve(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(
    `[Smart Crop AI] Server running at http://127.0.0.1:${PORT} | ML: ${rfModel ? `RandomForest (${rfModel.nTrees} trees)` : 'Fallback'
    }`
  );
});
