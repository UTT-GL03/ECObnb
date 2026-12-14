import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Les données d'exemple ne contiennent pas de coordonnées GPS : chaque logement est placé
// autour du centre de sa ville, avec un décalage fixe calculé à partir de son identifiant.
const CITY_CENTERS = {
  Bordeaux:   [44.8378, -0.5792],
  Lille:      [50.6292, 3.0573],
  Lyon:       [45.7640, 4.8357],
  Marseille:  [43.2965, 5.3698],
  Nantes:     [47.2184, -1.5536],
  Paris:      [48.8566, 2.3522],
  Strasbourg: [48.5734, 7.7521],
  Troyes:     [48.2973, 4.0744],
}

function hash(text, seed) {
  let h = seed
  for (const c of String(text)) h = (h * 31 + c.charCodeAt(0)) % 1000003
  return h / 1000003
}

export function coordinates({ _id, city }) {
  const [lat, lng] = CITY_CENTERS[city] || CITY_CENTERS.Paris
  return [lat + (hash(_id, 7) - 0.5) * 0.06, lng + (hash(_id, 13) - 0.5) * 0.08]
}

function ListingsMap({ listings, zoom }) {
  const container = useRef(null)
  const map = useRef(null)
  const markers = useRef(null)

  useEffect(() => {
    map.current = L.map(container.current, { scrollWheelZoom: false })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map.current)
    markers.current = L.layerGroup().addTo(map.current)
    return () => map.current.remove()
  }, [])

  useEffect(() => {
    markers.current.clearLayers()
    const points = listings.map(listing => {
      const point = coordinates(listing)
      L.circleMarker(point, { radius: 7, color: '#2e7d32', fillOpacity: 0.8 })
        .bindPopup(`<a href="/${encodeURIComponent(listing._id)}">${listing.title}</a><br>${listing.price} €/nuit`)
        .addTo(markers.current)
      return point
    })
    if (points.length === 1) map.current.setView(points[0], zoom || 14)
    else if (points.length > 1) map.current.fitBounds(points, { padding: [20, 20] })
    else map.current.setView([46.6, 2.5], 5)
  }, [listings, zoom])

  return <div ref={container} className="listings-map" role="region" aria-label="Carte des logements" />
}

export default ListingsMap
