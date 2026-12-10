const VEHICLE_CATEGORY_RATES = {
  Hatchback: 1.0,
  Sedan: 1.15,
  'Compact SUV': 1.25,
  SUV: 1.4,
  MPV: 1.35,
  'Premium SUV': 1.8,
  'Electric Vehicle': 1.1
};

const COST_SHARING_RATE_PER_KM = 8;

/**
 * Calculates fair per-seat fare using the vehicle category rate (matching existing UI)
 * and provides the report's cost-sharing upper limit for validation.
 */
exports.calculateCategoryFare = (distanceKm, category = 'Hatchback') => {
  const dist = Number(distanceKm);
  const safeDist = Number.isFinite(dist) && dist > 0 ? dist : 100;
  const rate = VEHICLE_CATEGORY_RATES[category] || 1.0;
  const calculated = Math.round((safeDist * rate) / 10) * 10;
  return Math.max(50, calculated);
};

exports.calculateCostShareSuggest = (distanceKm, seatsOffered) => {
  const dist = Number(distanceKm) || 100;
  const seats = Math.max(1, Number(seatsOffered) || 1);
  return Math.ceil((dist * COST_SHARING_RATE_PER_KM) / (seats + 1));
};

exports.VEHICLE_CATEGORY_RATES = VEHICLE_CATEGORY_RATES;
