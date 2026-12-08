import { listAll } from '../api/client'
import type { Location, Named, CatalogReferences } from '../api/models'

export async function catalogReferences(signal: AbortSignal): Promise<CatalogReferences> {
  const [locations, difficulties, genres] = await Promise.all([
    listAll<Location>('/locations', { signal }),
    listAll<Named>('/difficulties', { signal }),
    listAll<Named>('/genres', { signal }),
  ])
  return { locations, difficulties, genres }
}
