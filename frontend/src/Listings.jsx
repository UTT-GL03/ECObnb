import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { DB } from './database'
import ListingsMap from './ListingsMap'

const CITIES = ['Bordeaux', 'Lille', 'Lyon', 'Marseille', 'Nantes', 'Paris', 'Strasbourg', 'Troyes']
const LIMIT = 25


function findListings(city, bookmark) {
  const everywhere = city === 'Toutes'
  return fetch(`${DB}/_find`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      selector: { ...(!everywhere && { city }), transit_distance: { $gt: null } },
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
  const [city, setCity] = useState('Toutes')
  const [listings, setListings] = useState([])
  const [bookmark, setBookmark] = useState()
  const [hasMore, setHasMore] = useState(false)
  const currentCity = useRef(city)

  function load(from) {
    findListings(city, from).then(data => {
      if (currentCity.current !== city) return 
      setListings(previous => from ? [...previous, ...data.docs] : data.docs)
      setBookmark(data.bookmark)
      setHasMore(data.docs.length === LIMIT)
    })
  }

  useEffect(() => {
    currentCity.current = city
    setHasMore(false)
    load()
  }, [city])

  function loadMore() {
    setHasMore(false) 
    load(bookmark)
  }

  return (
    <main className="container">
      <h2>Logements disponibles <small>({listings.length} affichés, les plus proches des transports)</small></h2>
      <div className="city-filters">
        {['Toutes', ...CITIES].map(c => (
          <button key={c} className={city === c ? 'active' : ''} onClick={() => setCity(c)}>
            {c}
          </button>
        ))}
      </div>
      <ListingsMap listings={listings} />
      <div className="listings-grid">
        {listings.map(l => <ListingCard key={l._id} {...l} />)}
      </div>
      {hasMore && <button className="load-more" onClick={loadMore}>Voir plus de logements</button>}
    </main>
  )
}

export default Listings
