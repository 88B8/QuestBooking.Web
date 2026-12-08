import { ArrowDown, ArrowRight, Clock3, MapPin, UsersRound } from 'lucide-react'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { usePage, useRemote } from '../api/hooks'
import type { CatalogReferences, Quest } from '../api/models'
import { Notice } from '../ui/Feedback'
import { players } from '../ui/format'
import { catalogReferences } from './references'

function QuestCard({ quest, references }: { quest: Quest; references?: CatalogReferences }) {
  const place = references?.locations.find(item => item.id === quest.locationId)
  const difficulty = references?.difficulties.find(item => item.id === quest.difficultyId)?.name
  const genres = references?.genres.filter(item => quest.genreIds.includes(item.id)).map(item => item.name)
  return (
    <article className="quest-card">
      <div className="quest-card-body">
        <p className="quest-genre">{genres?.join(' · ') || 'Квест'}</p>
        <h3><Link to={'/quests/' + quest.id}>{quest.title}</Link></h3>
        {quest.description && <p className="quest-description">{quest.description}</p>}
        {place && <p className="quest-location"><MapPin aria-hidden /> {place.city}, {place.address}</p>}
      </div>
      <div className="quest-ticket-tail">
        <div className="quest-facts">
          <span><Clock3 aria-hidden /> {quest.durationMinutes} мин</span>
          <span><UsersRound aria-hidden /> {players(quest.minPlayers, quest.maxPlayers)}</span>
          {quest.minAge > 0 && <span>{quest.minAge}+</span>}
          {difficulty && <span>{difficulty}</span>}
        </div>
        <Link className="text-link" to={'/quests/' + quest.id} aria-label={'Сеансы квеста «' + quest.title + '»'}>
          Сеансы <ArrowRight aria-hidden />
        </Link>
      </div>
    </article>
  )
}

export function CatalogPage() {
  const [search, setSearch] = useSearchParams()
  const filters = {
    city: search.get('city') ?? '',
    genreId: search.get('genreId') ?? '',
    difficultyId: search.get('difficultyId') ?? '',
  }
  const filtersKey = JSON.stringify(filters)
  const references = useRemote(catalogReferences)
  const quests = usePage<Quest>('/quests', { ...filters, limit: 9 })
  const cities = Array.from(new Map(references.data?.locations.map(place => [place.city.toLocaleLowerCase('ru'), place.city])).values())
    .sort((a, b) => a.localeCompare(b, 'ru'))
  const filtered = Boolean(filters.city || filters.genreId || filters.difficultyId)

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const next = new URLSearchParams()
    for (const [field, value] of form) if (value) next.set(field, String(value))
    if (next.toString() === search.toString()) quests.refresh()
    else setSearch(next)
    document.getElementById('catalog')?.scrollIntoView()
  }

  return (
    <main id="main">
      <section className="hero container" aria-labelledby="hero-title">
        <div className="hero-frame">
          <div className="hero-copy">
            <h1 id="hero-title">Квесты<br />в&nbsp;реальности</h1>
            <p>Выберите сюжет, соберите команду и забронируйте сеанс</p>
            <a className="button button-hero" href="#catalog">Выбрать квест <ArrowDown aria-hidden /></a>
          </div>
        </div>
      </section>
      <div className="container catalog">
        <section className="finder" aria-labelledby="finder-title">
          <h2 id="finder-title">Найти квест</h2>
          <form className="filter-form" key={filtersKey} onSubmit={apply}>
            <Filter label="Город" field="city" initial={filters.city} all="Все города"
              values={cities.map(city => ({ value: city, label: city }))} />
            <Filter label="Жанр" field="genreId" initial={filters.genreId} all="Все жанры"
              values={references.data?.genres.map(item => ({ value: item.id, label: item.name })) ?? []} />
            <Filter label="Сложность" field="difficultyId" initial={filters.difficultyId} all="Любая"
              values={references.data?.difficulties.map(item => ({ value: item.id, label: item.name })) ?? []} />
            <button type="submit" className="button button-primary">Показать <ArrowRight aria-hidden /></button>
          </form>
          {references.error && <p className="muted filter-help" role="status">
            Фильтры временно недоступны <button className="text-button" onClick={references.refresh}>Повторить</button>
          </p>}
        </section>
        <section id="catalog" className="catalog-results" aria-labelledby="catalog-title">
          <div className="section-heading">
            <h2 id="catalog-title">Каталог квестов</h2>
            {filtered && <button className="text-button" onClick={() => setSearch({})}>Сбросить фильтры</button>}
          </div>
          {quests.loading ? <Notice title="Загружаем квесты" /> : <>
            {quests.error && <Notice title="Не удалось загрузить каталог" error
              action={<button className="button button-outline" onClick={quests.items.length ? quests.loadMore : quests.refresh}>Повторить</button>}>
              {quests.error}
            </Notice>}
            {quests.items.length > 0 && <div className="quest-grid">
              {quests.items.map(quest => <QuestCard key={quest.id} quest={quest} references={references.data} />)}
            </div>}
            {quests.items.length === 0 && !quests.error && <Notice title={filtered ? 'По этим фильтрам квестов нет' : 'Каталог пока пуст'}
              action={filtered ? <button className="button button-outline" onClick={() => setSearch({})}>Сбросить фильтры</button> : undefined}>
              {filtered ? 'Попробуйте выбрать другой город, жанр или сложность' : 'Здесь появятся квесты, когда их добавят в каталог'}
            </Notice>}
            {quests.hasMore && <div className="load-more">
              <button className="button button-outline" disabled={quests.more} onClick={quests.loadMore}>
                {quests.more ? 'Загружаем…' : 'Ещё квесты'} <ArrowDown aria-hidden />
              </button>
            </div>}
          </>}
        </section>
      </div>
    </main>
  )
}

function Filter({ label, field, initial, all, values }: {
  label: string; field: string; initial: string; all: string; values: { value: string; label: string }[]
}) {
  const [value, setValue] = useState(initial)
  const id = useId()
  return <div className="filter-field">
    <label htmlFor={id}>{label}</label>
    <select id={id} name={field} value={value} onChange={event => setValue(event.target.value)}>
      <option value="">{all}</option>
      {value && !values.some(item => item.value === value) && <option value={value}>{field === 'city' ? value : 'Выбранный фильтр'}</option>}
      {values.map(item => <option value={item.value} key={item.value}>{item.label}</option>)}
    </select>
  </div>
}
