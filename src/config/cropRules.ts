import type {
  CropCatalogItem,
  CropPreset,
  FarmingGuidance,
  RecommendationResult,
  RecommendedCropName,
  SoilFieldKey,
  SoilFormErrors,
  SoilFormValues,
  SoilInput,
} from '../types/crop';

/**
 * Mandatory disclaimer displayed on every crop recommendation result.
 */
export const RECOMMENDATION_DISCLAIMER =
  'Indicative only. Please validate with local agricultural experts and actual soil-test data before field use.';

/**
 * Field metadata & hard validation bounds for the 7 soil/weather inputs.
 */
export interface FieldLimitConfig {
  key: SoilFieldKey;
  label: string;
  shortLabel: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  placeholder: string;
  helperText: string;
  group: 'nutrients' | 'climate';
}

export const SOIL_FIELD_CONFIGS: FieldLimitConfig[] = [
  {
    key: 'nitrogen',
    label: 'Nitrogen (N)',
    shortLabel: 'N',
    unit: 'kg/ha',
    min: 0,
    max: 200,
    step: 1,
    placeholder: 'e.g. 90',
    helperText: 'Range: 0 – 200 kg/ha',
    group: 'nutrients',
  },
  {
    key: 'phosphorus',
    label: 'Phosphorus (P)',
    shortLabel: 'P',
    unit: 'kg/ha',
    min: 0,
    max: 200,
    step: 1,
    placeholder: 'e.g. 42',
    helperText: 'Range: 0 – 200 kg/ha',
    group: 'nutrients',
  },
  {
    key: 'potassium',
    label: 'Potassium (K)',
    shortLabel: 'K',
    unit: 'kg/ha',
    min: 0,
    max: 200,
    step: 1,
    placeholder: 'e.g. 43',
    helperText: 'Range: 0 – 200 kg/ha',
    group: 'nutrients',
  },
  {
    key: 'ph',
    label: 'Soil pH',
    shortLabel: 'pH',
    unit: 'pH',
    min: 3,
    max: 10,
    step: 0.1,
    placeholder: 'e.g. 6.5',
    helperText: 'Range: 3.0 – 10.0 pH',
    group: 'nutrients',
  },
  {
    key: 'temperature',
    label: 'Temperature',
    shortLabel: 'Temp',
    unit: '°C',
    min: 8,
    max: 45,
    step: 0.5,
    placeholder: 'e.g. 24',
    helperText: 'Range: 8 – 45 °C',
    group: 'climate',
  },
  {
    key: 'humidity',
    label: 'Humidity',
    shortLabel: 'Humidity',
    unit: '%',
    min: 10,
    max: 100,
    step: 1,
    placeholder: 'e.g. 80',
    helperText: 'Range: 10 – 100 %',
    group: 'climate',
  },
  {
    key: 'rainfall',
    label: 'Rainfall',
    shortLabel: 'Rainfall',
    unit: 'mm',
    min: 20,
    max: 300,
    step: 1,
    placeholder: 'e.g. 203',
    helperText: 'Range: 20 – 300 mm',
    group: 'climate',
  },
];

export const EMPTY_SOIL_FORM: SoilFormValues = {
  nitrogen: '',
  phosphorus: '',
  potassium: '',
  temperature: '',
  humidity: '',
  ph: '',
  rainfall: '',
};

/**
 * Easy-to-edit presets for quick testing.
 * Includes the 3 core presets (Rice, Cotton, Chickpea) plus Banana & Millet.
 */
export const CROP_PRESETS: CropPreset[] = [
  {
    id: 'rice',
    name: 'Rice',
    badge: 'Kharif • High Rain',
    subtitle: 'N 90, P 42, K 43, Temp 21°C, Hum 82%, pH 6.5, Rain 203mm',
    isPrimary: true,
    values: {
      nitrogen: 90,
      phosphorus: 42,
      potassium: 43,
      temperature: 21,
      humidity: 82,
      ph: 6.5,
      rainfall: 203,
    },
  },
  {
    id: 'cotton',
    name: 'Cotton',
    badge: 'Cash Crop • High N',
    subtitle: 'N 118, P 46, K 20, Temp 24°C, Hum 80%, pH 6.9, Rain 80mm',
    isPrimary: true,
    values: {
      nitrogen: 118,
      phosphorus: 46,
      potassium: 20,
      temperature: 24,
      humidity: 80,
      ph: 6.9,
      rainfall: 80,
    },
  },
  {
    id: 'chickpea',
    name: 'Chickpea',
    badge: 'Rabi • Low Humidity',
    subtitle: 'N 40, P 68, K 80, Temp 19°C, Hum 17%, pH 7.2, Rain 80mm',
    isPrimary: true,
    values: {
      nitrogen: 40,
      phosphorus: 68,
      potassium: 80,
      temperature: 19,
      humidity: 17,
      ph: 7.2,
      rainfall: 80,
    },
  },
  {
    id: 'banana',
    name: 'Banana',
    badge: 'Fruit • High K',
    subtitle: 'N 100, P 75, K 165, Temp 27°C, Hum 84%, pH 6.4, Rain 110mm',
    isPrimary: false,
    values: {
      nitrogen: 100,
      phosphorus: 75,
      potassium: 165,
      temperature: 27,
      humidity: 84,
      ph: 6.4,
      rainfall: 110,
    },
  },
  {
    id: 'millet',
    name: 'Millet',
    badge: 'Dryland • Hardy',
    subtitle: 'N 35, P 30, K 32, Temp 31°C, Hum 45%, pH 6.6, Rain 55mm',
    isPrimary: false,
    values: {
      nitrogen: 35,
      phosphorus: 30,
      potassium: 32,
      temperature: 31,
      humidity: 45,
      ph: 6.6,
      rainfall: 55,
    },
  },
];

/**
 * Editable rule thresholds and agronomic guidance profiles.
 */
export const CROP_RULE_THRESHOLDS = {
  phMin: 4.5,
  phMax: 8.5,
  rice: { minRainfall: 150, minHumidity: 70 },
  banana: { minPotassium: 150, minHumidity: 75 },
  cotton: {
    minRainfall: 60,
    maxRainfall: 120,
    minTemp: 21,
    maxTemp: 30,
    minNitrogen: 100,
  },
  chickpea: {
    maxHumidity: 40,
    minPh: 6,
    maxPh: 8.5,
    minPhosphorus: 50,
    minPotassium: 50,
  },
} as const;

export const CROP_GUIDANCE_MAP: Record<
  RecommendedCropName,
  { scientificName: string; guidance: FarmingGuidance }
