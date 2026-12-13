export type SoilFieldKey =
  | 'nitrogen'
  | 'phosphorus'
  | 'potassium'
  | 'temperature'
  | 'humidity'
  | 'ph'
  | 'rainfall';

export interface SoilInput {
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  temperature: number;
  humidity: number;
  ph: number;
  rainfall: number;
}

export type SoilFormValues = Record<SoilFieldKey, string>;

export type SoilFormErrors = Partial<Record<SoilFieldKey, string>>;

export type RecommendedCropName = string;

export interface FarmingGuidance {
  sowing: string;
  irrigation: string;
  fertilizer: string;
  soilCare: string;
}

export interface CropProbabilityMatch {
  crop: string;
  probability: number;
}

export interface RecommendationResult {
  crop: RecommendedCropName;
  scientificName: string;
  confidence: number;
  status: 'Optimal Match' | 'Moderate Match' | 'Soil Warning';
  matchedRule: string;
  reason: string;
  guidance: FarmingGuidance;
  disclaimer: string;
  input: SoilInput;
  topMatches?: CropProbabilityMatch[];
  modelUsed?: string;
  createdAt?: string;
  source?: 'ml-backend' | 'local';
}

export interface SoilTestRecord {
  id: number;
  date: string;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  temperature: number;
  humidity: number;
  ph: number;
  rainfall: number;
  recommendedCrop: RecommendedCropName;
  reason: string;
  confidence?: number;
}

export interface ModelMetricsSummary {
  datasetPath: string;
  totalRows: number;
  cropClasses: number;
  trainRows?: number;
  testRows?: number;
  trainedAt?: string;
  models: {
    baselineGaussianNB: { accuracy: number; macroF1: number };
    primaryRandomForest: {
      accuracy: number;
      macroF1: number;
      correct?: number;
      total?: number;
      nTrees: number;
      avgInferenceMs: number;
    };
  };
}

export interface DashboardSummary {
  totalAnalyses: number;
  averagePh: number | null;
  topCrop: string | null;
  status: 'Online';
  backendConnected: boolean;
  recentTests: SoilTestRecord[];
  modelMetrics?: ModelMetricsSummary | null;
}

export interface LiveWeatherResponse {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  temperature: number;
  humidity: number;
  rainfall: number;
  observedAt: string;
  provider: string;
}

export interface CropPreset {
  id: string;
  name: string;
  badge: string;
  subtitle: string;
  isPrimary?: boolean;
  values: SoilInput;
}

export type CropCategory = 'Cereal' | 'Pulses' | 'Cash / Fiber' | 'Fruit' | 'Plantation';
export type CropSeason = 'Kharif' | 'Rabi' | 'Zaid' | 'Perennial' | 'Year-round';

export interface CropCatalogItem {
  id: string;
  name: string;
  scientificName: string;
  category: CropCategory;
  season: CropSeason;
  duration: string;
  description: string;
  optimalNpk: string;
  optimalTemp: number;
  tempTolerance: string;
  phRange: string;
  optimalPh: number;
  optimalRainfall: number;
  rainfallRange: string;
  soilTexture: string;
  expectedYield: string;
  sampleCount?: number;
  guidance: FarmingGuidance;
}

export interface ExternalCropLookupResult {
  title: string;
  description: string;
  extract: string;
  thumbnailUrl?: string;
  sourceUrl: string;
  inMlDataset: boolean;
}

export type ActivePage = 'dashboard' | 'analysis' | 'catalog';

export interface AuthSession {
  username: string;
  fullName: string;
  role: string;
  token: string;
  mode: 'backend' | 'offline';
  loggedInAt: string;
  email?: string;
  avatarUrl?: string;
  authProvider?: 'local' | 'google';
  emailSent?: boolean;
  emailNote?: string;
}

export interface AuthConfigResponse {
  googleClientId: string | null;
  googleEnabled: boolean;
  emailEnabled: boolean;
}
