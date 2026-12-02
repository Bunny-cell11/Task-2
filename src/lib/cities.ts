
export const CITIES = [
  {
    name: "Brampton",
    latitude: 43.7315,
    longitude: -79.7624,
  },
  {
    name: "Mississauga",
    latitude: 43.589,
    longitude: -79.6441,
  },
  {
    name: "Toronto",
    latitude: 43.6532,
    longitude: -79.3832,
  },
  {
    name: "Vaughan",
    latitude: 43.8561,
    longitude: -79.5085,
  },
  {
    name: "Oakville",
    latitude: 43.4675,
    longitude: -79.6877,
  },
  {
    name: "Milton",
    latitude: 43.5183,
    longitude: -79.8774,
  },
] as const;

export type CityName = (typeof CITIES)[number]["name"];

export function getCity(name: string) {
  return CITIES.find((city) => city.name === name);
}
