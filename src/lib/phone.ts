export function phoneDigits(phone: string): string {
  return phone.replace(/\D/g, '')
}

export function hasPhone(phone: string | undefined): boolean {
  return phoneDigits(phone ?? '').length >= 7
}

export function telHref(phone: string): string {
  return `tel:${phoneDigits(phone)}`
}

export function smsHref(phone: string, body?: string): string {
  const digits = phoneDigits(phone)
  if (!body) return `sms:${digits}`
  return `sms:${digits}?&body=${encodeURIComponent(body)}`
}

export function tableReadyBody(guestName: string, venueName: string): string {
  return `Hi ${guestName}, your table at ${venueName} is ready! Please head to the host stand.`
}
