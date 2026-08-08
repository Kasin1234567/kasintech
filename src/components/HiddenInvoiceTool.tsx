import { useEffect, useMemo, useRef, useState } from 'react'
import { allPriceItems, businessName, homeVisitFee, priceCategories, type PriceItem } from '@/data/pricing'

interface HiddenInvoiceToolProps {
  open: boolean
  onClose: () => void
}

type TabKey = 'checklist' | 'misc' | 'notes' | 'invoice'

type InvoiceStatus = 'pending' | 'paid'

interface Selection {
  checked: boolean
  qty: number
  partsCost: number
}

interface MiscItem {
  id: number
  label: string
  amount: string
}

const money = (n: number) => `$${n.toFixed(2)}`

function lineTotal(item: PriceItem, sel: Selection): number {
  const labor = item.amount * (sel.qty || 0)
  const parts = item.parts ? sel.partsCost || 0 : 0
  return labor + parts
}

const TABS: { key: TabKey; label: string }[] = [
  { key: 'checklist', label: 'Checklist' },
  { key: 'misc', label: 'Misc' },
  { key: 'notes', label: 'Notepad' },
  { key: 'invoice', label: 'Invoice' },
]

// All checklist groups: the service categories plus a "Fees" group for the
// home visit fee.
const checklistGroups = [
  ...priceCategories.map((c) => ({ key: c.key, title: c.title, items: c.items })),
  { key: 'fees', title: 'Fees', items: [homeVisitFee] },
]

