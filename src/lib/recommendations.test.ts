
import { describe, expect, it } from "vitest";

import {
  compareWeather,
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

describe("compareWeather", () => {
  const booked = {
    score: 90,
    precipitationProbability: 5,
    precipitationMm: 0,
    temperatureC: 21,
    windKph: 10,
    cloudCover: 10,
  };

  it("flags a significant drop in weather score", () => {
    const current = {
      ...booked,
      score: 70,
    };

    const result = compareWeather(booked, current);

    expect(result.isBadSinceBooked).toBe(true);
    expect(result.reasons).toContain(
      "Overall weather conditions have worsened"
    );
  });

  it("flags a significant increase in rain probability", () => {
    const current = {
      ...booked,
      precipitationProbability: 40,
    };

    expect(
      compareWeather(booked, current).isBadSinceBooked
    ).toBe(true);
  });

  it("flags increased rainfall", () => {
    const current = {
      ...booked,
      precipitationMm: 3,
    };

    expect(
      compareWeather(booked, current).isBadSinceBooked
    ).toBe(true);
  });

  it("flags significantly stronger winds", () => {
    const current = {
      ...booked,
      windKph: 30,
    };

    expect(
      compareWeather(booked, current).isBadSinceBooked
    ).toBe(true);
  });

  it("does not flag unchanged weather", () => {
    const result = compareWeather(booked, booked);

    expect(result.isBadSinceBooked).toBe(false);
    expect(result.reasons).toHaveLength(0);
  });
});
