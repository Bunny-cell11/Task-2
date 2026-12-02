
export type WeatherSlot = {
  label: string;
  startHour: number;
  endHour: number;
  precipitationProbability: number;
  precipitationMm: number;
  temperatureC: number;
  windKph: number;
  cloudCover: number;
};

export type RankedSlot = WeatherSlot & {
  score: number;
  reasons: string[];
};

export type BookedForecast = {
  score: number;
  precipitationProbability: number;
  precipitationMm: number;
  temperatureC: number;
  windKph: number;
  cloudCover: number;
};

export type WeatherComparison = {
  isBadSinceBooked: boolean;
  reasons: string[];
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function scoreWeatherSlot(slot: WeatherSlot): RankedSlot {
  const rainScore = clamp(
    100 -
      slot.precipitationProbability * 0.7 -
      Math.min(slot.precipitationMm * 10, 30),
    0,
    100
  );

  const temperatureScore = clamp(
    100 - Math.abs(slot.temperatureC - 21) * 5,
    0,
    100
  );

  const windScore = clamp(
    100 - Math.max(0, slot.windKph - 15) * 3,
    0,
    100
  );

  const cloudScore = clamp(100 - slot.cloudCover * 0.25, 0, 100);

  const score = Math.round(
    rainScore * 0.45 +
      temperatureScore * 0.25 +
      windScore * 0.2 +
      cloudScore * 0.1
  );

  const reasons: string[] = [];

  if (slot.precipitationProbability <= 20) {
    reasons.push("Low chance of rain");
  } else if (slot.precipitationProbability >= 60) {
    reasons.push("High chance of rain");
  }

  if (slot.temperatureC >= 15 && slot.temperatureC <= 27) {
    reasons.push("Comfortable temperature");
  } else if (slot.temperatureC < 10 || slot.temperatureC > 30) {
    reasons.push("Uncomfortable temperature");
  }

  if (slot.windKph <= 20) {
    reasons.push("Light winds");
  } else {
    reasons.push("Strong winds");
  }

  if (reasons.length === 0) {
    reasons.push("Mixed weather conditions");
  }

  return { ...slot, score, reasons };
}

export function rankWeatherSlots(slots: WeatherSlot[]): RankedSlot[] {
  return slots
    .map(scoreWeatherSlot)
    .sort((a, b) => b.score - a.score);
}

export function compareWeather(
  booked: BookedForecast,
  current: BookedForecast
): WeatherComparison {
  const reasons: string[] = [];

  if (booked.score - current.score >= 15) {
    reasons.push("Overall weather conditions have worsened");
  }

  if (
    current.precipitationProbability -
      booked.precipitationProbability >= 30
  ) {
    reasons.push("Chance of rain has increased significantly");
  }

  if (current.precipitationMm - booked.precipitationMm >= 2) {
    reasons.push("Expected rainfall has increased");
  }

  if (current.windKph - booked.windKph >= 15) {
    reasons.push("Wind speed has increased significantly");
  }

  return {
    isBadSinceBooked: reasons.length > 0,
    reasons,
  };
}
