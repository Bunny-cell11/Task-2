
import { describe, expect, it } from "vitest";
import {
  rankWeatherSlots,
  scoreWeatherSlot,
  type WeatherSlot,
} from "./recommendations";

const goodWeather: WeatherSlot = {
  label: "Morning",
  startHour: 9,
  endHour: 12,
  precipitationProbability: 5,
  precipitationMm: 0,
  temperatureC: 21,
  windKph: 10,
  cloudCover: 10,
};

describe("scoreWeatherSlot", () => {
  it("gives a high score to comfortable, dry weather", () => {
    const result = scoreWeatherSlot(goodWeather);

    expect(result.score).toBeGreaterThanOrEqual(85);
    expect(result.reasons).toContain("Low chance of rain");
  });

  it("gives a lower score to rainy weather", () => {
    const result = scoreWeatherSlot({
      ...goodWeather,
      precipitationProbability: 90,
      precipitationMm: 8,
    });

    expect(result.score).toBeLessThan(60);
    expect(result.reasons).toContain("High chance of rain");
  });

  it("keeps the score between 0 and 100", () => {
    const result = scoreWeatherSlot({
      ...goodWeather,
      precipitationProbability: 100,
      precipitationMm: 20,
      temperatureC: 40,
      windKph: 80,
      cloudCover: 100,
    });

    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });
});

describe("rankWeatherSlots", () => {
  it("ranks better weather ahead of worse weather", () => {
    const rainySlot = {
      ...goodWeather,
      label: "Afternoon",
      precipitationProbability: 90,
      precipitationMm: 8,
    };

    const results = rankWeatherSlots([rainySlot, goodWeather]);

    expect(results[0].label).toBe("Morning");
    expect(results[0].score).toBeGreaterThan(results[1].score);
  });

  it("returns an empty array for no slots", () => {
    expect(rankWeatherSlots([])).toEqual([]);
  });
});
