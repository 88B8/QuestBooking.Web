const number = new Intl.NumberFormat('ru-RU')
const date = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
const day = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', weekday: 'long' })
const shortDay = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' })
const hours = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' })

export function money(kopecks: string) {
  const amount = BigInt(kopecks)
  const fraction = amount % 100n
  return number.format(amount / 100n) + (fraction ? ',' + String(fraction).padStart(2, '0') : '') + ' ₽'
}

export function priceInput(kopecks: string) {
  const amount = BigInt(kopecks)
  return String(amount / 100n) + ',' + String(amount % 100n).padStart(2, '0')
}

export function priceToKopecks(value: string) {
  const input = value.trim().match(/^(\d+)(?:[.,](\d{1,2}))?$/)
  if (!input) throw new Error('Укажите цену в рублях, например 2500 или 2500,50')
  const amount = BigInt(input[1]) * 100n + BigInt((input[2] ?? '').padEnd(2, '0'))
  if (amount > 9223372036854775807n) throw new Error('Цена превышает допустимое значение')
  return String(amount)
}

export const localDate = (value: string) => date.format(new Date(value))
export const localDay = (value: string | Date) => day.format(new Date(value))
export const localTime = (value: string) => hours.format(new Date(value))
export const compactDay = (value: Date) => shortDay.format(value)

export function dateInput(value: string) {
  if (!value) return ''
  const parsed = new Date(value)
  const local = new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

export function plusDays(value: Date, count: number) {
  const result = new Date(value)
  result.setDate(result.getDate() + count)
  return result
}

export function localMidnight() {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  return now
}

export function players(min: number, max: number) {
  return (min === max ? String(min) : min + '–' + max) + ' чел.'
}