> = {
  'Review Soil pH': {
    scientificName: 'Soil Remediation Required',
    guidance: {
      sowing: 'Hold main crop sowing until soil pH is corrected within the 5.5–7.5 window for reliable germination.',
      irrigation: 'Use clean, low-salinity irrigation water and flush excess salts if soil pH exceeds 8.5.',
      fertilizer: 'Avoid heavy synthetic NPK dosing before pH correction, as nutrients lock up in extreme acidity or alkalinity.',
      soilCare: 'Apply agricultural lime for acidic soils (pH < 4.5) or gypsum with organic compost for alkaline soils (pH > 8.5), then re-test after 4–6 weeks.',
    },
  },
  Rice: {
    scientificName: 'Oryza sativa',
    guidance: {
      sowing: 'Transplant 21–25 day old healthy seedlings at 20 × 15 cm spacing into well-puddled, leveled fields.',
      irrigation: 'Maintain 2–5 cm shallow standing water during vegetative growth and drain 10–15 days before harvest.',
      fertilizer: 'Split Nitrogen in 3 doses (basal, active tillering, panicle initiation); apply full Phosphorus and Potassium at puddling.',
      soilCare: 'Incorporate green manure or well-decomposed farmyard manure to boost water retention in clayey-loam soil.',
    },
  },
  Banana: {
    scientificName: 'Musa acuminata',
    guidance: {
      sowing: 'Plant disease-free tissue-cultured plantlets or sword suckers in 45 × 45 × 45 cm pits spaced 1.8 × 1.8 m apart.',
      irrigation: 'Provide frequent, light drip or basin irrigation every 3–5 days; avoid waterlogging around the rhizome.',
      fertilizer: 'Feed potassium-rich fertilizer splits regularly from month 2 to bunch emergence to support heavy fruit filling.',
      soilCare: 'Mulch thickly with organic straw around the base to conserve moisture, suppress weeds, and protect shallow roots.',
    },
  },
  Cotton: {
    scientificName: 'Gossypium hirsutum',
    guidance: {
      sowing: 'Sow acid-delinted seeds at 4–5 cm depth in warm, well-drained beds once daytime temperatures stabilize above 21°C.',
      irrigation: 'Irrigate at critical flowering and boll-development stages; avoid excess water during early vegetative growth.',
      fertilizer: 'Balance high Nitrogen with basal Phosphorus and Potassium splits at squaring and boll formation to prevent rank growth.',
      soilCare: 'Ensure deep-plowed, well-aerated black or alluvial loam with raised ridges for rapid excess rainwater drainage.',
    },
  },
  Chickpea: {
    scientificName: 'Cicer arietinum',
    guidance: {
      sowing: 'Treat seeds with Rhizobium inoculant and sow in rows 30 cm apart during cool, dry post-monsoon conditions.',
      irrigation: 'Give one light pre-flowering and one pod-filling irrigation if winter rains are absent; never over-irrigate.',
      fertilizer: 'Apply moderate-to-high Phosphorus as a starter dose; Nitrogen needs are low due to natural root nodule fixation.',
      soilCare: 'Maintain loose, well-drained loamy seedbeds and scout early for pod borer and wilt in compact soils.',
    },
  },
  Millet: {
    scientificName: 'Pennisetum glaucum / Eleusine coracana',
    guidance: {
      sowing: 'Sow 2–3 cm deep in 30–45 cm rows at the onset of light rains or with minimal residual soil moisture.',
      irrigation: 'Highly drought-resilient; one supplemental irrigation at flowering or grain-filling dramatically lifts yield.',
      fertilizer: 'Apply modest organic compost and a light basal Nitrogen + Phosphorus dose; top-dress N only if rainfall is steady.',
      soilCare: 'Use shallow inter-cultivation at 20–25 days to break soil crust, conserve moisture, and control early weeds.',
    },
  },
};

export interface ResolvedCropProfile {
  displayName: string;
  scientificName: string;
  guidance: FarmingGuidance;
}

