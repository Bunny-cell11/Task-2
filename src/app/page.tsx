
"use client";

import { useCallback, useEffect, useState } from "react";

const CITIES = [
  "Brampton",
  "Mississauga",
  "Toronto",
  "Vaughan",
  "Oakville",
  "Milton",
] as const;

type City = (typeof CITIES)[number];

type WeatherSlot = {
  label: string;
  startHour: number;
  endHour: number;
  precipitationProbability: number;
  precipitationMm: number;
  temperatureC: number;
  windKph: number;
  cloudCover: number;
  score: number;
  reasons: string[];
};

type ForecastDay = {
  date: string;
  score: number;
  slots: WeatherSlot[];
};

type Forecast = {
  city: string;
  timezone: string;
  days: ForecastDay[];
};

type BookedForecast = {
  score: number;
  precipitationProbability: number;
  precipitationMm: number;
  temperatureC: number;
  windKph: number;
  cloudCover: number;
};

type CurrentForecast = {
  label: string;
  score: number;
  startHour: number;
  endHour: number;
  precipitationProbability: number;
  precipitationMm: number;
  temperatureC: number;
  windKph: number;
  cloudCover: number;
  reasons: string[];
};

type Showing = {
  id: string;
  address: string;
  city: City;
  showing_date: string;
  time_slot: string;
  agent_name: string;
  booked_forecast: BookedForecast;
  current_forecast: CurrentForecast | null;
  weather_comparison: {
    isBadSinceBooked: boolean;
    reasons: string[];
  } | null;
};

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-CA", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default function Home() {
  const [city, setCity] = useState<City>("Brampton");
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [showings, setShowings] = useState<Showing[]>([]);
  const [selectedDay, setSelectedDay] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<WeatherSlot | null>(null);

  const [address, setAddress] = useState("");
  const [agentName, setAgentName] = useState("");

  const [weatherLoading, setWeatherLoading] = useState(false);
  const [showingsLoading, setShowingsLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [weatherError, setWeatherError] = useState("");
  const [showingsError, setShowingsError] = useState("");
  const [message, setMessage] = useState("");

  const loadWeather = useCallback(async () => {
    setWeatherLoading(true);
    setWeatherError("");
    setSelectedDay("");
    setSelectedSlot(null);

    try {
      const response = await fetch(
        `/api/weather?city=${encodeURIComponent(city)}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load forecast.");
      }

      setForecast(data);

      if (data.days?.length > 0) {
        setSelectedDay(data.days[0].date);
      }
    } catch (error) {
      setForecast(null);
      setWeatherError(
        error instanceof Error ? error.message : "Unable to load weather."
      );
    } finally {
      setWeatherLoading(false);
    }
  }, [city]);

  const loadShowings = useCallback(async () => {
    setShowingsLoading(true);
    setShowingsError("");

    try {
      const response = await fetch("/api/showings");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load showings.");
      }

      setShowings(data.showings || []);
    } catch (error) {
      setShowingsError(
        error instanceof Error
          ? error.message
          : "Unable to load saved showings."
      );
    } finally {
      setShowingsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadWeather();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadWeather]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadShowings();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadShowings]);

  const activeDay = forecast?.days.find(
    (day) => day.date === selectedDay
  );

  async function saveShowing(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedSlot || !selectedDay) {
      setMessage("Please select a date and weather time slot.");
      return;
    }

    if (!address.trim() || !agentName.trim()) {
      setMessage("Please enter the property address and agent name.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/showings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          address: address.trim(),
          city,
          showingDate: selectedDay,
          timeSlot: selectedSlot.label,
          agentName: agentName.trim(),
          bookedForecast: {
            score: selectedSlot.score,
            precipitationProbability:
              selectedSlot.precipitationProbability,
            precipitationMm: selectedSlot.precipitationMm,
            temperatureC: selectedSlot.temperatureC,
            windKph: selectedSlot.windKph,
            cloudCover: selectedSlot.cloudCover,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save showing.");
      }

      setAddress("");
      setAgentName("");
      setSelectedSlot(null);
      setMessage("Showing saved successfully!");

      await loadShowings();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to save showing."
      );
    } finally {
      setSaving(false);
    }
  }

  function submitShowingForm() {
    const form = document.getElementById(
      "showing-form"
    ) as HTMLFormElement | null;

    if (form) {
      form.requestSubmit();
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-blue-600">
              Realtor workspace
            </p>
            <h1 className="text-2xl font-bold tracking-tight">
              Showing Day Planner
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Find the best weather windows for property showings.
            </p>
          </div>

          <div className="w-full sm:w-64">
            <label htmlFor="city" className="mb-1 block text-sm font-medium">
              Select city
            </label>

            <select
              id="city"
              value={city}
              onChange={(event) => setCity(event.target.value as City)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-blue-500"
            >
              {CITIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-5 py-8">
        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">7-day forecast</h2>
              <p className="text-sm text-slate-500">
                Ranked by suitability for property showings.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadWeather()}
              disabled={weatherLoading}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100 disabled:opacity-50"
            >
              {weatherLoading ? "Refreshing..." : "Refresh weather"}
            </button>
          </div>

          {weatherLoading && (
            <div className="rounded-xl border bg-white p-8 text-center text-slate-500">
              Loading weather forecast...
            </div>
          )}

          {weatherError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
              <p className="font-semibold">Weather unavailable</p>
              <p className="mt-1 text-sm">{weatherError}</p>
              <button
                type="button"
                onClick={() => void loadWeather()}
                className="mt-3 rounded-lg bg-red-700 px-4 py-2 text-sm text-white"
              >
                Try again
              </button>
            </div>
          )}

          {!weatherLoading && forecast && forecast.days.length === 0 && (
            <div className="rounded-xl border bg-white p-8 text-center text-slate-500">
              No forecast data is currently available.
            </div>
          )}

          {!weatherLoading && forecast && forecast.days.length > 0 && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                {forecast.days.map((day, index) => (
                  <button
                    type="button"
                    key={day.date}
                    onClick={() => {
                      setSelectedDay(day.date);
                      setSelectedSlot(null);
                    }}
                    className={`rounded-xl border p-4 text-left transition ${
                      selectedDay === day.date
                        ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100"
                        : "border-slate-200 bg-white hover:border-blue-300"
                    }`}
                  >
                    <p className="text-xs font-semibold text-slate-500">
                      {index === 0 ? "BEST RANKED" : `RANK #${index + 1}`}
                    </p>
                    <p className="mt-2 font-semibold">{formatDate(day.date)}</p>
                    <p className="mt-2 text-2xl font-bold text-blue-700">
                      {day.score}
                      <span className="text-xs font-normal text-slate-500">
                        /100
                      </span>
                    </p>
                  </button>
                ))}
              </div>

              {activeDay && (
                <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
                  <h3 className="text-lg font-bold">
                    Showing time slots – {formatDate(activeDay.date)}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Choose a recommended slot to book a showing.
                  </p>

                  <div className="mt-4 grid gap-4 md:grid-cols-3">
                    {activeDay.slots.map((slot) => (
                      <button
                        type="button"
                        key={slot.label}
                        onClick={() => setSelectedSlot(slot)}
                        className={`rounded-xl border p-4 text-left ${
                          selectedSlot?.label === slot.label
                            ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100"
                            : "border-slate-200 hover:border-blue-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold">{slot.label}</h4>
                          <span className="rounded-full bg-blue-100 px-2 py-1 text-sm font-bold text-blue-700">
                            {slot.score}/100
                          </span>
                        </div>

                        <p className="mt-2 text-sm text-slate-600">
                          {slot.startHour}:00 – {slot.endHour}:00
                        </p>

                        <div className="mt-3 space-y-1 text-sm text-slate-600">
                          <p>Temperature: {slot.temperatureC.toFixed(1)}°C</p>
                          <p>
                            Rain chance: {slot.precipitationProbability}%
                          </p>
                          <p>
                            Rainfall: {slot.precipitationMm.toFixed(1)} mm
                          </p>
                          <p>Wind: {slot.windKph.toFixed(1)} km/h</p>
                          <p>Cloud cover: {slot.cloudCover.toFixed(0)}%</p>
                        </div>

                        <div className="mt-3 border-t pt-3">
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Weather insights
                          </p>
                          {slot.reasons.map((reason) => (
                            <p
                              key={reason}
                              className="mt-1 text-sm text-slate-700"
                            >
                              • {reason}
                            </p>
                          ))}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-xl font-bold">Save a showing</h2>
            <p className="mt-1 text-sm text-slate-500">
              Save a property visit with its booking-time weather.
            </p>

            <form
              id="showing-form"
              onSubmit={saveShowing}
              className="mt-5 space-y-4"
            >
              <div>
                <label
                  htmlFor="address"
                  className="mb-1 block text-sm font-medium"
                >
                  Property address
                </label>
                <input
                  id="address"
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  required
                  minLength={5}
                  maxLength={250}
                  placeholder="123 Main Street"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="agent"
                  className="mb-1 block text-sm font-medium"
                >
                  Agent name
                </label>
                <input
                  id="agent"
                  value={agentName}
                  onChange={(event) => setAgentName(event.target.value)}
                  required
                  minLength={2}
                  maxLength={100}
                  placeholder="Enter agent name"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
                />
              </div>

              <div className="rounded-lg bg-slate-50 p-3 text-sm">
                <p>
                  <strong>City:</strong> {city}
                </p>
                <p className="mt-1">
                  <strong>Date:</strong>{" "}
                  {selectedDay ? formatDate(selectedDay) : "Select a day"}
                </p>
                <p className="mt-1">
                  <strong>Time:</strong>{" "}
                  {selectedSlot?.label || "Select a weather slot"}
                </p>
              </div>

              {message && (
                <p
                  role="status"
                  aria-live="polite"
                  className={`text-sm font-medium ${
                    message.includes("successfully")
                      ? "text-green-700"
                      : "text-red-700"
                  }`}
                >
                  {message}
                </p>
              )}

              <button
                type="button"
                onClick={submitShowingForm}
                disabled={saving || !selectedSlot || !selectedDay}
                className="w-full rounded-lg bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save showing"}
              </button>
            </form>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">Saved showings</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Your scheduled property visits.
                </p>
              </div>

              <button
                type="button"
                onClick={() => void loadShowings()}
                disabled={showingsLoading}
                className="rounded-lg border px-3 py-2 text-sm hover:bg-slate-50 disabled:opacity-50"
              >
                Refresh
              </button>
            </div>

            {showingsLoading && (
              <p className="mt-5 text-sm text-slate-500">
                Loading saved showings...
              </p>
            )}

            {showingsError && (
              <p role="alert" className="mt-5 text-sm text-red-600">
                {showingsError}
              </p>
            )}

            {!showingsLoading &&
              !showingsError &&
              showings.length === 0 && (
                <div className="mt-5 rounded-lg bg-slate-50 p-6 text-center">
                  <p className="font-medium">No saved showings yet</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Your saved property visits will appear here.
                  </p>
                </div>
              )}

            <div className="mt-4 space-y-3">
              {showings.map((showing) => (
                <article
                  key={showing.id}
                  className="rounded-lg border border-slate-200 p-4"
                >
                  <h3 className="font-semibold">{showing.address}</h3>

                  <p className="mt-1 text-sm text-slate-500">
                    {showing.city} · {formatDate(showing.showing_date)}
                  </p>

                  <p className="mt-1 text-sm text-slate-600">
                    {showing.time_slot} · Agent: {showing.agent_name}
                  </p>

                  <div className="mt-3 rounded-lg bg-slate-50 p-3">
                    <p className="text-sm font-medium text-blue-700">
                      Booking weather score:{" "}
                      {showing.booked_forecast.score}/100
                    </p>

                    {showing.current_forecast ? (
                      <>
                        <p className="mt-2 text-sm font-semibold text-slate-800">
                          Current forecast:{" "}
                          {showing.current_forecast.score}/100
                        </p>

                        <div className="mt-2 grid grid-cols-2 gap-2 text-sm text-slate-600">
                          <p>
                            Temperature:{" "}
                            {showing.current_forecast.temperatureC.toFixed(1)}°C
                          </p>
                          <p>
                            Rain chance:{" "}
                            {showing.current_forecast.precipitationProbability}%
                          </p>
                          <p>
                            Rainfall:{" "}
                            {showing.current_forecast.precipitationMm.toFixed(1)} mm
                          </p>
                          <p>
                            Wind: {showing.current_forecast.windKph.toFixed(1)} km/h
                          </p>
                          <p>
                            Cloud cover:{" "}
                            {showing.current_forecast.cloudCover.toFixed(0)}%
                          </p>
                        </div>
                      </>
                    ) : (
                      <p className="mt-2 text-sm text-slate-500">
                        Current forecast unavailable for this date or time slot.
                      </p>
                    )}
                  </div>

                  {showing.weather_comparison?.isBadSinceBooked && (
                    <div
                      role="alert"
                      className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3"
                    >
                      <p className="font-semibold text-red-800">
                        Bad since booked
                      </p>
                      <p className="mt-1 text-sm text-red-700">
                        Weather conditions have significantly worsened since
                        this showing was booked.
                      </p>
                      {showing.weather_comparison.reasons.map((reason) => (
                        <p
                          key={reason}
                          className="mt-1 text-sm text-red-700"
                        >
                          • {reason}
                        </p>
                      ))}
                    </div>
                  )}

                  {showing.weather_comparison &&
                    !showing.weather_comparison.isBadSinceBooked && (
                      <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm font-medium text-green-800">
                        Weather has not significantly worsened since booking.
                      </p>
                    )}
                </article>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
