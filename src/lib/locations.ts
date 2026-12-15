import locationData from '../data/locations.json';
export type Country = { code: string; name: string; cities: string[] };
export const countries: Country[] = locationData;
export const countryOnly = 'Country-wide';
const byName = new Map(countries.map(country => [country.name, country]));
export const countryForName = (name: string) => byName.get(name);
export const searchLocation = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase();
export function validLocation(country: string, city: string) {
  const entry = countryForName(country);
  return !!entry && city.trim().length >= 2 && city.trim().length <= 100 && !/[\u0000-\u001f<>]/.test(city);
}
export function matchingLocations(items: string[], query: string) {
  const needle = searchLocation(query);
  return items.filter(item => searchLocation(item).includes(needle));
}
