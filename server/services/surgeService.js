exports.calculateSurgeMultiplier = (occupancyPercentage) => {
  if (occupancyPercentage >= 80) return 1.5;
  if (occupancyPercentage >= 60) return 1.25;
  if (occupancyPercentage >= 40) return 1.1;
  return 1.0;
};

exports.calculateCurrentPrice = (basePrice, occupancyPercentage) => {
  const multiplier = exports.calculateSurgeMultiplier(occupancyPercentage);
  return Math.round(basePrice * multiplier);
};