const EXTRA_ML_PROFILES: Record<string, ResolvedCropProfile> = {
  rice: { displayName: 'Rice', ...CROP_GUIDANCE_MAP.Rice },
  banana: { displayName: 'Banana', ...CROP_GUIDANCE_MAP.Banana },
  cotton: { displayName: 'Cotton', ...CROP_GUIDANCE_MAP.Cotton },
  chickpea: { displayName: 'Chickpea', ...CROP_GUIDANCE_MAP.Chickpea },
  millet: { displayName: 'Millet', ...CROP_GUIDANCE_MAP.Millet },
  maize: {
    displayName: 'Maize',
    scientificName: 'Zea mays',
    guidance: {
      sowing: 'Plant hybrid seeds on ridges at 60 × 20 cm spacing at 4–5 cm depth after pre-sowing moisture check.',
      irrigation: 'Irrigate critically at knee-high, tasseling, and silking stages; drain standing rainwater within 24 hours.',
      fertilizer: 'Split Nitrogen in 3 doses (basal, knee-high, pre-tasseling) with basal Phosphorus, Potassium, and Zinc.',
      soilCare: 'Earth up rows at 30 days after sowing to improve root anchorage and prevent lodging.',
    },
  },
  kidneybeans: {
    displayName: 'Kidney Beans',
    scientificName: 'Phaseolus vulgaris',
    guidance: {
      sowing: 'Sow treated seeds at 30 × 10 cm spacing in cool, friable soil with adequate residual moisture.',
      irrigation: 'Provide light, uniform irrigation during flowering and pod elongation without waterlogging.',
      fertilizer: 'Supply starter Nitrogen (20–30 kg/ha) alongside Phosphorus because Rajma nodulates weakly in plain soils.',
      soilCare: 'Avoid crusting clay or saline fields; keep inter-row topsoil aerated.',
    },
  },
  pigeonpeas: {
    displayName: 'Pigeon Peas',
    scientificName: 'Cajanus cajan',
    guidance: {
      sowing: 'Sow Rhizobium-inoculated seed at monsoon onset in 60–90 cm rows; ideal for intercropping with short pulses.',
      irrigation: 'Primarily rainfed; provide one supplemental irrigation at pod-filling during prolonged dry spells.',
      fertilizer: 'Band-place Phosphorus and sulfur at sowing; minimal Nitrogen is needed after nodulation.',
      soilCare: 'Ensure deep, well-drained furrows to prevent Phytophthora stem blight.',
    },
  },
  mothbeans: {
    displayName: 'Moth Beans',
    scientificName: 'Vigna aconitifolia',
    guidance: {
      sowing: 'Broadcast or drill at 30 cm row spacing with early light monsoon showers in sandy dryland soils.',
      irrigation: 'Extremely drought-hardy; generally thrives rainfed without supplemental irrigation.',
      fertilizer: 'Apply a light basal Phosphorus dose (20–30 kg/ha) and well-rotted compost.',
      soilCare: 'Conserves topsoil from wind erosion; avoid heavy, poorly drained clay.',
    },
  },
  mungbean: {
    displayName: 'Mung Bean',
    scientificName: 'Vigna radiata',
    guidance: {
      sowing: 'Sow in 30 cm rows after Rhizobium seed treatment for quick 60–70 day maturity.',
      irrigation: 'Give 1–2 light irrigations at pre-flowering and pod-fill in dry summer/spring crops.',
      fertilizer: 'Apply starter Phosphorus (40 kg/ha) and low Nitrogen (15–20 kg/ha) at planting.',
      soilCare: 'Harvest pods promptly at 80% maturity to avoid shattering in humid weather.',
    },
  },
  blackgram: {
    displayName: 'Black Gram',
    scientificName: 'Vigna mungo',
    guidance: {
      sowing: 'Sow at 30 × 10 cm spacing on well-drained loamy beds during warm, moderately humid conditions.',
      irrigation: 'Avoid waterlogging; irrigate lightly only during flowering if rainfall pauses.',
      fertilizer: 'Use basal Phosphorus and Potassium with biofertilizer seed coating.',
      soilCare: 'Monitor early for yellow mosaic virus vectors and keep field bunds weed-free.',
    },
  },
  lentil: {
    displayName: 'Lentil',
    scientificName: 'Lens culinaris',
    guidance: {
      sowing: 'Sow in late October–November at 22–25 cm row spacing on conserved post-monsoon moisture.',
      irrigation: 'One light irrigation at pod initiation improves seed filling without inducing wilt.',
      fertilizer: 'Apply 20 kg N and 40–60 kg P2O5 per hectare at sowing.',
      soilCare: 'Rotate with rice or maize to break soil-borne wilt and root-rot cycles.',
    },
  },
  pomegranate: {
    displayName: 'Pomegranate',
    scientificName: 'Punica granatum',
    guidance: {
      sowing: 'Plant air-layered saplings in 60 × 60 × 60 cm pits spaced 4.5 × 3 m apart.',
      irrigation: 'Use drip irrigation to maintain steady moisture during fruit growth and avoid fruit cracking.',
      fertilizer: 'Apply balanced Potassium and micronutrients (Boron, Zinc) during flowering and fruit set.',
      soilCare: 'Prune suckers regularly and maintain well-drained sandy loam or medium black soil.',
    },
  },
  mango: {
    displayName: 'Mango',
    scientificName: 'Mangifera indica',
    guidance: {
      sowing: 'Plant grafted saplings in deep pits at 8 × 8 m spacing before the rainy season.',
      irrigation: 'Irrigate young orchards weekly; mature trees need dry stress before flowering, then water during fruit set.',
      fertilizer: 'Apply organic manure and NPK splits post-harvest and before panicle emergence.',
      soilCare: 'Keep basins mulched and well-drained; avoid frost pockets and waterlogged clay.',
    },
  },
  grapes: {
    displayName: 'Grapes',
    scientificName: 'Vitis vinifera',
    guidance: {
      sowing: 'Establish grafted vines on trellis systems in deep, well-drained loamy soils.',
      irrigation: 'Deliver precision drip irrigation adjusted to berry growth and pre-harvest sugar accumulation.',
      fertilizer: 'High Potassium and Phosphorus splits support cluster development and brix quality.',
      soilCare: 'Perform timely foundation and fruit pruning with open canopy airflow to limit mildew.',
    },
  },
  watermelon: {
    displayName: 'Watermelon',
    scientificName: 'Citrullus lanatus',
    guidance: {
      sowing: 'Sow seeds on raised beds at 2 × 0.6 m spacing in warm sunny weather.',
      irrigation: 'Irrigate lightly every 5–7 days; taper water near ripening for higher sweetness.',
      fertilizer: 'Apply balanced basal NPK with Potassium boost during vine flowering.',
      soilCare: 'Use straw or reflective mulch on sandy loam to keep fruits clean and conserve moisture.',
    },
  },
  muskmelon: {
    displayName: 'Muskmelon',
    scientificName: 'Cucumis melo',
    guidance: {
      sowing: 'Direct-seed on raised sandy-loam beds in warm, sunny, low-rain conditions.',
      irrigation: 'Provide controlled drip irrigation; avoid overhead wetting and reduce water at netting stage.',
      fertilizer: 'Feed moderate Nitrogen early and switch toward Potassium at fruit set.',
      soilCare: 'Ensure loose, warm topsoil with organic compost and good bee pollination access.',
    },
  },
  apple: {
    displayName: 'Apple',
    scientificName: 'Malus domestica',
    guidance: {
      sowing: 'Establish grafted saplings on terraced hillsides during winter dormancy with pollinizer trees.',
      irrigation: 'Use drip or micro-sprinklers during spring fruit set and dry summer months.',
      fertilizer: 'Supply high Phosphorus, Potassium, Calcium, and Boron to prevent bitter pit.',
      soilCare: 'Prune annually for canopy light penetration and maintain organic basin mulch.',
    },
  },
  orange: {
    displayName: 'Orange',
    scientificName: 'Citrus sinensis',
    guidance: {
      sowing: 'Plant budded disease-free saplings at 6 × 6 m spacing in deep, aerated soil.',
      irrigation: 'Give a controlled dry rest before flowering, then steady drip irrigation through fruit fill.',
      fertilizer: 'Supplement NPK with foliar Zinc, Magnesium, and Iron sprays.',
      soilCare: 'Keep trunk collars dry and raised to prevent Phytophthora root rot.',
    },
  },
  papaya: {
    displayName: 'Papaya',
    scientificName: 'Carica papaya',
    guidance: {
      sowing: 'Transplant 6-week nursery seedlings on raised mounds at 1.8 × 1.8 m spacing.',
      irrigation: 'Irrigate regularly without ever allowing water to pool near the stem.',
      fertilizer: 'Apply bi-monthly NPK + Boron splits because papaya fruits continuously.',
      soilCare: 'Use windbreaks and strict field sanitation against papaya ringspot virus.',
    },
  },
  coconut: {
    displayName: 'Coconut',
    scientificName: 'Cocos nucifera',
    guidance: {
      sowing: 'Plant 9–12 month vigorous seedlings in 1 × 1 × 1 m pits spaced 7.5 × 7.5 m apart.',
      irrigation: 'Irrigate basins weekly during dry summers in humid coastal or tropical zones.',
      fertilizer: 'Apply organic manure, Potassium, and Boron/Magnesium annually in circular trenches.',
      soilCare: 'Bury coconut husks around basins to retain moisture in sandy or laterite soils.',
    },
  },
  jute: {
    displayName: 'Jute',
    scientificName: 'Corchorus olitorius',
    guidance: {
      sowing: 'Line-sow in fine tilth before monsoon rains in warm, humid riverine plains.',
      irrigation: 'Give one pre-monsoon irrigation if early summer showers are delayed.',
      fertilizer: 'Apply balanced NPK with a Nitrogen top-dressing at 30 days after sowing.',
      soilCare: 'Harvest at small-pod stage and ret in clean slow-flowing water for high-grade fiber.',
    },
  },
  coffee: {
    displayName: 'Coffee',
    scientificName: 'Coffea arabica / canephora',
    guidance: {
      sowing: 'Plant nursery seedlings under 40–50% filtered shade trees on well-drained slopes.',
      irrigation: 'Provide blossom and backing irrigation if spring showers are erratic.',
      fertilizer: 'Split NPK pre- and post-monsoon with composted coffee pulp.',
      soilCare: 'Maintain contour trenches and leaf mulch to protect humus-rich forest loam.',
    },
  },
};

export function getCropProfile(cropLabel: string): ResolvedCropProfile {
  const key = cropLabel.trim().toLowerCase();
  if (key === 'review soil ph') {
    return {
      displayName: 'Review Soil pH',
      ...CROP_GUIDANCE_MAP['Review Soil pH'],
    };
  }
  if (EXTRA_ML_PROFILES[key]) {
    return EXTRA_ML_PROFILES[key];
  }
  const formatted = cropLabel
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
  return {
    displayName: formatted,
    scientificName: 'Agronomic Crop Cultivar',
    guidance: CROP_GUIDANCE_MAP.Millet.guidance,
  };
}

export interface CropProfileDisplay {
  displayName: string;
  scientificName: string;
  guidance: FarmingGuidance;
}

