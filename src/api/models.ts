export type Page<T> = { items: T[]; nextCursor: string | null }

export type User = {
  id: string
  fullName: string
  phone: string | null
  email: string | null
  login: string | null
  role: 'client' | 'admin'
}

export type AccessToken = { accessToken: string; tokenType: 'Bearer'; expiresIn: number }

export type Named = { id: string; name: string }

export type Location = Named & {
  city: string
  address: string
  metro: string | null
  mapUrl: string | null
  contactPhone: string | null
}

export type Quest = {
  id: string
  title: string
  locationId: string
  difficultyId: string
  description: string | null
  durationMinutes: number
  minPlayers: number
  maxPlayers: number
  minAge: number
  hasActors: boolean
  isActive: boolean
  genreIds: string[]
}

export type Session = {
  id: string
  questId: string
  startsAt: string
  priceKopecks: string
  isOpen: boolean
}

export const bookingStatuses = {
  pending: 'Ожидает',
  confirmed: 'Подтверждена',
  cancelled: 'Отменена',
  completed: 'Завершена',
} as const

export type BookingStatus = keyof typeof bookingStatuses

export type Booking = {
  id: string
  sessionId: string
  userId: string
  playerCount: number
  totalPrice: string
  status: BookingStatus
  completedAt: string | null
  createdAt: string
}

export type CatalogReferences = {
  locations: Location[]
  difficulties: Named[]
  genres: Named[]
}
