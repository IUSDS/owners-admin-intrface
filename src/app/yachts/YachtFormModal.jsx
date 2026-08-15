import { useEffect, useState } from 'react'
import Modal from '../../components/ui/Modal.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import { Input } from '../../components/ui/Input.jsx'
import { Dropdown } from '../../components/ui/Dropdown.jsx'
import { createYacht, updateYacht, listGeographies } from '../../api/yachts.js'

const STATUS_OPTIONS = [
  { value: 'available', label: 'Available' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'unavailable', label: 'Unavailable' },
]

function seedForm(yacht) {
  return {
    name: yacht?.name && yacht.name !== '—' ? yacht.name : '',
    capacity: yacht?.capacity ?? '',
    sizeFeet: yacht?.sizeFeet ?? '',
    geographyId: yacht?.geographyId ?? '',
    make: yacht?.make ?? '',
    year: yacht?.year ?? '',
    status: yacht?.status ? yacht.status.toLowerCase() : 'available',
  }
}

/**
 * Create (yacht == null) or edit (yacht set) a yacht.
 * Mount conditionally: {open && <YachtFormModal … />}
 */
export default function YachtFormModal({ yacht = null, onClose, onSaved }) {
  const isEdit = Boolean(yacht)
  const [form, setForm] = useState(() => seedForm(yacht))
  const [geos, setGeos] = useState([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    listGeographies()
      .then((list) => {
        if (alive) setGeos(list)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const name = form.name.trim()
    const capacity = Number(form.capacity)
    const sizeFeet = Number(form.sizeFeet)
    if (!name) return setError('Yacht name is required.')
    if (!capacity || capacity <= 0) return setError('Capacity must be a positive number.')
    if (!sizeFeet || sizeFeet <= 0) return setError('Size (ft) must be a positive number.')

    const payload = {
      name,
      capacity,
      sizeFeet,
      geographyId: form.geographyId || null,
      make: form.make.trim(),
      year: form.year ? Number(form.year) : null,
      status: form.status,
    }

    setSaving(true)
    setError('')
    try {
      const saved = isEdit ? await updateYacht(yacht.id, payload) : await createYacht(payload)
      onSaved?.(saved)
      onClose()
    } catch (err) {
      setError(err?.message || `Failed to ${isEdit ? 'update' : 'create'} yacht.`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open onClose={onClose} title={isEdit ? `Edit ${yacht.name}` : 'Add yacht'} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-status-offline/10 text-status-offline text-sm">
            <Icon name="warning" size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <Input
          label="Yacht name *"
          placeholder="e.g. Andiamo"
          value={form.name}
          onChange={(e) => set('name', e.target.value)}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Capacity *"
            type="number"
            min="1"
            placeholder="13"
            value={form.capacity}
            onChange={(e) => set('capacity', e.target.value)}
          />
          <Input
            label="Size (ft) *"
            type="number"
            min="1"
            placeholder="58"
            value={form.sizeFeet}
            onChange={(e) => set('sizeFeet', e.target.value)}
          />
          <Input
            label="Year"
            type="number"
            min="1900"
            max="2100"
            placeholder="2021"
            value={form.year}
            onChange={(e) => set('year', e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Make"
            placeholder="e.g. Fountaine Pajot"
            value={form.make}
            onChange={(e) => set('make', e.target.value)}
          />
          <Dropdown
            label="Status"
            value={form.status}
            onChange={(v) => set('status', v)}
            options={STATUS_OPTIONS}
          />
        </div>

        <Dropdown
          label="Geography"
          value={form.geographyId}
          onChange={(v) => set('geographyId', v)}
          placeholder={geos.length ? 'Select a geography…' : 'Loading geographies…'}
          options={geos.map((g) => ({ value: g.id, label: g.name }))}
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving && <Icon name="refresh" size={16} className="animate-spin" />}
            {isEdit ? 'Save changes' : 'Create yacht'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