const ML_CROP_DISPLAY_MAP: Record<string, CropProfileDisplay> = {
  rice: {
    displayName: 'Rice',
    scientificName: 'Oryza sativa',
    guidance: CROP_GUIDANCE_MAP.Rice.guidance,
  },
  banana: {
    displayName: 'Banana',
    scientificName: 'Musa acuminata',
    guidance: CROP_GUIDANCE_MAP.Banana.guidance,
  },
  cotton: {
    displayName: 'Cotton',
    scientificName: 'Gossypium hirsutum',
    guidance: CROP_GUIDANCE_MAP.Cotton.guidance,
  },
  chickpea: {
    displayName: 'Chickpea',
    scientificName: 'Cicer arietinum',
    guidance: CROP_GUIDANCE_MAP.Chickpea.guidance,
  },
  maize: {
    displayName: 'Maize',
    scientificName: 'Zea mays',
    guidance: {
      sowing: 'Plant on ridges at 60 × 20 cm spacing for optimal aeration and root drainage.',
      irrigation: 'Critical stages are knee-high, tasseling, and silking; drain excess monsoon water promptly.',
      fertilizer: 'Apply Nitrogen in 3 splits (basal, knee-high, pre-tasseling) plus zinc sulfate if deficient.',
      soilCare: 'Earth up rows at 30 days after sowing to prevent lodging in deep loams.',
    },
  },
  kidneybeans: {
    displayName: 'Kidney Beans (Rajma)',
    scientificName: 'Phaseolus vulgaris',
    guidance: {
      sowing: 'Sow seeds at 30 × 10 cm spacing when soil moisture is uniform for even emergence.',
      irrigation: 'Maintain steady moisture during flowering and pod elongation without waterlogging.',
      fertilizer: 'Apply starter Nitrogen (25 kg/ha) and full Phosphorus at sowing.',
      soilCare: 'Grow in friable, well-drained loam and avoid crust-forming alkaline soils.',
    },
  },
  pigeonpeas: {
    displayName: 'Pigeon Peas (Arhar)',
    scientificName: 'Cajanus cajan',
    guidance: {
      sowing: 'Sow at monsoon onset in wide 60–90 cm rows; pairs well with short cereal intercrops.',
      irrigation: 'Primarily rainfed; one supplemental irrigation at pod-filling protects yield in dry spells.',
      fertilizer: 'Treat seed with Rhizobium and band-place basal Phosphorus at planting.',
      soilCare: 'Ensure rapid surface drainage to prevent Phytophthora stem blight.',
    },
  },
  mothbeans: {
    displayName: 'Moth Beans',
    scientificName: 'Vigna aconitifolia',
    guidance: {
      sowing: 'Broadcast or drill at 30 cm row spacing in warm arid sandy loams after first rains.',
      irrigation: 'Extremely drought-hardy; requires minimal to zero irrigation except severe dry spells.',
      fertilizer: 'Low starter Nitrogen (10–15 kg/ha) and 30–40 kg/ha Phosphorus.',
      soilCare: 'Ideal ground-cover legume to prevent wind erosion in light desert soils.',
    },
  },
  mungbean: {
    displayName: 'Mung Bean (Green Gram)',
    scientificName: 'Vigna radiata',
    guidance: {
      sowing: 'Sow 3–4 cm deep in 30 cm rows during warm humid summer or Kharif windows.',
      irrigation: 'Avoid excess water; irrigate lightly at pre-flowering and pod development if dry.',
      fertilizer: 'Use Rhizobium seed treatment with moderate Phosphorus and Potassium at sowing.',
      soilCare: 'Harvest pods promptly at 80% maturity to avoid shattering in humid weather.',
    },
  },
  blackgram: {
    displayName: 'Black Gram (Urad)',
    scientificName: 'Vigna mungo',
    guidance: {
      sowing: 'Drill seeds at 30 × 10 cm spacing in well-prepared loamy beds.',
      irrigation: 'Provide 1–2 life-saving irrigations during flowering and pod filling if rain pauses.',
      fertilizer: 'Apply 20 kg/ha N and 40–50 kg/ha P2O5 basally with sulfur-bearing nutrients.',
      soilCare: 'Keep fields weed-free for the first 30 days and maintain good drainage.',
    },
  },
  lentil: {
    displayName: 'Lentil (Masoor)',
    scientificName: 'Lens culinaris',
    guidance: {
      sowing: 'Sow in cool post-monsoon conditions at 22–25 cm row spacing.',
      irrigation: 'Grown on conserved moisture; one light irrigation at pod initiation improves grain weight.',
      fertilizer: 'Apply 20 kg N and 40–60 kg P2O5 per hectare at sowing.',
      soilCare: 'Rotate with rice or maize to break wilt and root-rot disease cycles.',
    },
  },
  pomegranate: {
    displayName: 'Pomegranate',
    scientificName: 'Punica granatum',
    guidance: {
      sowing: 'Plant air-layered saplings at 4.5 × 3 m spacing in well-drained pits.',
      irrigation: 'Use drip irrigation with controlled stress before bahar flowering induction.',
      fertilizer: 'Apply balanced NPK plus boron and zinc micronutrients during fruit set.',
      soilCare: 'Prune canopy for airflow and mulch basins to prevent fruit cracking.',
    },
  },
  mango: {
    displayName: 'Mango',
    scientificName: 'Mangifera indica',
    guidance: {
      sowing: 'Establish grafted saplings at 8–10 m spacing in deep, well-drained loamy soils.',
      irrigation: 'Irrigate young trees weekly; withhold water 2 months before flowering in mature orchards.',
      fertilizer: 'Apply organic manure + NPK ring-band around the drip line post-harvest.',
      soilCare: 'Maintain weed-free basins and prune dead wood after harvest.',
    },
  },
  grapes: {
    displayName: 'Grapes',
    scientificName: 'Vitis vinifera',
    guidance: {
      sowing: 'Plant rooted cuttings on bower/trellis systems with strong sunlight exposure.',
      irrigation: 'Use precision drip irrigation adjusted to berry-set and veraison stages.',
      fertilizer: 'High Potassium and Phosphorus splits are essential for sugar accumulation and cluster quality.',
      soilCare: 'Ensure well-drained sandy loam and follow timed pruning & fungicide hygiene.',
    },
  },
  watermelon: {
    displayName: 'Watermelon',
    scientificName: 'Citrullus lanatus',
    guidance: {
      sowing: 'Sow in raised sandy beds at 2 × 0.6 m spacing during warm sunny months.',
      irrigation: 'Irrigate every 5–7 days; taper water near ripening to maximize sweetness.',
      fertilizer: 'Use potassium-rich basal nutrition and avoid late excess Nitrogen.',
      soilCare: 'Use straw or plastic mulch to keep vines dry and protect fruits from soil rot.',
    },
  },
  muskmelon: {
    displayName: 'Muskmelon',
    scientificName: 'Cucumis melo',
    guidance: {
      sowing: 'Direct-sow on warm, sunny raised channels in sandy riverbed loam.',
      irrigation: 'Provide steady drip or furrow moisture until netting develops, then reduce irrigation.',
      fertilizer: 'Balanced NPK with calcium and boron foliar support during flowering.',
      soilCare: 'Ensure full sun and airy vine spacing to prevent powdery mildew.',
    },
  },
  apple: {
    displayName: 'Apple',
    scientificName: 'Malus domestica',
    guidance: {
      sowing: 'Plant grafted cultivars with compatible pollinizers on well-drained hill terraces.',
      irrigation: 'Irrigate consistently during fruit set and summer sizing via micro-drip.',
      fertilizer: 'Supply high Phosphorus and Potassium along with calcium sprays to prevent bitter pit.',
      soilCare: 'Perform winter dormancy pruning for light penetration and canopy health.',
    },
  },
  orange: {
    displayName: 'Orange (Citrus)',
    scientificName: 'Citrus sinensis',
    guidance: {
      sowing: 'Plant certified budded saplings at 6 × 6 m spacing in deep aerated loam.',
      irrigation: 'Maintain even moisture during fruit growth; avoid standing water near the trunk.',
      fertilizer: 'Pair moderate NPK with zinc, iron, and magnesium foliar micronutrients.',
      soilCare: 'Keep trunk collars dry and weed-free to prevent root gummosis.',
    },
  },
  papaya: {
    displayName: 'Papaya',
    scientificName: 'Carica papaya',
    guidance: {
      sowing: 'Transplant 45-day seedlings at 1.8 × 1.8 m spacing in raised well-drained beds.',
      irrigation: 'Provide frequent light irrigation without water stagnation around the stem.',
      fertilizer: 'Apply split NPK every 2 months along with boron to support continuous fruiting.',
      soilCare: 'Never allow waterlogging for more than 12 hours to avoid collar rot.',
    },
  },
  coconut: {
    displayName: 'Coconut',
    scientificName: 'Cocos nucifera',
    guidance: {
      sowing: 'Plant 1-year-old vigorous seedlings in 1 × 1 × 1 m pits spaced 7.5 m apart.',
      irrigation: 'Irrigate during dry coastal/summer months; basin mulching retains moisture.',
      fertilizer: 'Apply organic compost + potassium-rich NPK twice a year with magnesium.',
      soilCare: 'Bury coconut husks in basins to improve sandy soil moisture retention.',
    },
  },
  jute: {
    displayName: 'Jute',
    scientificName: 'Corchorus olitorius',
    guidance: {
      sowing: 'Line-sow in warm humid alluvial plains with fine seedbed tilth.',
      irrigation: 'Give pre-monsoon irrigation if spring rain is delayed.',
      fertilizer: 'Apply balanced NPK with a nitrogen top-dressing 30 days after sowing.',
      soilCare: 'Harvest at small-pod stage and ret in clean slow-flowing water for high fiber grade.',
    },
  },
  coffee: {
    displayName: 'Coffee',
    scientificName: 'Coffea arabica',
    guidance: {
      sowing: 'Establish seedlings under 40–50% filtered shade canopy on sloping forest loam.',
      irrigation: 'Provide blossom showers and backing irrigation if pre-monsoon rains are delayed.',
      fertilizer: 'Split NPK pre- and post-monsoon alongside composted coffee pulp.',
      soilCare: 'Maintain contour trenches and leaf mulch to protect topsoil on slopes.',
    },
  },
};

