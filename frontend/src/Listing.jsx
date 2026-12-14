import { useState, useEffect } from 'react'
import { Link, useParams, useLocation, useNavigate } from 'react-router'
import { DB } from './database'
import dayjs from 'dayjs'
import 'dayjs/locale/fr'

dayjs.locale('fr')

function Stars({ rating, max = 5 }) {
  const full = Math.round(rating)
  return (
    <span className="stars">
      {'★'.repeat(full)}{'☆'.repeat(max - full)}
    </span>
  )
}

function Services({ services }) {
  if (!services) return <p><em>Services non renseignés.</em></p>
  const labels = {
    wifi:            'Wi-Fi',
    kitchen:         'Cuisine',
    washing_machine: 'Lave-linge',
    heating:         'Chauffage',
    bike_storage:    'Local vélos',
  }
  return (
    <div className="services-grid">
      {Object.entries(labels).map(([key, label]) => (
        <div key={key} className={`service-item ${services[key] ? 'service-ok' : 'service-no'}`}>
          <span>{label}</span>
          <span style={{ marginLeft: 'auto' }}>{services[key] ? '✓' : '✗'}</span>
        </div>
      ))}
    </div>
  )
}

function Reviews({ reviews }) {
  if (!reviews) return <p><em>Aucun avis pour l'instant.</em></p>
  return (
    <div>
      {reviews.map((r, i) => (
        <article key={i} className="review-card">
          <header>
            <strong>{r.author}</strong>
            <Stars rating={r.rating} />
            <time style={{ fontSize: '0.8rem', color: 'var(--pico-muted-color)' }}>
              {dayjs(r.date).format('D MMM YYYY')}
            </time>
          </header>
          <p>{r.comment}</p>
        </article>
      ))}
    </div>
  )
}

function Listing() {
  const { id } = useParams()
  const [listing, setListing] = useState(null)
  const location = useLocation()
  const navigate = useNavigate()

  // Revenir à la recherche précédente (avec ses critères) plutôt qu'à la liste par défaut
  function backToResults(event) {
    if (location.key !== 'default') {
      event.preventDefault()
      navigate(-1)
    }
  }

  useEffect(() => {
    fetch(`${DB}/${encodeURIComponent(id)}`)
      .then(r => r.ok ? r.json() : undefined)
      .then(setListing)
  }, [id])

  if (listing === null) {
    return <main className="container"><p aria-busy="true">Chargement</p></main>
  }

  if (!listing) {
    return (
      <main className="container">
        <p>Logement introuvable. <Link to="/">Retour à la liste</Link></p>
      </main>
    )
  }

  const { city, type, title, host, price, capacity, rating, transit_distance, description, services, reviews } = listing
  const transitClass = transit_distance <= 300 ? 'transit-green' : transit_distance <= 700 ? 'transit-orange' : 'transit-red'

  return (
    <main className="container">
      <p className="breadcrumb"><Link to="/" onClick={backToResults}>← Retour aux résultats</Link></p>

      <article>
        <div className="detail-header">
          <div className="detail-title">
            <span className="tag">{type}</span>
            <h2>{title}</h2>
            <div className="info-row">
              <span className="info-pill">{city}</span>
              <span className="info-pill">Hôte : {host}</span>
              <span className="info-pill">{capacity} pers. max.</span>
              <span className={`transit-badge ${transitClass}`}>{transit_distance} m</span>
            </div>
            <div className="info-row">
              <Stars rating={rating} />
              <span className="rating-num">{rating.toFixed(1)} / 5</span>
            </div>
          </div>
          <div className="detail-price-box">
            <div className="big-price">{price} €</div>
            <small>par nuit</small>
          </div>
        </div>

        {description.split('\n\n').map((para, i) => <p key={i}>{para}</p>)}

        <section>
          <h3>Services</h3>
          <Services services={services} />
        </section>

        <section>
          <h3>Avis des voyageurs ({reviews ? reviews.length : 0})</h3>
          <Reviews reviews={reviews} />
        </section>
      </article>
    </main>
  )
}

export default Listing
