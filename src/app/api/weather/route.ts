
import { NextRequest, NextResponse } from "next/server";

import { getCity } from "@/lib/cities";
import { supabase } from "@/lib/supabase";
import {
  rankWeatherSlots,
  type WeatherSlot,
} from "@/lib/recommendations";

type OpenMeteoResponse = {
  timezone: string;
  hourly: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability: number[];
    precipitation: number[];
    wind_speed_10m: number[];
    cloud_cover: number[];
  };
};

type ForecastDayResult = {
  date: string;
  score: number;
  slots: WeatherSlot[];
};

type ForecastResult = {
  city: string;
  timezone: string;
  days: ForecastDayResult[];
};

const CACHE_DURATION_MS = 30 * 60 * 1000;

function getTorontoDate(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

function removePastDays(forecast: ForecastResult): ForecastResult {
  const today = getTorontoDate();

  return {
    ...forecast,
    days: forecast.days.filter((day) => day.date >= today),
  };
}

function average(values: number[]) {
  if (values.length === 0) return 0;

  return (
    values.reduce((sum, value) => sum + value, 0) /
    values.length
  );
}

function buildSlots(
  forecast: OpenMeteoResponse,
  date: string
): WeatherSlot[] {
  const periods = [
    { label: "Morning", startHour: 9, endHour: 12 },
    { label: "Midday", startHour: 12, endHour: 15 },
    { label: "Afternoon", startHour: 15, endHour: 18 },
  ];

  return periods.map((period) => {
    const indexes = forecast.hourly.time
      .map((time, index) => ({ time, index }))
      .filter(({ time }) => {
        const hour = Number(time.slice(11, 13));

        return (
          time.startsWith(date) &&
          hour >= period.startHour &&
          hour < period.endHour
        );
      })
      .map(({ index }) => index);

    const getValues = (values: number[]) =>
      indexes
        .map((index) => values[index])
        .filter(Number.isFinite);

    const precipitation = getValues(
      forecast.hourly.precipitation
    );

    return {
      ...period,
      precipitationProbability: Math.max(
        0,
        ...getValues(forecast.hourly.precipitation_probability)
      ),
      precipitationMm: precipitation.reduce(
        (sum, value) => sum + value,
        0
      ),
      temperatureC: average(
        getValues(forecast.hourly.temperature_2m)
      ),
      windKph: average(
        getValues(forecast.hourly.wind_speed_10m)
      ),
      cloudCover: average(
        getValues(forecast.hourly.cloud_cover)
      ),
    };
  });
}

export async function GET(request: NextRequest) {
  try {
    const cityName = request.nextUrl.searchParams.get("city");

    if (!cityName) {
      return NextResponse.json(
        { error: "Please select a city." },
        { status: 400 }
      );
    }

    const city = getCity(cityName);

    if (!city) {
      return NextResponse.json(
        { error: "Unsupported city." },
        { status: 400 }
      );
    }

    // Check the persistent Supabase weather cache.
    const { data: cached, error: cacheError } = await supabase
      .from("weather_cache")
      .select("forecast, fetched_at")
      .eq("city", city.name)
      .maybeSingle();

    if (cacheError) {
      console.error("Weather cache lookup failed:", cacheError);
    }

    if (cached) {
      const cacheAge =
        Date.now() - new Date(cached.fetched_at).getTime();

      if (
        Number.isFinite(cacheAge) &&
        cacheAge >= 0 &&
        cacheAge < CACHE_DURATION_MS
      ) {
        const cachedForecast =
          cached.forecast as ForecastResult;

        const upcomingForecast =
          removePastDays(cachedForecast);

        if (upcomingForecast.days.length > 0) {
          return NextResponse.json(upcomingForecast);
        }
      }
    }

    // Fetch a fresh forecast from Open-Meteo.
    const params = new URLSearchParams({
      latitude: String(city.latitude),
      longitude: String(city.longitude),
      hourly:
        "temperature_2m,precipitation_probability,precipitation,wind_speed_10m,cloud_cover",
      forecast_days: "7",
      timezone: "America/Toronto",
    });

    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?${params.toString()}`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      throw new Error("Weather provider request failed.");
    }

    const forecast =
      (await response.json()) as OpenMeteoResponse;

    if (
      !forecast.hourly ||
      !Array.isArray(forecast.hourly.time) ||
      forecast.hourly.time.length === 0
    ) {
      throw new Error("Weather provider returned invalid data.");
    }

    const today = getTorontoDate();

    const dates = [
      ...new Set(
        forecast.hourly.time
          .map((time) => time.slice(0, 10))
          .filter((date) => date >= today)
      ),
    ];

    const days = dates.map((date) => {
      const slots = rankWeatherSlots(
        buildSlots(forecast, date)
      );

      const dayScore =
        slots.length > 0
          ? Math.round(
              slots.reduce(
                (sum, slot) => sum + slot.score,
                0
              ) / slots.length
            )
          : 0;

      return {
        date,
        score: dayScore,
        slots,
      };
    });

    // Rank days by weather suitability.
    days.sort((a, b) => b.score - a.score);

    const result: ForecastResult = {
      city: city.name,
      timezone: forecast.timezone,
      days,
    };

    // Save the forecast in Supabase.
    const { error: saveCacheError } = await supabase
      .from("weather_cache")
      .upsert({
        city: city.name,
        forecast: result,
        fetched_at: new Date().toISOString(),
      });

    if (saveCacheError) {
      console.error(
        "Weather cache save failed:",
        saveCacheError
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Weather API error:", error);

    return NextResponse.json(
      {
        error:
          "Unable to retrieve weather forecast. Please try again.",
      },
      { status: 502 }
    );
  }
}
