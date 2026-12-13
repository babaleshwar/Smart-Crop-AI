import type {
  FarmingGuidance,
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

export const CROP_GUIDANCE_MAP: Record<
  string,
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