export function HiddenInvoiceTool({ open, onClose }: HiddenInvoiceToolProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('checklist')
  const [selections, setSelections] = useState<Record<string, Selection>>({})
  const [miscItems, setMiscItems] = useState<MiscItem[]>([])
  const [notes, setNotes] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [invoiceDate, setInvoiceDate] = useState('')
  const [invoiceNumber, setInvoiceNumber] = useState('')
  const [invoiceStatus, setInvoiceStatus] = useState<InvoiceStatus>('pending')
  const miscIdRef = useRef(1)

  // Close on Escape + lock background scroll while open.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [open, onClose])

  // Default the invoice date to today (client-only to avoid SSR mismatch).
  useEffect(() => {
    if (open && !invoiceDate) {
      setInvoiceDate(new Date().toLocaleDateString())
    }
  }, [open, invoiceDate])

  const getSel = (id: string): Selection => selections[id] ?? { checked: false, qty: 1, partsCost: 0 }

  const toggle = (id: string) => {
    setSelections((prev) => {
      const cur = prev[id] ?? { checked: false, qty: 1, partsCost: 0 }
      return { ...prev, [id]: { ...cur, checked: !cur.checked } }
    })
  }

  const updateSel = (id: string, patch: Partial<Selection>) => {
    setSelections((prev) => {
      const cur = prev[id] ?? { checked: true, qty: 1, partsCost: 0 }
      return { ...prev, [id]: { ...cur, ...patch } }
    })
  }

  const addMisc = () => {
    setMiscItems((prev) => [...prev, { id: miscIdRef.current++, label: '', amount: '' }])
  }
  const updateMisc = (id: number, patch: Partial<MiscItem>) => {
    setMiscItems((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)))
  }
  const removeMisc = (id: number) => setMiscItems((prev) => prev.filter((m) => m.id !== id))

  const resetAll = () => {
    setSelections({})
    setMiscItems([])
    setNotes('')
    setCustomerName('')
    setInvoiceNumber('')
    setInvoiceStatus('pending')
    setInvoiceDate(new Date().toLocaleDateString())
  }

  // Derived invoice lines.
  const checkedLines = useMemo(
    () =>
      allPriceItems
        .filter((item) => selections[item.id]?.checked)
        .map((item) => {
          const sel = getSel(item.id)
          return { item, sel, total: lineTotal(item, sel) }
        }),
    [selections],
  )

  const miscLines = useMemo(
    () =>
      miscItems
        .map((m) => ({ ...m, value: parseFloat(m.amount) || 0 }))
        .filter((m) => m.label.trim() !== '' || m.value !== 0),
    [miscItems],
  )

  const servicesTotal = checkedLines.reduce((sum, l) => sum + l.total, 0)
  const miscTotal = miscLines.reduce((sum, l) => sum + l.value, 0)
  const grandTotal = servicesTotal + miscTotal

  return (
    <div
      className={`${open ? 'flex' : 'hidden'} fixed inset-0 z-[100] items-center justify-center p-4 bg-black/80 backdrop-blur-sm`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-neutral-950 border border-white/10 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <div className="text-white font-semibold text-lg tracking-tight">Invoice Tool</div>
            <div className="text-gray-500 text-xs">Internal — not saved. Refreshing clears everything.</div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={resetAll}
              className="text-gray-400 hover:text-white text-xs px-3 py-1.5 rounded-full border border-white/10 hover:border-white/30 transition-colors"
            >
              Reset
            </button>
            <button
              onClick={onClose}
              aria-label="Close"
              className="text-gray-400 hover:text-white p-1.5 rounded-full hover:bg-white/10 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 px-4 pt-3 border-b border-white/10">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === tab.key
                  ? 'text-blue-400 border-b-2 border-blue-500 -mb-px'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {tab.label}
              {tab.key === 'checklist' && checkedLines.length > 0 && (
                <span className="ml-2 inline-flex items-center justify-center text-xs bg-blue-600 text-white rounded-full px-1.5">
                  {checkedLines.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'checklist' && (
            <ChecklistTab groups={checklistGroups} getSel={getSel} toggle={toggle} updateSel={updateSel} />
          )}

          {activeTab === 'misc' && (
            <MiscTab items={miscItems} addMisc={addMisc} updateMisc={updateMisc} removeMisc={removeMisc} />
          )}

          {activeTab === 'notes' && (
            <div>
              <p className="text-gray-400 text-sm mb-3">
                Scratch pad for the job. Not saved — copy anything you want to keep before closing.
              </p>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes, parts ordered, follow-ups, customer requests…"
                className="w-full h-72 rounded-xl bg-white/5 border border-white/10 p-4 text-sm text-white placeholder-gray-600 focus:border-blue-500/60 focus:outline-none resize-none"
              />
            </div>
          )}

          {activeTab === 'invoice' && (
            <InvoiceTab
              checkedLines={checkedLines}
              miscLines={miscLines}
              servicesTotal={servicesTotal}
              miscTotal={miscTotal}
              grandTotal={grandTotal}
              customerName={customerName}
              setCustomerName={setCustomerName}
              invoiceDate={invoiceDate}
              setInvoiceDate={setInvoiceDate}
              invoiceNumber={invoiceNumber}
              setInvoiceNumber={setInvoiceNumber}
              invoiceStatus={invoiceStatus}
              setInvoiceStatus={setInvoiceStatus}
            />
          )}
        </div>

        {/* Running total footer */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-white/10 bg-white/[0.03]">
          <span className="text-gray-400 text-sm">
            {checkedLines.length} service{checkedLines.length === 1 ? '' : 's'}
            {miscLines.length > 0 && ` · ${miscLines.length} misc`}
          </span>
          <span className="text-white font-semibold tabular-nums">
            Total: <span className="text-blue-400">{money(grandTotal)}</span>
          </span>
        </div>
      </div>
    </div>
  )
}

function ChecklistTab({
  groups,
  getSel,
  toggle,
  updateSel,
}: {
  groups: { key: string; title: string; items: PriceItem[] }[]
  getSel: (id: string) => Selection
  toggle: (id: string) => void
  updateSel: (id: string, patch: Partial<Selection>) => void
}) {
  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <div key={group.key}>
          <h3 className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2">{group.title}</h3>
          <div className="rounded-xl border border-white/10 divide-y divide-white/5 overflow-hidden">
            {group.items.map((item) => {
              const sel = getSel(item.id)
              return (
                <div key={item.id} className={`p-3 ${sel.checked ? 'bg-blue-600/10' : 'bg-white/[0.02]'}`}>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sel.checked}
                      onChange={() => toggle(item.id)}
                      className="w-4 h-4 accent-blue-600 shrink-0"
                    />
                    <span className="flex-1 text-sm text-white">{item.label}</span>
                    <span className="text-blue-400 text-sm font-medium tabular-nums whitespace-nowrap">
                      {item.priceDisplay}
                    </span>
                  </label>

                  {sel.checked && (
                    <div className="flex flex-wrap items-center gap-4 mt-3 pl-7">
                      <label className="flex items-center gap-2 text-xs text-gray-400">
                        {item.unit === 'hour' ? 'Hours' : 'Qty'}
                        <input
                          type="number"
                          min={0}
                          step={item.unit === 'hour' ? 0.25 : 1}
                          value={sel.qty}
                          onChange={(e) => updateSel(item.id, { qty: parseFloat(e.target.value) || 0 })}
                          className="w-20 rounded-md bg-white/10 border border-white/10 px-2 py-1 text-white text-sm focus:border-blue-500/60 focus:outline-none"
                        />
                      </label>
                      {item.parts && (
                        <label className="flex items-center gap-2 text-xs text-gray-400">
                          Parts $
                          <input
                            type="number"
                            min={0}
                            step={0.01}
                            value={sel.partsCost || ''}
                            placeholder="0.00"
                            onChange={(e) => updateSel(item.id, { partsCost: parseFloat(e.target.value) || 0 })}
                            className="w-24 rounded-md bg-white/10 border border-white/10 px-2 py-1 text-white text-sm focus:border-blue-500/60 focus:outline-none"
                          />
                        </label>
                      )}
                      <span className="ml-auto text-sm text-white font-medium tabular-nums">
                        = {money(lineTotal(item, sel))}
                      </span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

function MiscTab({
  items,
  addMisc,
  updateMisc,
  removeMisc,
}: {
  items: MiscItem[]
  addMisc: () => void
  updateMisc: (id: number, patch: Partial<MiscItem>) => void
  removeMisc: (id: number) => void
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <p className="text-gray-400 text-sm">Custom charges not on the standard price list.</p>
        <button
          onClick={addMisc}
          className="inline-flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add charge
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 p-8 text-center text-gray-500 text-sm">
          No miscellaneous charges yet. Add one above.
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((m) => (
            <div key={m.id} className="flex items-center gap-2">
              <input
                type="text"
                value={m.label}
                onChange={(e) => updateMisc(m.id, { label: e.target.value })}
                placeholder="Description (e.g. New power cable)"
                className="flex-1 rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-blue-500/60 focus:outline-none"
              />
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">$</span>
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={m.amount}
                  onChange={(e) => updateMisc(m.id, { amount: e.target.value })}
                  placeholder="0.00"
                  className="w-28 rounded-lg bg-white/5 border border-white/10 pl-6 pr-3 py-2 text-sm text-white placeholder-gray-600 focus:border-blue-500/60 focus:outline-none tabular-nums"
                />
              </div>
              <button
                onClick={() => removeMisc(m.id)}
                aria-label="Remove charge"
                className="text-gray-500 hover:text-red-400 p-2 rounded-lg hover:bg-white/5 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function InvoiceTab({
  checkedLines,
  miscLines,
  servicesTotal,
  miscTotal,
  grandTotal,
  customerName,
  setCustomerName,
  invoiceDate,
  setInvoiceDate,
  invoiceNumber,
  setInvoiceNumber,
  invoiceStatus,
  setInvoiceStatus,
}: {
  checkedLines: { item: PriceItem; sel: Selection; total: number }[]
  miscLines: { id: number; label: string; value: number }[]
  servicesTotal: number
  miscTotal: number
  grandTotal: number
  customerName: string
  setCustomerName: (v: string) => void
  invoiceDate: string
  setInvoiceDate: (v: string) => void
  invoiceNumber: string
  setInvoiceNumber: (v: string) => void
  invoiceStatus: InvoiceStatus
  setInvoiceStatus: (v: InvoiceStatus) => void
}) {
  const isEmpty = checkedLines.length === 0 && miscLines.length === 0

  return (
    <div>
      {/* Editable details */}
      <div className="grid sm:grid-cols-3 gap-3 mb-4">
        <label className="flex flex-col gap-1 text-xs text-gray-400">
          Customer
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Name"
            className="rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-blue-500/60 focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-gray-400">
          Date
          <input
            type="text"
            value={invoiceDate}
            onChange={(e) => setInvoiceDate(e.target.value)}
            className="rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm text-white focus:border-blue-500/60 focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-gray-400">
          Invoice #
          <input
            type="text"
            value={invoiceNumber}
            onChange={(e) => setInvoiceNumber(e.target.value)}
            placeholder="Optional"
            className="rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-blue-500/60 focus:outline-none"
          />
        </label>
      </div>

      {/* Payment status */}
      <div className="flex items-center gap-3 mb-4">
        <span className="text-xs text-gray-400">Status</span>
        <div className="inline-flex rounded-full border border-white/10 p-0.5">
          {(['pending', 'paid'] as InvoiceStatus[]).map((status) => (
            <button
              key={status}
              onClick={() => setInvoiceStatus(status)}
              className={`px-4 py-1.5 text-xs font-medium rounded-full capitalize transition-colors ${
                invoiceStatus === status
                  ? status === 'paid'
                    ? 'bg-green-600 text-white'
                    : 'bg-amber-500 text-black'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <p className="text-gray-500 text-xs mb-3">📸 Screenshot the white card below to send to your customer.</p>

      {/* Screenshot-ready invoice card */}
      <div className="rounded-xl bg-white text-gray-900 p-6 shadow-lg">
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="text-xl font-bold tracking-tight">{businessName}</div>
            <div className="text-gray-500 text-xs">Local in-home tech support</div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold tracking-widest text-gray-800">INVOICE</div>
            <div className="text-gray-500 text-xs mt-1">{invoiceDate}</div>
            {invoiceNumber && <div className="text-gray-500 text-xs">#{invoiceNumber}</div>}
            <span
              className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                invoiceStatus === 'paid'
                  ? 'bg-green-100 text-green-700 border border-green-300'
                  : 'bg-amber-100 text-amber-700 border border-amber-300'
              }`}
            >
              {invoiceStatus}
            </span>
          </div>
        </div>

        {customerName && (
          <div className="mb-4 text-sm">
            <span className="text-gray-400 uppercase text-xs tracking-wider">Bill to</span>
            <div className="font-medium">{customerName}</div>
          </div>
        )}

        {isEmpty ? (
          <div className="py-10 text-center text-gray-400 text-sm">
            Nothing added yet. Check items on the Checklist or Misc tabs.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500 text-xs uppercase tracking-wider">
                <th className="text-left font-medium py-2">Description</th>
                <th className="text-right font-medium py-2 w-16">Qty</th>
                <th className="text-right font-medium py-2 w-20">Rate</th>
                <th className="text-right font-medium py-2 w-24">Amount</th>
              </tr>
            </thead>
            <tbody>
              {checkedLines.map(({ item, sel, total }) => (
                <tr key={item.id} className="border-b border-gray-100">
                  <td className="py-2">
                    {item.label}
                    {item.parts && sel.partsCost > 0 && (
                      <span className="text-gray-400 text-xs"> (incl. {money(sel.partsCost)} parts)</span>
                    )}
                  </td>
                  <td className="text-right py-2 tabular-nums">{sel.qty}</td>
                  <td className="text-right py-2 tabular-nums">
                    {money(item.amount)}
                    {item.unit === 'hour' && <span className="text-gray-400">/hr</span>}
                  </td>
                  <td className="text-right py-2 tabular-nums font-medium">{money(total)}</td>
                </tr>
              ))}
              {miscLines.map((m) => (
                <tr key={`misc-${m.id}`} className="border-b border-gray-100">
                  <td className="py-2">{m.label || 'Misc charge'}</td>
                  <td className="text-right py-2 tabular-nums">1</td>
                  <td className="text-right py-2 tabular-nums">{money(m.value)}</td>
                  <td className="text-right py-2 tabular-nums font-medium">{money(m.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {!isEmpty && (
          <div className="mt-4 flex flex-col items-end gap-1 text-sm">
            {miscTotal > 0 && (
              <>
                <div className="flex justify-between w-48 text-gray-500">
                  <span>Services</span>
                  <span className="tabular-nums">{money(servicesTotal)}</span>
                </div>
                <div className="flex justify-between w-48 text-gray-500">
                  <span>Misc</span>
                  <span className="tabular-nums">{money(miscTotal)}</span>
                </div>
              </>
            )}
            <div className="flex justify-between w-48 border-t border-gray-300 pt-2 mt-1 text-base font-bold">
              <span>Total</span>
              <span className="tabular-nums">{money(grandTotal)}</span>
            </div>
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-gray-200 text-center text-gray-400 text-xs">
          Thank you for supporting local! · {businessName}
        </div>
      </div>
    </div>
  )
}
