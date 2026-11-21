import { bff } from './bff';
import { GEO_BD } from './geo-bd';

export interface PlaceOpt { id: string; name: string }
export interface PlaceDivision { id: string; name: string; districts: PlaceOpt[] }
export interface PlaceCountry { id: string; iso2: string; name: string; divisionLabel: string; districtLabel: string; thanaLabel: string; divisions: PlaceDivision[] }

/** Used when the API has no place list (design preview, API down): Bangladesh from the built-in list. */
function fallbackTree(): PlaceCountry[] {
  return [{
    id: 'fb:BD', iso2: 'BD', name: 'বাংলাদেশ', divisionLabel: 'বিভাগ', districtLabel: 'জেলা', thanaLabel: 'থানা / উপজেলা',
    divisions: Object.entries(GEO_BD).map(([div, ds]) => ({ id: `fb:${div}`, name: div, districts: Object.keys(ds).map((d) => ({ id: `fb:${div}|${d}`, name: d })) }))
  }];
}

let tree: Promise<PlaceCountry[]> | null = null;

/** Country > division/state > district for every place picker. Loaded once per page visit. */
export function loadPlaceTree(): Promise<PlaceCountry[]> {
  tree ??= (async () => {
    const r = await bff<PlaceCountry[]>('GET', 'public/geo');
    if (r.ok && r.data && r.data.length > 0) return r.data;
    tree = null;
    return fallbackTree();
  })();
  return tree;
}

/** Thanas of a district, fetched when the district is picked. */
export async function loadThanas(districtId: string): Promise<PlaceOpt[]> {
  if (districtId.startsWith('fb:')) {
    const [div, dist] = districtId.slice(3).split('|');
    return (GEO_BD[div]?.[dist] ?? []).map((n) => ({ id: `fb:${n}`, name: n }));
  }
  const r = await bff<PlaceOpt[]>('GET', `public/geo/districts/${districtId}/thanas`);
  return r.ok && r.data ? r.data : [];
}

/** Known villages of a thana, used as suggestions. Free text is always allowed. */
export async function loadVillages(thanaId: string): Promise<PlaceOpt[]> {
  if (!thanaId || thanaId.startsWith('fb:')) return [];
  const r = await bff<PlaceOpt[]>('GET', `public/geo/thanas/${thanaId}/villages`);
  return r.ok && r.data ? r.data : [];
}
