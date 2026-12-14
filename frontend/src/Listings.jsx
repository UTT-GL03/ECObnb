import { useState, useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router'
import { DB } from './database'

const CITIES = ['Bordeaux', 'Lille', 'Lyon', 'Marseille', 'Nantes', 'Paris', 'Strasbourg', 'Troyes']
const TYPES = ['Appartement', 'Maison', 'Studio', 'Chambre chez l’habitant']
const MAX_PRICES = [50, 100, 150, 200]
const CAPACITIES = [2, 4, 6, 8]
const LIMIT = 25


function findListings({ city, maxPrice, minCapacity, type }, bookmark) {
  const everywhere = city === 'Toutes'
  return fetch(`${DB}/_find`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      selector: {
        ...(!everywhere && { city }),
        transit_distance: { $gt: null },
        ...(maxPrice && { price: { $lte: maxPrice } }),
        ...(minCapacity && { capacity: { $gte: minCapacity } }),
        ...(type && { type })
      },
      sort: everywhere ? [{ transit_distance: 'asc' }] : [{ city: 'asc' }, { transit_distance: 'asc' }],
      fields: ['_id', 'city', 'type', 'title', 'host', 'price', 'capacity', 'rating', 'transit_distance'],
      limit: LIMIT,
      bookmark
    })
  }).then(r => r.json())
}

function Stars({ rating }) {
  const full = Math.round(rating)
  return (
    <span className="stars">
      {'★'.repeat(full)}{'☆'.repeat(5 - full)}
      <span className="rating-num">{rating.toFixed(1)}</span>
    </span>
  )
}

function TransitBadge({ meters }) {
  const cls = meters <= 300 ? 'transit-green' : meters <= 700 ? 'transit-orange' : 'transit-red'
  return <span className={`transit-badge ${cls}`}>{meters} m</span>
}

function ListingCard({ _id, city, type, title, host, price, capacity, rating, transit_distance }) {
  return (
    <article className="listing-card">
      <header>
        <span className="tag">{type}</span>
        <span className="city-label">{city}</span>
      </header>
      <Link to={`/${_id}`}><h3>{title}</h3></Link>
      <p className="capacity">{host} · {capacity} pers.</p>
      <footer>
        <span className="price">{price} €<small>/nuit</small></span>
        <Stars rating={rating} />
        <TransitBadge meters={transit_distance} />
      </footer>
    </article>
  )
}

function Listings() {
  // Les critères de recherche sont conservés dans l'URL (ex. /?ville=Lyon&prix=100),
  // ce qui permet de les retrouver au retour d'un logement et de partager une recherche.
  const [params, setParams] = useSearchParams()
  const filters = {
    city: CITIES.includes(params.get('ville')) ? params.get('ville') : 'Toutes',
    maxPrice: Number(params.get('prix')) || undefined,
    minCapacity: Number(params.get('personnes')) || undefined,
    type: TYPES.includes(params.get('type')) ? params.get('type') : undefined
  }
  const query = JSON.stringify(filters)

  const [listings, setListings] = useState([])
  const [bookmark, setBookmark] = useState()
  const [hasMore, setHasMore] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const currentQuery = useRef(query)

  function load(from) {
    findListings(filters, from).then(data => {
      if (currentQuery.current !== query) return
      setLoaded(true)
      setListings(previous => from ? [...previous, ...data.docs] : data.docs)
      setBookmark(data.bookmark)
      setHasMore(data.docs.length === LIMIT)
    })
  }

  useEffect(() => {
    currentQuery.current = query
    setLoaded(false)
    setHasMore(false)
    load()
  }, [query])

  function loadMore() {
    setHasMore(false)
    load(bookmark)
  }

  function setFilter(name, value) {
    setParams(previous => {
      const next = new URLSearchParams(previous)
      if (value) next.set(name, value)
      else next.delete(name)
      return next
    }, { replace: true })
  }

  return (
    <main className="container">
      <h2>Logements disponibles <small>({listings.length} affichés, les plus proches des transports)</small></h2>
      <div className="city-filters">
        {['Toutes', ...CITIES].map(c => (
          <button key={c} className={filters.city === c ? 'active' : ''}
            onClick={() => setFilter('ville', c === 'Toutes' ? '' : c)}>
            {c}
          </button>
        ))}
      </div>
      <div className="criteria-filters">
        <select aria-label="Prix maximum" value={filters.maxPrice || ''}
          onChange={e => setFilter('prix', e.target.value)}>
          <option value="">Tous les prix</option>
          {MAX_PRICES.map(p => <option key={p} value={p}>Jusqu'à {p} €/nuit</option>)}
        </select>
        <select aria-label="Nombre de personnes" value={filters.minCapacity || ''}
          onChange={e => setFilter('personnes', e.target.value)}>
          <option value="">Toutes capacités</option>
          {CAPACITIES.map(c => <option key={c} value={c}>{c} pers. ou plus</option>)}
        </select>
        <select aria-label="Type de logement" value={filters.type || ''}
          onChange={e => setFilter('type', e.target.value)}>
          <option value="">Tous les types</option>
          {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      {loaded && listings.length === 0 && <p><em>Aucun logement ne correspond à ces critères.</em></p>}
      <div className="listings-grid">
        {listings.map(l => <ListingCard key={l._id} {...l} />)}
      </div>
      {hasMore && <button className="load-more" onClick={loadMore}>Voir plus de logements</button>}
    </main>
  )
}

export default Listings
