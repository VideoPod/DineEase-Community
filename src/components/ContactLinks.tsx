import { hasPhone, smsHref, telHref } from '../lib/phone'

export function ContactLinks({
  phone,
  smsBody,
  smsLabel = 'Text',
  onText,
}: {
  phone: string
  smsBody?: string
  smsLabel?: string
  onText?: () => void
}) {
  if (!hasPhone(phone)) return null
  return (
    <>
      <a
        href={smsHref(phone, smsBody)}
        onClick={() => onText?.()}
        className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold"
      >
        {smsLabel}
      </a>
      <a href={telHref(phone)} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold">
        Call
      </a>
    </>
  )
}
