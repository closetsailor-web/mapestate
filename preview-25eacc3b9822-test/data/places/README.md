# Place data

Static place lists for work locations. Free sources only.

## Files

- `countries.json`: every country. Loaded first.
- `by-country/AU.json`: Australian states and territories, SA4 regions, and Urban Centres and Localities (towns). Suburbs are not included.
- `by-country/<ISO>.json`: states (admin1) for other countries, loaded when that country is opened.
- `places-business-index.json`: existing business place index. Not replaced by this set.

## Record shape

Each place has:

- `id`: stable id
- `parent_id`: parent place id, or null for a country
- `level`: `country`, `state`, `region`, `town`, or `suburb`
- `name`: display name

Australian ids:

- country: `AU`
- state: `au-ste-<STATE_CODE_2021>`
- region: `au-sa4-<SA4_CODE_2021>`
- town: `au-ucl-<UCL_CODE_2021>`

Other countries:

- country: ISO 3166-1 alpha-2, for example `NZ`
- state: `<iso>-adm1-<admin1 code>`

`suburb` is reserved so suburbs can be added later. Players never pick a suburb.

A region may also have `official_name` when the display name is a friendly label.
A state may have `abbr`, for example `QLD`.

## Sources

- Australia: Australian Bureau of Statistics, ASGS Edition 3 (2021) allocation files for STE, SA4 and Urban Centres and Localities. CC BY 4.0. The live ABS download returned 503, so the files were taken from the Internet Archive copy of those ABS allocation files.
- Rest of world: GeoNames `countryInfo.txt` and `admin1CodesASCII.txt`. CC BY 4.0. Towns outside Australia are not included.

Towns are placed under the SA4 that contains most of their SA1 rows. The SA1 code's first three digits are the SA4 code.

Migratory, offshore and shipping areas, "No usual address" areas, and "Remainder of State/Territory" areas are left out.

## Friendly SA4 labels

| Official name | Display name |
| --- | --- |
| Wide Bay | Bundaberg & Wide Bay |
| Central Queensland | Rockhampton & Central Queensland |
| Mackay - Isaac - Whitsunday | Mackay, Isaac & Whitsunday |
| Richmond - Tweed | Northern Rivers |
| Ballarat | Ballarat & Central Highlands |
| Geelong | Geelong & Bellarine |
| Bunbury | Bunbury & South West |
| Launceston and North East | Launceston & North East |
| Cairns | Cairns & Far North Queensland |

## Saved player locations

G.career.workLocations = [{placeId, level, label, path, country, countryName, stateShort, default}]

Players can save up to 5 locations in any mix of countries. Older saves with more than 5 are kept. Players can save a state, region or town. A country is only used to start the drill-down and to filter search. Older saves that contain a whole country are kept and shown with a note.

default marks the default location. Saved rows show the place and its state abbreviation (or state name). A state shows only the state. The country is added when it differs from the country of the default location. These locations are not shown on the Resume screen.

Credit line: Place data: Australian Bureau of Statistics, GeoNames
