export function propertyMap({ city, zone, latitude, longitude }: {
  city: string;
  zone: string;
  latitude: string | null;
  longitude: string | null;
}) {
  const exact = latitude !== null && longitude !== null;
  const query = exact ? `${latitude},${longitude}` : `${zone}, ${city}, Bolivia`;
  const url = new URL("https://www.google.com/maps/search/");
  url.searchParams.set("api", "1");
  url.searchParams.set("query", query);
  return { exact, href: url.href };
}
