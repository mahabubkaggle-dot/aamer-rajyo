export type MangoSeason = 'early' | 'mid' | 'late' | 'baromashi';
export type FiberLevel = 'none' | 'low' | 'medium';
export type TreeHabit = 'dwarf' | 'medium' | 'tall';

export interface FlavorProfile {
  sweetness: number; // 1-10
  aroma: number; // 1-10
  juiciness: number; // 1-10
  shelfLife: number; // 1-10
  pulpRatio: number; // 1-10
}

export interface MangoVariety {
  id: string;
  nameBn: string;
  nameEn: string;
  categoryBn: string;
  isGi: boolean;
  giYear?: number;
  originRegions: string[]; // region IDs
  originLabelBn: string;
  season: MangoSeason;
  seasonLabelBn: string;
  harvestWindowBn: string;
  harvestStartMonth: number; // 1-12 (0 for baromashi)
  harvestStartDay: number;
  harvestEndMonth: number;
  harvestEndDay: number;
  avgWeightMin: number;
  avgWeightMax: number;
  brixMin: number;
  brixMax: number;
  ediblePercent: number;
  fiberLevel: FiberLevel;
  fiberLabelBn: string;
  treeHabit: TreeHabit;
  treeHabitLabelBn: string;
  rooftopSuitable: boolean;
  rooftopRatingBn: string;
  skinColor: string;
  fleshColor: string;
  accentGradient: string;
  imageUrl: string;
  flavor: FlavorProfile;
  taglineBn: string;
  descriptionBn: string;
  bestUseBn: string;
}

export interface MangoRegion {
  id: string;
  nameBn: string;
  divisionBn: string;
  badgeBn: string;
  lat: number;
  lng: number;
  calloutLat: number;
  calloutLng: number;
  zoom: number;
  labelPos: 'top' | 'bottom' | 'left' | 'right';
  districtNames: string[];
  highlightColor: string;
  productionShareBn: string;
  famousMarketBn: string;
  soilClimateBn: string;
  specialtyBn: string;
  giVarietiesBn: string[];
  varietyIds: string[];
}

export interface NutrientMetric {
  id: string;
  nameBn: string;
  unitBn: string;
  per100g: number;
  dailyValuePercent: number;
  color: string;
  roleBn: string;
  category: 'macro' | 'vitamin' | 'mineral';
}

export interface MangoNutritionState {
  stage: 'ripe' | 'raw';
  titleBn: string;
  subtitleBn: string;
  caloriesPer100g: number;
  waterPercent: number;
  carbsPer100g: number;
  sugarPer100g: number;
  starchNoteBn: string;
  fiberPer100g: number;
  proteinPer100g: number;
  fatPer100g: number;
  glycemicIndex: number;
  giCategoryBn: string;
  glycemicLoadPer100g: number;
  glCategoryBn: string;
  diabeticAdviceBn: string;
  keyShiftBn: string;
  accentColor: string;
  nutrients: NutrientMetric[];
  bioactives: {
    nameBn: string;
    nameEn: string;
    levelBn: string;
    benefitBn: string;
  }[];
  healthHighlightsBn: string[];
}

export interface HealthPersonaAdvice {
  id: string;
  titleBn: string;
  subtitleBn: string;
  icon: 'user' | 'heart' | 'scale' | 'sprout' | 'droplet';
  recommendedStage: 'ripe' | 'raw';
  recommendedGrams: number;
  portionLabelBn: string;
  stageBadgeBn: string;
  pairingTipBn: string;
  reasonBn: string;
  cautionBn: string;
}

export interface MangoFormComparison {
  id: string;
  titleBn: string;
  badgeBn: string;
  verdictLevel: 'best' | 'caution' | 'limit';
  caloriesPer100g: number;
  sugarPer100g: number;
  fiberPer100g: number;
  giRangeBn: string;
  glLabelBn: string;
  summaryBn: string;
}

export interface SafetySignRow {
  aspectBn: string;
  naturalBn: string;
  carbideBn: string;
}

export interface FertilizerAgeDose {
  id: string;
  ageLabelBn: string;
  cowdungKg: number;
  ureaG: number;
  tspG: number;
  mopG: number;
  gypsumG: number;
  zincG: number;
  boronG: number;
}

export type AffectedPart = 'all' | 'flower' | 'leaf' | 'fruit' | 'trunk';

export interface MangoPestDisease {
  id: string;
  nameBn: string;
  scientificName: string;
  typeBn: 'পোকা' | 'ছত্রাক' | 'শারীরবৃত্তীয়';
  severity: 'high' | 'medium';
  severityLabelBn: string;
  affectedParts: Exclude<AffectedPart, 'all'>[];
  activeSeasonBn: string;
  symptomSummaryBn: string;
  symptomsBn: string[];
  organicControlBn: string[];
  chemicalControlBn: string;
  safetyNoteBn: string;
}

export interface CareCalendarPeriod {
  id: string;
  monthsBn: string;
  bengaliSeasonBn: string;
  monthIndices: number[]; // 0 = Jan ... 11 = Dec
  focusTitleBn: string;
  irrigationBn: string;
  tasksBn: string[];
  proTipBn: string;
}

export interface MangoRecipe {
  id: string;
  titleBn: string;
  subtitleBn: string;
  mangoStage: 'raw' | 'ripe';
  stageLabelBn: string;
  categoryBn: string;
  prepTimeBn: string;
  servingsBn: string;
  caloriesPerServingBn: string;
  bestVarietyId: string;
  bestVarietyLabelBn: string;
  ingredientsBn: string[];
  stepsBn: string[];
  healthTipBn: string;
}

export interface MangoStorageMethod {
  id: string;
  titleBn: string;
  subtitleBn: string;
  stageTagBn: string;
  stageTone: 'raw' | 'ripe' | 'freeze' | 'long';
  shelfLifeBn: string;
  temperatureBn: string;
  containerBn: string;
  bestForBn: string;
  bestVarietyId: string;
  bestVarietyLabelBn: string;
  stepsBn: string[];
  proTipBn: string;
  avoidBn: string;
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBn(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}