export function getCropDisplayProfile(label: string): CropProfileDisplay {
  const key = label.trim().toLowerCase();
  if (ML_CROP_DISPLAY_MAP[key]) {
    return ML_CROP_DISPLAY_MAP[key];
  }
  const direct = CROP_GUIDANCE_MAP[label];
  if (direct) {
    return {
      displayName: label,
      scientificName: direct.scientificName,
      guidance: direct.guidance,
    };
  }
  const titled = label.charAt(0).toUpperCase() + label.slice(1);
  return {
    displayName: titled,
    scientificName: 'Agronomic Cultivar',
    guidance: CROP_GUIDANCE_MAP.Millet.guidance,
  };
}

/**
 * Validates raw form strings against min/max bounds.
 */
export function validateSoilForm(values: SoilFormValues): {
  isValid: boolean;
  errors: SoilFormErrors;
  parsed?: SoilInput;
} {
  const errors: SoilFormErrors = {};
  const parsed: Partial<SoilInput> = {};

  for (const cfg of SOIL_FIELD_CONFIGS) {
    const raw = values[cfg.key].trim();
    if (raw === '') {
      errors[cfg.key] = `${cfg.label} is required (${cfg.min}–${cfg.max} ${cfg.unit}).`;
      continue;
    }

    const num = Number(raw);
    if (!Number.isFinite(num)) {
      errors[cfg.key] = `Enter a valid number for ${cfg.label}.`;
      continue;
    }

    if (num < cfg.min || num > cfg.max) {
      errors[cfg.key] = `${cfg.label} must be between ${cfg.min} and ${cfg.max} ${cfg.unit}.`;
      continue;
    }

    parsed[cfg.key] = num;
  }

  const isValid = Object.keys(errors).length === 0;
  return {
    isValid,
    errors,
    parsed: isValid ? (parsed as SoilInput) : undefined,
  };
}

/**
 * Validates a numeric SoilInput object (used by backend API validation).
 */
export function validateSoilInputNumbers(input: Partial<SoilInput>): {
  isValid: boolean;
  errors: SoilFormErrors;
} {
  const stringValues = {} as SoilFormValues;
  for (const cfg of SOIL_FIELD_CONFIGS) {
    const val = input[cfg.key];
    stringValues[cfg.key] =
      val === undefined || val === null || Number.isNaN(val) ? '' : String(val);
  }
  const result = validateSoilForm(stringValues);
  return { isValid: result.isValid, errors: result.errors };
}

/**
 * Rule-based Smart Crop Recommendation Engine.
 * Kept intentionally transparent with clear if/else logic so it is easy to inspect and modify.
 */
