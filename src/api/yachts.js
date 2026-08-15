/**
 * Yachts service — wraps the /admin/yachts + /admin/geographies endpoints and
 * normalises the backend payloads into the shape the UI components expect.
 * Reference: OwnersApp.doc/yacht_module.md
 */
import { api } from './client.js'
import { endpoints } from './endpoints.js'

/** Map a yacht owner entry (nested inside a yacht payload). */
function mapYachtOwner(o) {
  return {
    ownershipId: o.ownership_id,
    ownerId: o.owner_id,
    name: o.owner_name || '—',
    email: o.owner_email || '',
    phone: o.owner_number || '',
  }
}

/** Map a backend yacht (list or detail) into the UI yacht shape. */
export function mapYacht(y) {
  return {
    id: y.yacht_id,
    name: y.name || '—',
    capacity: y.capacity ?? null,
    sizeFeet: y.size_feet ?? null,
    geographyId: y.geography_id || null,
    make: y.make || '',
    year: y.year || null,
    status: (y.status ?? '').toUpperCase(),
    currentStatus: y.current_status || '',
    owners: (y.owners ?? []).map(mapYachtOwner),
  }
}

/**
 * GET /admin/yachts/ — full list, filterable by yacht name and owner id.
 * Returns a plain array (no server pagination).
 */
export async function listYachts({ search, ownerId } = {}) {
  const res = await api.get(endpoints.yachts.list, {
    query: { search: search || undefined, owner_id: ownerId || undefined },
  })
  return (res ?? []).map(mapYacht)
}

/** GET /admin/yachts/{id} — single yacht lookup. */
export async function getYacht(id) {
  const res = await api.get(endpoints.yachts.detail(id))
  return mapYacht(res)
}

/** POST /admin/yachts/ — create a new yacht. Fields already snake_case. */
export async function createYacht({ name, capacity, sizeFeet, geographyId, make, year, status }) {
  const res = await api.post(endpoints.yachts.create, {
    json: {
      name,
      capacity,
      size_feet: sizeFeet,
      geography_id: geographyId || null,
      make: make || null,
      year: year ?? null,
      status,
    },
  })
  return mapYacht(res)
}

/** PUT /admin/yachts/{id} — update yacht details. */
export async function updateYacht(id, { name, capacity, sizeFeet, geographyId, make, year, status }) {
  const res = await api.put(endpoints.yachts.update(id), {
    json: {
      name,
      capacity,
      size_feet: sizeFeet,
      geography_id: geographyId || null,
      make: make || null,
      year: year ?? null,
      status,
    },
  })
  return mapYacht(res)
}

/** POST /admin/yachts/{id}/owners — assign an owner to a yacht. */
export async function assignYachtOwner(yachtId, ownerId) {
  const res = await api.post(endpoints.yachts.assignOwner(yachtId), {
    json: { owner_id: ownerId },
  })
  return mapYacht(res)
}

/** DELETE /admin/yachts/{yachtId}/owners/{ownerId} — remove an owner from a yacht. */
export async function removeYachtOwner(yachtId, ownerId) {
  return api.delete(endpoints.yachts.removeOwner(yachtId, ownerId))
}

// ---------------------------------------------------------------------------
// Geographies — fetched once per session and cached (they rarely change).
// ---------------------------------------------------------------------------

let geographiesCache = null

/** GET /admin/geographies/ — [{ id, name }], cached after the first call. */
export async function listGeographies() {
  if (geographiesCache) return geographiesCache
  const res = await api.get(endpoints.geographies.list)
  geographiesCache = (res ?? []).map((g) => ({ id: g.id, name: g.name }))
  return geographiesCache
}

/** Build an id → name lookup map from the cached geographies. */
export async function getGeographyMap() {
  const list = await listGeographies()
  return Object.fromEntries(list.map((g) => [g.id, g.name]))
}
