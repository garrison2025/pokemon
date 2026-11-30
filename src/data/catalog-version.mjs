// Single source of truth for checked data versions and coverage. Historical pins are accepted only after append-only compatibility validation.
import coverage from './maintenance-coverage.json' with {type:'json'};
export {coverage};
export const pin=coverage.pins.catalog;
export const catalogVersion='local-v2-'+pin.slice(0,12);
export const compatibleCatalogKeys=coverage.previousCatalogPins.map(p=>'local-v2-'+p.slice(0,12));