export function recommendCrop(
  input: SoilInput,
  source: 'ml-backend' | 'local' = 'local'
): RecommendationResult {
  const { nitrogen, phosphorus, potassium, temperature, humidity, ph, rainfall } = input;
  const t = CROP_RULE_THRESHOLDS;

  // Rule 1: Extreme soil pH safeguard
  if (ph < t.phMin || ph > t.phMax) {
    const pHDirection =
      ph < t.phMin
        ? `strongly acidic (pH ${ph} < ${t.phMin})`
        : `strongly alkaline (pH ${ph} > ${t.phMax})`;
    const profile = CROP_GUIDANCE_MAP['Review Soil pH'];

    return {
      crop: 'Review Soil pH',
      scientificName: profile.scientificName,
      confidence: 96,
      status: 'Soil Warning',
      matchedRule: `pH < ${t.phMin} or pH > ${t.phMax}`,
      reason: `Soil pH (${ph}) is ${pHDirection}, which restricts root nutrient uptake. Correct pH into the 5.5–7.5 range before planting.`,
      guidance: profile.guidance,
      disclaimer: RECOMMENDATION_DISCLAIMER,
      input,
      createdAt: new Date().toISOString(),
      source,
    };
  }

  // Rule 2: Rice (high rainfall > 150 and high humidity > 70)
  if (rainfall > t.rice.minRainfall && humidity > t.rice.minHumidity) {
    const profile = CROP_GUIDANCE_MAP.Rice;
    return {
      crop: 'Rice',
      scientificName: profile.scientificName,
      confidence: 95,
      status: 'Optimal Match',
      matchedRule: `Rainfall > ${t.rice.minRainfall} mm & Humidity > ${t.rice.minHumidity}%`,
      reason: `Matched high rainfall (${rainfall} mm > 150 mm) and high humidity (${humidity}% > 70%) with safe soil pH (${ph}).`,
      guidance: profile.guidance,
      disclaimer: RECOMMENDATION_DISCLAIMER,
      input,
      createdAt: new Date().toISOString(),
      source,
    };
  }

  // Rule 3: Banana (high potassium > 150 and high humidity > 75)
  if (potassium > t.banana.minPotassium && humidity > t.banana.minHumidity) {
    const profile = CROP_GUIDANCE_MAP.Banana;
    return {
      crop: 'Banana',
      scientificName: profile.scientificName,
      confidence: 94,
      status: 'Optimal Match',
      matchedRule: `Potassium > ${t.banana.minPotassium} kg/ha & Humidity > ${t.banana.minHumidity}%`,
      reason: `Matched potassium-rich soil (K = ${potassium} kg/ha > 150) paired with humid tropical air (${humidity}% > 75%).`,
      guidance: profile.guidance,
      disclaimer: RECOMMENDATION_DISCLAIMER,
      input,
      createdAt: new Date().toISOString(),
      source,
    };
  }

  // Rule 4: Cotton (rainfall 60-120, temperature 21-30, nitrogen > 100)
  if (
    rainfall >= t.cotton.minRainfall &&
    rainfall <= t.cotton.maxRainfall &&
    temperature >= t.cotton.minTemp &&
    temperature <= t.cotton.maxTemp &&
    nitrogen > t.cotton.minNitrogen
  ) {
    const profile = CROP_GUIDANCE_MAP.Cotton;
    return {
      crop: 'Cotton',
      scientificName: profile.scientificName,
      confidence: 93,
      status: 'Optimal Match',
      matchedRule: 'Rainfall 60–120 mm, Temp 21–30°C & Nitrogen > 100 kg/ha',
      reason: `Matched moderate rainfall (${rainfall} mm), warm temperature (${temperature}°C), and high nitrogen (N = ${nitrogen} kg/ha > 100).`,
      guidance: profile.guidance,
      disclaimer: RECOMMENDATION_DISCLAIMER,
      input,
      createdAt: new Date().toISOString(),
      source,
    };
  }

  // Rule 5: Chickpea (humidity < 40, pH 6-8.5, moderate-high P and K >= 50)
  if (
    humidity < t.chickpea.maxHumidity &&
    ph >= t.chickpea.minPh &&
    ph <= t.chickpea.maxPh &&
    phosphorus >= t.chickpea.minPhosphorus &&
    potassium >= t.chickpea.minPotassium
  ) {
    const profile = CROP_GUIDANCE_MAP.Chickpea;
    return {
      crop: 'Chickpea',
      scientificName: profile.scientificName,
      confidence: 92,
      status: 'Optimal Match',
      matchedRule: 'Humidity < 40%, pH 6.0–8.5 & P/K ≥ 50 kg/ha',
      reason: `Matched dry air (humidity ${humidity}% < 40%), favorable pH (${ph}), and moderate-to-high phosphorus (P = ${phosphorus}) & potassium (K = ${potassium}).`,
      guidance: profile.guidance,
      disclaimer: RECOMMENDATION_DISCLAIMER,
      input,
      createdAt: new Date().toISOString(),
      source,
    };
  }

  // Rule 6: Millet fallback (hardy dryland / moderate-input crop)
  const profile = CROP_GUIDANCE_MAP.Millet;
  const drySignal =
    rainfall < 80 ? `low rainfall (${rainfall} mm < 80 mm)` : `rainfall ${rainfall} mm`;
  const nitrogenSignal =
    nitrogen <= 70
      ? `low-to-moderate nitrogen (N = ${nitrogen} kg/ha)`
      : `nitrogen N = ${nitrogen} kg/ha`;

  return {
    crop: 'Millet',
    scientificName: profile.scientificName,
    confidence: rainfall < 80 && nitrogen <= 70 ? 89 : 82,
    status: 'Moderate Match',
    matchedRule: 'Fallback Dryland & Resilient Crop Profile',
    reason: `No specialist high-input crop rule matched; ${drySignal} and ${nitrogenSignal} suit hardy, water-efficient Millet cultivation.`,
    guidance: profile.guidance,
    disclaimer: RECOMMENDATION_DISCLAIMER,
    input,
    createdAt: new Date().toISOString(),
    source,
  };
}

/**
 * 16-Crop Knowledge Base & Comparison Catalog (for the Crop Catalog & Compare view).
 */
