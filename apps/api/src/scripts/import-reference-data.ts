import { curatedAirlines } from '../data/airline-seed.js';
import { internationalAirportIataCodes } from '../data/international-airport-codes.js';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { Airport } from '../modules/airports/airport.model.js';
import { Airline } from '../modules/airlines/airline.model.js';

const AIRPORTS_CSV_URL = 'https://davidmegginson.github.io/ourairports-data/airports.csv';
const RUNWAYS_CSV_URL = 'https://davidmegginson.github.io/ourairports-data/runways.csv';
const SOURCE_URL = 'https://ourairports.com/data/';
const SOURCE_LICENSE = 'Public domain; OurAirports provides no accuracy or fitness warranty.';

function parseCsv(input: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let index = 0; index < input.length; index += 1) {
    const character = input[index]!;
    if (quoted) {
      if (character === '"' && input[index + 1] === '"') { field += '"'; index += 1; }
      else if (character === '"') quoted = false;
      else field += character;
    } else if (character === '"') quoted = true;
    else if (character === ',') { row.push(field); field = ''; }
    else if (character === '\n') {
      row.push(field.replace(/\r$/, ''));
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = []; field = '';
    } else field += character;
  }
  if (field.length > 0 || row.length > 0) { row.push(field.replace(/\r$/, '')); rows.push(row); }
  const headers = rows.shift();
  if (!headers) throw new Error('CSV source did not contain a header row.');
  return rows.map((values) => Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ''])));
}

async function downloadCsv(url: string): Promise<Record<string, string>[]> {
  const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error('Reference source request failed (' + response.status + '): ' + url);
  return parseCsv(await response.text());
}

async function importAirports(snapshotAt: Date): Promise<number> {
  const [airportRows, runwayRows] = await Promise.all([downloadCsv(AIRPORTS_CSV_URL), downloadCsv(RUNWAYS_CSV_URL)]);
  const selectedCodes = new Set<string>(internationalAirportIataCodes);
  const runwaysByAirport = new Map<string, { count: number; longestFt: number }>();
  for (const runway of runwayRows) {
    if (runway.closed !== '0') continue;
    const key = runway.airport_ident ?? '';
    if (!key) continue;
    const length = Number(runway.length_ft);
    const current = runwaysByAirport.get(key) ?? { count: 0, longestFt: 0 };
    current.count += 1;
    if (Number.isFinite(length)) current.longestFt = Math.max(current.longestFt, length);
    runwaysByAirport.set(key, current);
  }
  const selected = airportRows.filter((row) =>
    selectedCodes.has(row.iata_code ?? '') && row.scheduled_service === 'yes' &&
    ['large_airport', 'medium_airport'].includes(row.type ?? '') && row.iso_country?.length === 2 &&
    ['AF', 'AN', 'AS', 'EU', 'NA', 'OC', 'SA'].includes(row.continent ?? '') &&
    row.latitude_deg !== '' && row.longitude_deg !== '' &&
    Number.isFinite(Number(row.latitude_deg)) && Number.isFinite(Number(row.longitude_deg)),
  );
  const uniqueByIata = new Map(selected.map((row) => [row.iata_code!, row]));
  if (uniqueByIata.size < 100) throw new Error('Expected at least 100 eligible curated gateway candidates; source snapshot yielded ' + uniqueByIata.size + '. No airport writes were performed.');
  const writes = await Promise.all([...uniqueByIata.values()].map((row) => {
    const runway = runwaysByAirport.get(row.ident ?? '');
    const airportType = row.type as 'large_airport' | 'medium_airport';
    const continent = row.continent as 'AF' | 'AN' | 'AS' | 'EU' | 'NA' | 'OC' | 'SA';
    const iataCode = row.iata_code!;
    return Airport.updateOne(
      { iataCode },
      { $set: {
        name: row.name!,
        iataCode,
        ...(row.icao_code ? { icaoCode: row.icao_code } : {}),
        ...(row.municipality ? { municipality: row.municipality } : {}),
        countryCode: row.iso_country!,
        ...(row.iso_region ? { regionCode: row.iso_region } : {}),
        continent,
        airportType,
        scheduledService: true,
        location: { type: 'Point' as const, coordinates: [Number(row.longitude_deg), Number(row.latitude_deg)] as [number, number] },
        ...(row.elevation_ft ? { elevationFt: Number(row.elevation_ft) } : {}),
        ...(row.home_link ? { officialWebsite: row.home_link } : {}),
        ...(runway ? { runwayCount: runway.count, longestRunwayLengthM: Math.round(runway.longestFt * 0.3048) } : {}),
        source: 'OurAirports' as const,
        sourceRecordId: row.id!,
        sourceUrl: SOURCE_URL,
        sourceLicense: SOURCE_LICENSE,
        sourceSnapshotAt: snapshotAt,
        verificationStatus: 'source-listed' as const,
        internationalHubCandidate: true,
      } },
      { upsert: true },
    ).exec();
  }));
  return writes.length;
}

async function importAirlines(): Promise<number> {
  const results = await Promise.all(curatedAirlines.map((airline) =>
    Airline.updateOne(
      { iataCode: airline.iataCode },
      {
        $set: {
          ...airline,
          operationalStatus: 'unverified' as const,
          source: 'manual-curation' as const,
          sourceUrl: airline.officialWebsite,
          sourceNote: 'Initial portfolio shortlist. Validate designators and operating status against an authorized source before operational use.',
          verificationStatus: 'needs-review' as const,
        },
      },
      { upsert: true },
    ).exec(),
  ));
  return results.length;
}

async function main(): Promise<void> {
  const snapshotAt = new Date();
  await connectDatabase();
  try {
    const airportCount = await importAirports(snapshotAt);
    const airlineCount = await importAirlines();
    console.info(JSON.stringify({ success: true, airportRecordsUpserted: airportCount, airlineRecordsUpserted: airlineCount, sourceSnapshotAt: snapshotAt.toISOString() }));
  } finally { await disconnectDatabase(); }
}
main().catch((error: unknown) => {
  console.error('Reference-data import failed:', error);
  process.exitCode = 1;
});
