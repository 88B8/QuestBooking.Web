import type { Location, Named, Quest, Session } from '../api/models'
import { dateInput, priceInput, priceToKopecks } from '../ui/format'

export const resources = {
  quests: { label: 'Квесты', create: 'Добавить квест', edit: 'Редактировать квест' },
  sessions: { label: 'Сеансы', create: 'Добавить сеанс', edit: 'Редактировать сеанс' },
  locations: { label: 'Локации', create: 'Добавить локацию', edit: 'Редактировать локацию' },
  difficulties: { label: 'Сложности', create: 'Добавить сложность', edit: 'Редактировать сложность' },
  genres: { label: 'Жанры', create: 'Добавить жанр', edit: 'Редактировать жанр' },
} as const

export type Resource = keyof typeof resources
export type Entry = Location | Named | Quest | Session
export type References = { locations: Location[]; difficulties: Named[]; genres: Named[]; quests: Quest[] }

export function isResource(value: string): value is Resource {
  return Object.hasOwn(resources, value)
}

type Option = { id: string; label: string }
export type Field = {
  key: string
  label: string
  type?: 'text' | 'number' | 'url' | 'tel' | 'datetime-local' | 'textarea' | 'check' | 'select' | 'choices'
  value?: string | number | boolean | string[] | null
  required?: boolean
  max?: number
  min?: number
  options?: Option[]
}

const options = (values: Named[]): Option[] => values.map(value => ({ id: value.id, label: value.name }))
const textInput = (key: string, label: string, value: string | null | undefined, max: number, required = false): Field =>
  ({ key, label, value, max, required })

export function fieldsFor(resource: Resource, entry: Entry | null, refs: References): Field[] {
  switch (resource) {
    case 'quests': {
      const row = entry as Quest | null
      return [
        textInput('title', 'Название', row?.title, 200, true),
        { key: 'description', label: 'Описание', type: 'textarea', value: row?.description, max: 8000 },
        { key: 'locationId', label: 'Локация', type: 'select', required: true, options: options(refs.locations), value: row?.locationId },
        { key: 'difficultyId', label: 'Сложность', type: 'select', required: true, options: options(refs.difficulties), value: row?.difficultyId },
        { key: 'genreIds', label: 'Жанры', type: 'choices', options: options(refs.genres), value: row?.genreIds },
        { key: 'durationMinutes', label: 'Длительность, мин', type: 'number', required: true, min: 1, value: row?.durationMinutes ?? 60 },
        { key: 'minPlayers', label: 'Минимум игроков', type: 'number', required: true, min: 1, value: row?.minPlayers ?? 2 },
        { key: 'maxPlayers', label: 'Максимум игроков', type: 'number', required: true, min: 1, value: row?.maxPlayers ?? 6 },
        { key: 'minAge', label: 'Минимальный возраст', type: 'number', required: true, min: 0, value: row?.minAge ?? 0 },
        { key: 'hasActors', label: 'С актёрами', type: 'check', value: row?.hasActors ?? false },
        { key: 'isActive', label: 'Показывать в каталоге', type: 'check', value: row?.isActive ?? true },
      ]
    }
    case 'sessions': {
      const row = entry as Session | null
      return [
        ...(!row ? [
          { key: 'questId', label: 'Квест', type: 'select', required: true, options: refs.quests.map(quest => ({ id: quest.id, label: quest.title })) },
          { key: 'startsAt', label: 'Начало по времени устройства', type: 'datetime-local', required: true,
            value: dateInput(new Date(Date.now() + 3600000).toISOString()) },
        ] satisfies Field[] : []),
        { key: 'priceKopecks', label: 'Цена за команду, ₽', required: true, value: row ? priceInput(row.priceKopecks) : '' },
        { key: 'isOpen', label: 'Открыт для брони', type: 'check', value: row?.isOpen ?? true },
      ]
    }
    case 'locations': {
      const row = entry as Location | null
      return [
        textInput('name', 'Название', row?.name, 200, true),
        textInput('city', 'Город', row?.city, 200, true),
        textInput('address', 'Адрес', row?.address, 500, true),
        textInput('metro', 'Метро', row?.metro, 200),
        { ...textInput('mapUrl', 'HTTPS-ссылка на карту', row?.mapUrl, 2048), type: 'url' },
        { ...textInput('contactPhone', 'Телефон', row?.contactPhone, 40), type: 'tel' },
      ]
    }
    default:
      return [textInput('name', 'Название', (entry as Named | null)?.name, 200, true)]
  }
}

export function payload(resource: Resource, form: FormData, editing: boolean): object {
  const text = (key: string) => String(form.get(key) ?? '').trim()
  const optional = (key: string) => text(key) || null
  const integer = (key: string) => Number(text(key))
  switch (resource) {
    case 'quests': {
      const minPlayers = integer('minPlayers')
      const maxPlayers = integer('maxPlayers')
      if (maxPlayers < minPlayers) throw new Error('Максимум игроков должен быть не меньше минимума')
      return {
        title: text('title'), description: optional('description'),
        locationId: text('locationId'), difficultyId: text('difficultyId'), genreIds: form.getAll('genreIds'),
        durationMinutes: integer('durationMinutes'), minPlayers, maxPlayers, minAge: integer('minAge'),
        hasActors: form.has('hasActors'), isActive: form.has('isActive'),
      }
    }
    case 'sessions': {
      const priceKopecks = priceToKopecks(text('priceKopecks'))
      const isOpen = form.has('isOpen')
      if (editing) return { priceKopecks, isOpen }
      const date = new Date(text('startsAt'))
      if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) throw new Error('Выберите будущее время сеанса')
      return { priceKopecks, isOpen, questId: text('questId'), startsAt: date.toISOString() }
    }
    case 'locations':
      return {
        name: text('name'), city: text('city'), address: text('address'), metro: optional('metro'),
        mapUrl: optional('mapUrl'), contactPhone: optional('contactPhone'),
      }
    default:
      return { name: text('name') }
  }
}