export const CROP_CATALOG: CropCatalogItem[] = [
  {
    id: 'rice',
    name: 'Rice (Paddy)',
    scientificName: 'Oryza sativa',
    category: 'Cereal',
    season: 'Kharif',
    duration: '115 – 145 days',
    description: 'High-yield staple grain thriving in standing water, warm humid climate, and clayey alluvial soil.',
    optimalNpk: '90 : 45 : 40',
    optimalTemp: 26,
    tempTolerance: '21°C – 37°C',
    phRange: '5.5 – 7.2',
    optimalPh: 6.5,
    optimalRainfall: 220,
    rainfallRange: '150 – 300 mm',
    soilTexture: 'Heavy clayey to silty clay loam with high water-holding capacity',
    expectedYield: '4.5 – 6.5 tonnes/ha under scientific water management',
    guidance: CROP_GUIDANCE_MAP.Rice.guidance,
  },
  {
    id: 'wheat',
    name: 'Wheat',
    scientificName: 'Triticum aestivum',
    category: 'Cereal',
    season: 'Rabi',
    duration: '120 – 150 days',
    description: 'Cool-season staple cereal requiring crisp winter temperatures during tillering and dry ripening weather.',
    optimalNpk: '100 : 55 : 45',
    optimalTemp: 19,
    tempTolerance: '14°C – 25°C',
    phRange: '6.0 – 7.5',
    optimalPh: 6.8,
    optimalRainfall: 75,
    rainfallRange: '50 – 110 mm',
    soilTexture: 'Well-drained fertile loam or clay loam with good organic matter',
    expectedYield: '4.8 – 6.2 tonnes/ha with timely sowing',
    guidance: {
      sowing: 'Sow certified seed in November at 20 cm row spacing and 4–5 cm depth.',
      irrigation: 'Provide 4–6 irrigations focusing on Crown Root Initiation (21 DAS) and flowering.',
      fertilizer: 'Apply half Nitrogen + full P and K as basal; top-dress remaining N after first irrigation.',
      soilCare: 'Avoid water stagnation in heavy soils and maintain weed-free rows up to 40 days.',
    },
  },
  {
    id: 'maize',
    name: 'Maize (Corn)',
    scientificName: 'Zea mays',
    category: 'Cereal',
    season: 'Kharif',
    duration: '95 – 115 days',
    description: 'Versatile warm-season cereal sensitive to waterlogging, suited to deep fertile loams.',
    optimalNpk: '110 : 50 : 45',
    optimalTemp: 25,
    tempTolerance: '18°C – 33°C',
    phRange: '5.8 – 7.2',
    optimalPh: 6.5,
    optimalRainfall: 110,
    rainfallRange: '65 – 150 mm',
    soilTexture: 'Deep, well-drained sandy loam to silt loam',
    expectedYield: '5.0 – 7.5 tonnes/ha (hybrid cultivars)',
    guidance: {
      sowing: 'Plant on ridges at 60 × 20 cm spacing for optimal aeration and drainage.',
      irrigation: 'Critical stages are knee-high, tasseling, and silking; drain excess monsoon water promptly.',
      fertilizer: 'Apply Nitrogen in 3 splits (basal, knee-high, pre-tasseling) along with zinc sulfate if deficient.',
      soilCare: 'Earth up rows at 30 days after sowing to prevent lodging.',
    },
  },
  {
    id: 'millet',
    name: 'Pearl Millet (Bajra)',
    scientificName: 'Pennisetum glaucum',
    category: 'Cereal',
    season: 'Kharif',
    duration: '75 – 95 days',
    description: 'Drought-tolerant dryland cereal delivering reliable grain and fodder in low-rainfall sandy soils.',
    optimalNpk: '40 : 30 : 30',
    optimalTemp: 30,
    tempTolerance: '22°C – 40°C',
    phRange: '5.8 – 7.8',
    optimalPh: 6.7,
    optimalRainfall: 50,
    rainfallRange: '30 – 85 mm',
    soilTexture: 'Light sandy loam to well-drained dryland soils',
    expectedYield: '2.2 – 3.5 tonnes/ha under rainfed systems',
    guidance: CROP_GUIDANCE_MAP.Millet.guidance,
  },
  {
    id: 'chickpea',
    name: 'Chickpea (Gram)',
    scientificName: 'Cicer arietinum',
    category: 'Pulses',
    season: 'Rabi',
    duration: '95 – 110 days',
    description: 'Premier cool-season legume with natural nitrogen fixation capability, drought tolerance, and high protein content.',
    optimalNpk: '30 : 60 : 80',
    optimalTemp: 19,
    tempTolerance: '12°C – 26°C',
    phRange: '6.0 – 8.0',
    optimalPh: 7.2,
    optimalRainfall: 80,
    rainfallRange: '40 – 100 mm',
    soilTexture: 'Well-drained light to medium loam free of excess salinity',
    expectedYield: '1.8 – 2.6 tonnes/ha',
    guidance: CROP_GUIDANCE_MAP.Chickpea.guidance,
  },
  {
    id: 'kidneybeans',
    name: 'Kidney Beans (Rajma)',
    scientificName: 'Phaseolus vulgaris',
    category: 'Pulses',
    season: 'Rabi',
    duration: '100 – 125 days',
    description: 'High-value protein pulse requiring responsive starter nitrogen and moderate cool temperatures.',
    optimalNpk: '25 : 68 : 25',
    optimalTemp: 21,
    tempTolerance: '15°C – 27°C',
    phRange: '5.5 – 6.8',
    optimalPh: 6.2,
    optimalRainfall: 90,
    rainfallRange: '60 – 130 mm',
    soilTexture: 'Friable loam rich in organic humus',
    expectedYield: '1.6 – 2.4 tonnes/ha',
    guidance: {
      sowing: 'Sow seeds at 30 × 10 cm spacing when soil moisture is adequate for uniform emergence.',
      irrigation: 'Maintain even moisture during flowering and pod elongation without saturating roots.',
      fertilizer: 'Supply starter Nitrogen (25 kg/ha) and adequate Phosphorus because Rajma nodulates weakly in plain soils.',
      soilCare: 'Avoid alkaline or crust-forming clay soils.',
    },
  },
  {
    id: 'pigeonpeas',
    name: 'Pigeon Peas (Arhar)',
    scientificName: 'Cajanus cajan',
    category: 'Pulses',
    season: 'Kharif',
    duration: '150 – 180 days',
    description: 'Deep-rooted perennial/annual pulse with strong drought resistance, excellent for soil amelioration.',
    optimalNpk: '22 : 70 : 22',
    optimalTemp: 28,
    tempTolerance: '20°C – 36°C',
    phRange: '6.0 – 7.8',
    optimalPh: 6.8,
    optimalRainfall: 130,
    rainfallRange: '70 – 180 mm',
    soilTexture: 'Deep well-drained sandy loam to medium black soil',
    expectedYield: '1.8 – 2.5 tonnes/ha',
    guidance: {
      sowing: 'Sow at onset of monsoon in wide 60–90 cm rows; suitable for intercropping with short cereals.',
      irrigation: 'Mainly rainfed; give life-saving irrigation at pod-filling during prolonged dry spells.',
      fertilizer: 'Band-place Phosphorus and Rhizobium-treated seed at sowing.',
      soilCare: 'Prevent water stagnation for more than 24 hours to avoid Phytophthora blight.',
    },
  },
  {
    id: 'lentil',
    name: 'Lentil (Masoor)',
    scientificName: 'Lens culinaris',
    category: 'Pulses',
    season: 'Rabi',
    duration: '100 – 120 days',
    description: 'Hardy cool-season pulse capable of tolerating mild frost and nutrient-poor soils while fixing atmospheric nitrogen.',
    optimalNpk: '20 : 68 : 20',
    optimalTemp: 19,
    tempTolerance: '10°C – 26°C',
    phRange: '5.8 – 7.5',
    optimalPh: 6.7,
    optimalRainfall: 55,
    rainfallRange: '35 – 90 mm',
    soilTexture: 'Light to medium loam with good drainage',
    expectedYield: '1.3 – 1.9 tonnes/ha',
    guidance: {
      sowing: 'Sow in late October to November at 22–25 cm row spacing.',
      irrigation: 'Usually grown on conserved moisture; one irrigation at pod initiation improves seed size.',
      fertilizer: 'Apply 20 kg N and 40–60 kg P2O5 per hectare at sowing.',
      soilCare: 'Rotate with rice or maize to break soil-borne wilt cycles.',
    },
  },
  {
    id: 'cotton',
    name: 'Cotton',
    scientificName: 'Gossypium hirsutum',
    category: 'Cash / Fiber',
    season: 'Kharif',
    duration: '150 – 180 days',
    description: 'Premier warm-season fiber crop flourishing in deep black or alluvial soils with moderate rainfall and high nitrogen.',
    optimalNpk: '118 : 46 : 20',
    optimalTemp: 24,
    tempTolerance: '21°C – 35°C',
    phRange: '6.0 – 8.0',
    optimalPh: 6.9,
    optimalRainfall: 80,
    rainfallRange: '60 – 120 mm',
    soilTexture: 'Deep black vertisol or fertile alluvial loam',
    expectedYield: '2.5 – 3.8 tonnes/ha seed cotton',
    guidance: CROP_GUIDANCE_MAP.Cotton.guidance,
  },
  {
    id: 'sugarcane',
    name: 'Sugarcane',
    scientificName: 'Saccharum officinarum',
    category: 'Cash / Fiber',
    season: 'Perennial',
    duration: '300 – 365 days',
    description: 'Long-duration tropical cash crop requiring abundant moisture, warm sun, and sustained nutrition.',
    optimalNpk: '140 : 60 : 80',
    optimalTemp: 29,
    tempTolerance: '20°C – 38°C',
    phRange: '6.0 – 7.8',
    optimalPh: 6.8,
    optimalRainfall: 200,
    rainfallRange: '120 – 260 mm',
    soilTexture: 'Deep, fertile, well-drained clay loam',
    expectedYield: '85 – 115 tonnes/ha cane',
    guidance: {
      sowing: 'Plant healthy 2–3 budded setts in deep furrows 90 cm apart after fungicidal treatment.',
      irrigation: 'Maintain regular irrigation during formative and grand-growth stages; reduce water 3 weeks pre-harvest.',
      fertilizer: 'Apply high Nitrogen in 3–4 splits during first 120 days along with organic compost.',
      soilCare: 'Trash mulch between rows and earth up at 120 days to prevent stalk lodging.',
    },
  },
  {
    id: 'jute',
    name: 'Jute (Golden Fiber)',
    scientificName: 'Corchorus olitorius',
    category: 'Cash / Fiber',
    season: 'Kharif',
    duration: '120 – 135 days',
    description: 'Eco-friendly bast fiber crop flourishing in warm humid river deltas, floodplain silts, and continuous rainfall.',
    optimalNpk: '80 : 45 : 40',
    optimalTemp: 26,
    tempTolerance: '24°C – 37°C',
    phRange: '6.0 – 7.4',
    optimalPh: 6.7,
    optimalRainfall: 190,
    rainfallRange: '150 – 250 mm',
    soilTexture: 'New alluvial sandy loam or silty riverine plains',
    expectedYield: '2.5 – 3.5 tonnes/ha dry fiber',
    guidance: {
      sowing: 'Line sow in March–May with fine tilth for uniform stand density.',
      irrigation: 'Provide pre-monsoon irrigation if spring rain is delayed.',
      fertilizer: 'Balanced NPK with split nitrogen top-dressing at 30 days.',
      soilCare: 'Harvest at small-pod stage for finest fiber quality and ret in slow-moving clean water.',
    },
  },
  {
    id: 'banana',
    name: 'Banana',
    scientificName: 'Musa acuminata',
    category: 'Fruit',
    season: 'Year-round',
    duration: '11 – 13 months',
    description: 'Heavy-feeding tropical fruit crop requiring high potassium, warm humidity, and consistent moisture.',
    optimalNpk: '100 : 75 : 165',
    optimalTemp: 28,
    tempTolerance: '18°C – 36°C',
    phRange: '6.0 – 7.5',
    optimalPh: 6.4,
    optimalRainfall: 110,
    rainfallRange: '90 – 180 mm',
    soilTexture: 'Deep, rich loamy soil with excellent drainage',
    expectedYield: '55 – 75 tonnes/ha',
    guidance: CROP_GUIDANCE_MAP.Banana.guidance,
  },
  {
    id: 'watermelon',
    name: 'Watermelon',
    scientificName: 'Citrullus lanatus',
    category: 'Fruit',
    season: 'Zaid',
    duration: '80 – 100 days',
    description: 'Fast-growing warm-season cucurbit vine requiring sunny days, sandy soils, low humidity, and moderate water.',
    optimalNpk: '100 : 18 : 50',
    optimalTemp: 29,
    tempTolerance: '22°C – 38°C',
    phRange: '5.8 – 7.2',
    optimalPh: 6.5,
    optimalRainfall: 50,
    rainfallRange: '30 – 75 mm',
    soilTexture: 'Well-drained sandy or riverbed loam',
    expectedYield: '25 – 40 tonnes/ha',
    guidance: {
      sowing: 'Sow seeds in raised beds or pits 2 × 0.6 m apart during late winter/early summer.',
      irrigation: 'Irrigate lightly at 5–7 day intervals; withhold water near fruit maturity for higher sweetness.',
      fertilizer: 'Use potassium-balanced basal nutrition and avoid excessive late nitrogen.',
      soilCare: 'Use reflective or straw mulch to keep fruits clean and reduce soil-borne rot.',
    },
  },
  {
    id: 'apple',
    name: 'Apple',
    scientificName: 'Malus domestica',
    category: 'Fruit',
    season: 'Perennial',
    duration: '135 – 180 days (blossom to harvest)',
    description: 'Temperate orchard fruit requiring winter chilling hours (<7°C), deep loamy hillside soils, and cool summers.',
    optimalNpk: '25 : 140 : 200',
    optimalTemp: 18,
    tempTolerance: '10°C – 24°C',
    phRange: '5.5 – 6.8',
    optimalPh: 6.2,
    optimalRainfall: 110,
    rainfallRange: '80 – 150 mm',
    soilTexture: 'Deep well-drained loamy hill soil',
    expectedYield: '15 – 25 tonnes/ha (mature orchard)',
    guidance: {
      sowing: 'Establish grafted saplings on contour terraces during winter dormancy with pollinizer cultivars.',
      irrigation: 'Irrigate during fruit set and dry summer spells using micro-sprinklers or drip.',
      fertilizer: 'Apply high Phosphorus & Potassium along with calcium/boron sprays to prevent bitter pit.',
      soilCare: 'Prune annually during dormancy for open canopy airflow and light penetration.',
    },
  },
  {
    id: 'orange',
    name: 'Orange (Citrus)',
    scientificName: 'Citrus sinensis',
    category: 'Fruit',
    season: 'Perennial',
    duration: '240 – 270 days (fruit maturity)',
    description: 'Subtropical citrus fruit prized for high vitamin C content, requiring a dry spell before flowering and aerated soil.',
    optimalNpk: '25 : 18 : 15',
    optimalTemp: 26,
    tempTolerance: '15°C – 34°C',
    phRange: '6.0 – 7.8',
    optimalPh: 6.7,
    optimalRainfall: 110,
    rainfallRange: '75 – 150 mm',
    soilTexture: 'Deep, well-aerated loamy soil free of hardpan',
    expectedYield: '18 – 28 tonnes/ha',
    guidance: {
      sowing: 'Plant budded disease-free saplings at 6 × 6 m spacing in well-drained pits.',
      irrigation: 'Provide controlled stress before flowering, then irrigate consistently during fruit set.',
      fertilizer: 'Supplement NPK with foliar zinc, magnesium, and iron micronutrients.',
      soilCare: 'Keep trunk bases dry and clear of weeds to prevent Phytophthora gummosis.',
    },
  },
  {
    id: 'coffee',
    name: 'Coffee (Arabica & Robusta)',
    scientificName: 'Coffea arabica / canephora',
    category: 'Plantation',
    season: 'Perennial',
    duration: 'Perennial (3–4 years to first crop)',
    description: 'Shade-grown tropical plantation tree thriving on undulating terrain, misty humidity, and rich forest loam.',
    optimalNpk: '100 : 30 : 35',
    optimalTemp: 25,
    tempTolerance: '16°C – 28°C',
    phRange: '6.0 – 7.2',
    optimalPh: 6.4,
    optimalRainfall: 160,
    rainfallRange: '130 – 240 mm',
    soilTexture: 'Rich, humus-laden, slightly acidic forest loam',
    expectedYield: '1.0 – 1.8 tonnes/ha clean beans',
    guidance: {
      sowing: 'Establish seedlings under filtered 40–50% shade canopy on gentle slopes.',
      irrigation: 'Provide blossom showers and backing irrigation if pre-monsoon rains fail.',
      fertilizer: 'Split NPK applications pre-monsoon and post-monsoon with organic cherry compost.',
      soilCare: 'Maintain contour trenches and leaf mulch to prevent topsoil erosion on slopes.',
    },
  },
];
