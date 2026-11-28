# Reference Data: Airports and Airlines

## Scope

Milestone 2 establishes global airport and airline reference collections. These are shared reference records, not tenant-owned operational records. Tenant ownership and authorization are introduced before tenant-specific operational records.

## Airport source and selection

Airport attributes are imported from current OurAirports CSV snapshots: airports.csv and runways.csv, published at https://ourairports.com/data/. Field definitions are documented at https://ourairports.com/help/data-dictionary.html.

OurAirports states that its data is public domain and carries no accuracy or fitness warranty. The importer stores source name, source record identifier, source URL, license note, and import snapshot timestamp. A curated IATA shortlist is intersected with source rows marked scheduled-service and classified as large or medium airports. The importer refuses the airport batch if fewer than 100 eligible codes are present in the source snapshot.

The scheduled-service flag means scheduled airline service; it does not prove that a specific international route is currently operated. The internationalHubCandidate flag represents the product's curated shortlist, not a regulatory classification. Source-listed records are not operator-verified.

OurAirports does not supply terminal counts or IANA time zones in the imported airport file. Those fields are deliberately not fabricated; timezone remains optional until enriched from a separately documented source. Runway count and longest open runway are aggregated from the source runway file.

## Airline data quality

The initial airline shortlist is manually curated with operator website links. Airline designators and operating status are marked needs-review / unverified; they are not represented as an authoritative or licensed IATA/ICAO registry. Reconcile them against an authorized source before ticketing or operational workflows.

## Persistence and indexes

- Unique IATA codes; unique ICAO codes when present.
- Country, continent, and airport type compound filter index.
- 2dsphere geospatial index.
- Airline IATA/ICAO unique indexes and country/status filter index.
- Text indexes for airport and airline search.

## API

- GET /api/v1/airports?search=&countryCode=&continent=&airportType=&page=&limit=
- GET /api/v1/airports/:iataCode
- GET /api/v1/airlines?search=&countryCode=&operationalStatus=&page=&limit=
- GET /api/v1/airlines/:iataCode

List endpoints return items and pagination. Pagination is bounded to 100 records per request. These endpoints are read-only; reference-data import is a controlled server-side task.

## Import

Set MONGODB_URI, start MongoDB, then run: npm run seed:reference-data --workspace @skyport/api

The importer fetches current source snapshots at execution time, so records are reproducible only when the source snapshot date is retained. Review the source and intended update window before running in production.
