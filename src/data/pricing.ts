// Shared price catalog for Kasin Tech.
//
// This is the single source of truth for service pricing. It is consumed by
// both the public Services page (`routes/services.tsx`) and the internal
// invoice tool (`components/HiddenInvoiceTool.tsx`), so the prices a customer
// sees always match the prices the calculator uses.

export type PriceUnit = 'flat' | 'hour'

export interface PriceItem {
  /** Stable id used as a key in the calculator's selection state. */
  id: string
  label: string
  /** Numeric base amount in dollars (per unit/hour). */
  amount: number
  /** 'flat' = per job, 'hour' = per hour. */
  unit: PriceUnit
  /** When true, the job has additional parts cost on top of labor. */
  parts?: boolean
  /** Human-readable price exactly as shown on the marketing site. */
  priceDisplay: string
  /** Optional clarifying note. */
  note?: string
}

export interface PriceCategory {
  key: string
  title: string
  description: string
  items: PriceItem[]
}

export const businessName = 'Kasin Tech'

export const priceCategories: PriceCategory[] = [
  {
    key: 'diagnostics',
    title: 'Diagnostics & Support',
    description:
      "Not sure what's wrong? We figure it out, explain it in plain language, and let you decide what to do next — no pressure.",
    items: [
      {
        id: 'diagnostics-checkup',
        label: 'Diagnostics / Checkup',
        amount: 15,
        unit: 'flat',
        priceDisplay: '$15',
        note: 'Waived with a Google review',
      },
      { id: 'general-troubleshooting', label: 'General Troubleshooting', amount: 25, unit: 'hour', priceDisplay: '$25/hr' },
      { id: 'remote-support', label: 'Remote Support', amount: 25, unit: 'hour', priceDisplay: '$25/hr' },
    ],
  },
  {
    key: 'device-setup',
    title: 'Device Setup',
    description:
      'New phone, tablet, or computer? We get it set up the right way and move your stuff over so nothing important gets left behind.',
    items: [
      { id: 'new-computer-setup', label: 'New Computer Setup', amount: 35, unit: 'flat', priceDisplay: '$35' },
      { id: 'phone-tablet-setup', label: 'Phone / Tablet Setup', amount: 25, unit: 'flat', priceDisplay: '$25' },
      { id: 'data-transfer-phone', label: 'Data Transfer (Phone to Phone)', amount: 25, unit: 'flat', priceDisplay: '$25' },
      { id: 'data-transfer-pc', label: 'Data Transfer (PC to PC)', amount: 30, unit: 'flat', priceDisplay: '$30' },
    ],
  },
  {
    key: 'software',
    title: 'Software Services',
    description:
      "Slow PC? Pop-ups? Forgotten password? We'll clean it up, tune it up, and get you back to a smooth running machine.",
    items: [
      { id: 'virus-removal', label: 'Virus / Malware Removal', amount: 40, unit: 'flat', priceDisplay: '$40' },
      { id: 'windows-tuneup', label: 'Windows Tune-Up', amount: 30, unit: 'flat', priceDisplay: '$30' },
      { id: 'os-reinstall', label: 'OS Reinstall (Windows)', amount: 40, unit: 'flat', priceDisplay: '$40' },
      { id: 'driver-updates', label: 'Driver Updates', amount: 20, unit: 'flat', priceDisplay: '$20' },
    ],
  },
  {
    key: 'hardware',
    title: 'Hardware Services',
    description:
      'Need more memory, a faster drive, or a dust-free machine? We handle the upgrades and the cleanup so your computer keeps up with you.',
    items: [
      { id: 'ram-install', label: 'RAM Installation', amount: 20, unit: 'flat', parts: true, priceDisplay: '$20 + parts' },
      { id: 'ssd-install', label: 'SSD Installation', amount: 25, unit: 'flat', parts: true, priceDisplay: '$25 + parts' },
      { id: 'hardware-upgrade', label: 'Hardware Upgrade Help', amount: 20, unit: 'flat', priceDisplay: '$20' },
      { id: 'pc-cleaning', label: 'PC Cleaning (Inside)', amount: 30, unit: 'flat', priceDisplay: '$30' },
    ],
  },
  {
    key: 'password',
    title: 'Password & Account Help',
    description:
      'Locked out, forgot a password, or worried someone got into your account? We help you get back in and lock things down safely.',
    items: [
      { id: 'password-reset', label: 'Password Reset / Recovery', amount: 20, unit: 'flat', priceDisplay: '$20' },
      { id: 'account-recovery', label: 'Account Recovery & Security', amount: 25, unit: 'flat', priceDisplay: '$25' },
      { id: 'password-manager-setup', label: 'Password Manager Setup', amount: 30, unit: 'flat', priceDisplay: '$30' },
    ],
  },
  {
    key: 'network',
    title: 'Network & Home Tech',
    description:
      "Wi-Fi dropping out, printer won't connect, new streaming stick on the TV? We get all your home tech talking to each other.",
    items: [
      { id: 'wifi-setup', label: 'Wi-Fi Setup / Troubleshooting', amount: 35, unit: 'flat', priceDisplay: '$35' },
      { id: 'printer-setup', label: 'Printer Setup', amount: 25, unit: 'flat', priceDisplay: '$25' },
      { id: 'tv-streaming-setup', label: 'Smart TV / Streaming Setup', amount: 25, unit: 'flat', priceDisplay: '$25' },
    ],
  },
]

export const homeVisitFee: PriceItem = {
  id: 'home-visit-fee',
  label: 'Home Visit Fee',
  amount: 15,
  unit: 'flat',
  priceDisplay: '$15',
  note: 'Waived with a Google review',
}

/** Flat list of every billable item, including the home visit fee. */
export const allPriceItems: PriceItem[] = [
  ...priceCategories.flatMap((category) => category.items),
  homeVisitFee,
]
