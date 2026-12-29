const APARTMENT = { name: 'Apartman', lat: 46.92341455983886, lng: 18.092624375742464 };

const PLACES = [
  { id: 'station', name: 'Vasútállomás',   color: '#d9480f', lat: 46.9066, lng: 18.0517 },
  { id: 'square',  name: 'Fő tér',         color: '#7048e8', lat: 46.90603178259371, lng: 18.051515637713774 },
  { id: 'beach',   name: 'Part',         color: '#CBBD93', lat: 46.92476853743447, lng: 18.091633188742847 },
  { id: 'petofi',  name: 'Petőfi sétány',  color: '#c2255c', lat: 46.911694043284335, lng: 18.05555686098754 },
];

const ROUTING_URL = 'https://routing.openstreetmap.de/routed-foot/route/v1/driving/'; // gyalogos profil
const MAP_STYLE   = 'https://tiles.openfreemap.org/styles/liberty';
const BEARING     = 0; // 180° = észak a képernyő alján (0 = hagyományos térkép)

/* ---------- segédfüggvények ---------- */
const fmtDist = m => m < 1000
  ? `${Math.round(m / 10) * 10} m`
  : `${(m / 1000).toFixed(1).replace('.', ',')} km`;


const haversine = (a, b) => {
  const R = 6371000, r = x => x * Math.PI / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

async function getRoute(p) {
  try {
    const url = `${ROUTING_URL}${APARTMENT.lng},${APARTMENT.lat};${p.lng},${p.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    const data = await res.json();
    const r = data.routes[0];
    return { coords: r.geometry.coordinates, distance: r.distance, approx: false };
  } catch (e) {
    // ha az útvonaltervező nem elérhető: légvonal
    const d = haversine(APARTMENT, p);
    return { coords: [[APARTMENT.lng, APARTMENT.lat], [p.lng, p.lat]], distance: d, approx: true };
  }
}

function pinEl(label, color, home) {
  const w = home ? 38 : 30, h = home ? 50 : 40;
  const el = document.createElement('div');
  el.className = 'loc-pin';
  el.style.color = color;
  if (home) el.style.zIndex = '10'; // az apartman jelölője mindig legfelül van
  el.innerHTML = `<div class="loc-tag"></div>
    <svg width="${w}" height="${h}" viewBox="0 0 30 40" aria-hidden="true">
      <path d="M15 1C7.3 1 1 7.2 1 14.8 1 25 15 39 15 39s14-14 14-24.2C29 7.2 22.7 1 15 1z"
            fill="currentColor" stroke="#fff" stroke-width="2"/>
      <circle cx="15" cy="15" r="5.5" fill="#fff"/>
    </svg>`;
  el.querySelector('.loc-tag').textContent = label;
  return el;
}

/* ---------- térkép ---------- */
const map = new maplibregl.Map({
  container: 'loc-map',
  style: MAP_STYLE,
  center: [APARTMENT.lng, APARTMENT.lat],
  zoom: 13,
  bearing: BEARING,
  attributionControl: { compact: true }
});
// a térkép nem forgatható a látogató által
map.dragRotate.disable();
map.touchZoomRotate.disableRotation();
map.keyboard.disableRotation();
map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

const listEl  = document.getElementById('loc-list');
const resetEl = document.getElementById('loc-reset');
const results = {};
const rows = {};

PLACES.forEach(p => {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.type = 'button';
  b.innerHTML = `<span class="loc-dot" style="background:${p.color}"></span>
                 <span class="loc-name"></span><span class="loc-dist">…</span>`;
  b.querySelector('.loc-name').textContent = p.name;
  b.addEventListener('click', () => focusRoute(p.id));
  li.appendChild(b); listEl.appendChild(li); rows[p.id] = b;
});
resetEl.addEventListener('click', showAll);

function boundsOf(coordsList) {
  const b = new maplibregl.LngLatBounds();
  coordsList.forEach(c => b.extend(c));
  return b;
}
const fitOpts = { padding: { top: 70, bottom: 70, left: 60, right: 60 }, bearing: BEARING, duration: 700, maxZoom: 16 };

function showAll() {
  const all = [[APARTMENT.lng, APARTMENT.lat]];
  Object.values(results).forEach(r => all.push(...r.coords));
  map.fitBounds(boundsOf(all), fitOpts);
  styleRoutes(null);
}
function focusRoute(id) {
  const r = results[id]; if (!r) return;
  map.fitBounds(boundsOf(r.coords), fitOpts);
  styleRoutes(id);
}
function styleRoutes(activeId) {
  PLACES.forEach(p => {
    if (!map.getLayer('route-' + p.id)) return;
    const on = activeId === null || activeId === p.id;
    map.setPaintProperty('route-' + p.id, 'line-opacity', on ? 0.95 : 0.2);
    map.setPaintProperty('route-' + p.id, 'line-width', activeId === p.id ? 6 : 4);
    map.setPaintProperty('route-' + p.id + '-casing', 'line-opacity', on ? 0.9 : 0.15);
    rows[p.id].classList.toggle('active', activeId === p.id);
  });
  resetEl.hidden = activeId === null;
}

map.on('load', async () => {
  new maplibregl.Marker({ element: pinEl('Apartmanunk', '#1f2933', true), anchor: 'bottom' })
    .setLngLat([APARTMENT.lng, APARTMENT.lat]).addTo(map);

  const routes = await Promise.all(PLACES.map(getRoute));

  PLACES.forEach((p, i) => {
    const r = routes[i]; results[p.id] = r;

    map.addSource('route-' + p.id, { type: 'geojson',
      data: { type: 'Feature', geometry: { type: 'LineString', coordinates: r.coords } } });
    map.addLayer({ id: 'route-' + p.id + '-casing', type: 'line', source: 'route-' + p.id,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#ffffff', 'line-width': 8, 'line-opacity': 0.9 } });
    map.addLayer({ id: 'route-' + p.id, type: 'line', source: 'route-' + p.id,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': p.color, 'line-width': 4, 'line-opacity': 0.95,
               'line-dasharray': r.approx ? [2, 2] : [1, 0] } });

    new maplibregl.Marker({ element: pinEl(p.name, p.color, false), anchor: 'bottom' })
      .setLngLat([p.lng, p.lat]).addTo(map);

    const mid = r.coords[Math.floor(r.coords.length / 2)];
    const chip = document.createElement('div');
    chip.className = 'loc-chip'; chip.style.setProperty('--c', p.color);
    chip.textContent = (r.approx ? '≈ ' : '') + fmtDist(r.distance);
    new maplibregl.Marker({ element: chip, anchor: 'center' }).setLngLat(mid).addTo(map);

    rows[p.id].querySelector('.loc-dist').textContent = (r.approx ? '≈ ' : '') + fmtDist(r.distance);
  });

  showAll();
});