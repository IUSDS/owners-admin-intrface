/**
 * Owners service — wraps the /admin/owners endpoints and normalises the
 * backend payloads into the shape the UI components expect.
 * Reference: OwnersApp.doc/listOfOwners.md
 */
import { api } from './client.js'
import { endpoints } from './endpoints.js'

// Deterministic avatar colour from the owner id/name (theme blues).
const AVATAR_COLORS = ['#0A66C2', '#3898FF', '#033D8B', '#245EA8']
function avatarColor(seed = '') {
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]
}

function fullName(o) {
  const name = [o.first_name, o.middle_name, o.last_name].filter(Boolean).join(' ').trim()
  return name || o.username || '—'
}

/** Map a backend owner (list or detail) into the UI owner shape. */
export function mapOwner(o) {
  return {
    id: o.id,
    name: fullName(o),
    username: o.username,
    firstName: o.first_name ?? '',
    middleName: o.middle_name ?? '',
    lastName: o.last_name ?? '',
    email: o.email ?? '',
    phone: o.phone_number ?? '',
    company: o.company_name ?? '',
    yachts: o.yacht_count ?? 0,
    earningsYTD: Number(o.earnings_ytd ?? 0),
    payoutPending: Number(o.payout_pending ?? 0),
    status: (o.status ?? '').toUpperCase(),
    joined: o.joined,
    avatarColor: avatarColor(o.id || o.username || ''),
    // Detail-only fields (undefined on list rows):
    address: o.address,
    city: o.city,
    state: o.state,
    zipCode: o.zip_code,
    driversLicense: o.drivers_license,
    pictureUrl: o.profile_picture_url || null,
  }
}

function mapYacht(y) {
  return {
    id: y.yacht_id,
    name: y.yacht_name,
    make: y.make,
    year: y.year,
    length: y.length_ft,
    capacity: y.capacity,
    status: y.status,
    revenueThisMonth: Number(y.revenue_mtd ?? 0),
  }
}

function mapBooking(b) {
  return {
    id: b.booking_id,
    source: b.source,
    customer: b.customer,
    tourType: b.tour,
    date: b.date,
    bookingTotal: b.total === '' || b.total == null ? null : Number(b.total),
    status: b.status,
    yachtName: b.yacht_name,
  }
}

/** GET /admin/owners/ — paginated + searchable list. */
export async function listOwners({ page = 1, limit = 50, search, status } = {}) {
  const res = await api.get(endpoints.owners.list, {
    query: { page, limit, search, status },
  })
  return {
    total: res.total ?? 0,
    page: res.page ?? page,
    limit: res.limit ?? limit,
    owners: (res.owners ?? []).map(mapOwner),
  }
}

/** GET /admin/owners/deleted — paginated + searchable list of soft-deleted owners. */
export async function listDeletedOwners({ page = 1, limit = 50, search } = {}) {
  const res = await api.get(endpoints.owners.deleted, {
    query: { page, limit, search },
  })
  return {
    total: res.total ?? 0,
    page: res.page ?? page,
    limit: res.limit ?? limit,
    owners: (res.owners ?? []).map(mapOwner),
  }
}

/** GET /admin/owners/{id} — full owner record. */
export async function getOwner(id, { includeDeleted = false } = {}) {
  const res = await api.get(endpoints.owners.detail(id), {
    query: { include_deleted: includeDeleted },
  })
  return mapOwner(res)
}

/** GET /admin/owners/{id}/yachts */
export async function getOwnerYachts(id) {
  const res = await api.get(endpoints.owners.yachts(id))
  return {
    total: res.total ?? 0,
    yachts: (res.yachts ?? []).map(mapYacht),
  }
}

/** GET /admin/owners/{id}/bookings — paginated. */
export async function getOwnerBookings(id, { page = 1, limit = 50 } = {}) {
  const res = await api.get(endpoints.owners.bookings(id), {
    query: { page, limit },
  })
  return {
    total: res.total ?? 0,
    page: res.page ?? page,
    limit: res.limit ?? limit,
    bookings: (res.bookings ?? []).map(mapBooking),
  }
}

/** PUT /admin/owners/{id} — update details (multipart form). */
export async function updateOwner(id, fields = {}) {
  const fd = new FormData()
  Object.entries(fields).forEach(([k, v]) => {
    if (v !== undefined && v !== null) fd.append(k, v)
  })
  return api.put(endpoints.owners.update(id), { multipart: fd })
}

/** PUT /admin/owners/{id}/delete — soft-delete. */
export async function deleteOwner(id) {
  return api.put(endpoints.owners.delete(id))
}

/** PUT /admin/owners/{id}/restore */
export async function restoreOwner(id) {
  return api.put(endpoints.owners.restore(id))
}

/** PUT /admin/owners/{id}/reset-password */
export async function resetOwnerPassword(id, newPassword) {
  return api.put(endpoints.owners.resetPassword(id), {
    json: { new_password: newPassword },
  })
}
