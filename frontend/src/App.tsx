import { useState, type FormEvent, type ReactNode } from 'react'
import { simulateCascade, useDashboardData, type Asset, type CascadeScenario, type Storm } from './api'
import { handoffs } from './data-handoff'

const pages = [
  ['overview', 'Overview', 'Overview'], ['rainfall', 'Rainfall Intelligence', 'Rainfall'], ['cyclones', 'Cyclone Explorer', 'Cyclones'],
  ['infrastructure', 'Infrastructure Explorer', 'Infrastructure'], ['simulator', 'Cascade Simulator', 'Simulator'], ['methodology', 'Methodology', 'Methodology'],
] as const
type Page = typeof pages[number][0]
const colors = ['#335e47', '#864985', '#256775', '#a0522f']
const panel = 'rounded-2xl border border-line bg-panel'
const control = 'min-h-11 rounded-lg border border-[#a79f90] bg-panel px-3 py-2 text-sm font-medium text-ink'
const primary = 'inline-flex min-h-11 items-center justify-center rounded-lg bg-signal px-4 py-2 text-sm font-bold text-white hover:bg-[#244431]'
const num = (n: number) => n.toLocaleString('en-IN')

function Badge({ children, warm = false }: { children: ReactNode; warm?: boolean }) {
  return <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${warm ? 'border-[#d8b5a3] bg-peach text-clay' : 'border-[#bdcdb6] bg-selected text-signal'}`}>{children}</span>
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid min-w-0 gap-1.5 text-sm font-medium text-muted">{label}{children}</label>
}
function Select({ label, value, options, change }: { label: string; value: string; options: string[]; change: (s: string) => void }) {
  return <Field label={label}><select className={control} value={value} onChange={e => change(e.target.value)}>{options.map(x => <option key={x}>{x}</option>)}</select></Field>
}
function Metric({ label, value, note, tone = 'plain' }: { label: string; value: ReactNode; note: string; tone?: 'plain' | 'sage' | 'peach' | 'lilac' | 'butter' }) {
  const fill = { plain: 'bg-panel', sage: 'bg-selected', peach: 'bg-peach', lilac: 'bg-lilac', butter: 'bg-butter' }
  return <div className={`min-w-0 rounded-xl border border-line p-4 sm:p-5 ${fill[tone]}`}><div className="text-sm font-bold text-ink">{label}</div><div className="mt-1 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">{value}</div><div className="mt-1 text-sm text-muted">{note}</div></div>
}
function Heading({ section, title, children }: { section: string; title: string; children: ReactNode }) {
  return <header className="mb-6"><p className="text-xs font-bold tracking-[.2em] text-signal uppercase">{section}</p><h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-5xl">{title}</h1><p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">{children}</p></header>
}
function PanelHeading({ title, note }: { title: string; note: string }) {
  return <div><h2 className="font-display text-xl font-semibold">{title}</h2><p className="mt-1 text-sm text-muted">{note}</p></div>
}

function MapView({ storms = [], selected, points = [], onAsset }: { storms?: Storm[]; selected?: string; points?: Asset[]; onAsset?: (a: Asset) => void }) {
  const { boundaries } = useDashboardData()
  const local = !storms.length
  const bounds = local ? [83.5, 88, 18.5, 22] : [83.5, 94, 13, 24]
  const x = (lon: number) => (lon - bounds[0]) * 610 / (bounds[1] - bounds[0])
  const y = (lat: number) => (bounds[3] - lat) * 340 / (bounds[3] - bounds[2])
  return <svg viewBox="0 0 610 340" role="img" aria-label={local ? 'Odisha district boundaries with filtered asset locations' : 'Odisha coastal districts and historical Bay of Bengal cyclone tracks'} className="w-full rounded-xl border border-line bg-[#e8eee7]">
    <defs><pattern id="map-grid" width="38" height="38" patternUnits="userSpaceOnUse"><path d="M38 0H0V38" fill="none" stroke="#a6b4a5" strokeWidth=".7"/></pattern></defs>
    <rect width="610" height="340" fill="url(#map-grid)"/>
    {boundaries.map(d => <g key={d.name}><title>{d.name}</title>{d.rings.map((r, i) => <polygon key={i} points={r.map(([lon, lat]) => `${x(lon)},${y(lat)}`).join(' ')} fill="#c9d5b3" stroke="#61724e" strokeWidth="1"/>)}</g>)}
    <text x={local ? 410 : 330} y={local ? 280 : 278} fill="#3b5649" fontSize="14" letterSpacing="3">BAY OF BENGAL</text>
    {storms.map((s, i) => <polyline key={s.name} points={s.points.map(([lon, lat]) => `${x(lon)},${y(lat)}`).join(' ')} stroke={colors[i]} strokeWidth={s.name === selected ? 3.5 : 1.7} opacity={s.name === selected ? 1 : .65} strokeDasharray={s.name === selected ? undefined : '5 4'} fill="none"><title>{s.name}, {s.year}</title></polyline>)}
    {points.map(a => <circle key={a[0]} cx={x(a[4])} cy={y(a[5])} r="2.6" fill="#8a3d27" opacity=".85" onClick={() => onAsset?.(a)}><title>{a[1]}</title></circle>)}
    <path d="M568 47V21l-5 8h10l-5-8" stroke="#3b5649" fill="none"/><text x="568" y="63" textAnchor="middle" fill="#3b5649" fontSize="13">N</text>
  </svg>
}
function Plot({ series, units, marks = [], maximum }: { series: { name: string; values: number[]; color: string }[]; units: string; marks?: number[]; maximum?: number }) {
  const width = 610, height = 224, left = 49, right = 592, bottom = 186
  const max = maximum ?? Math.max(1, ...series.flatMap(s => s.values))
  const py = (v: number) => bottom - v / max * 157
  const px = (i: number, len: number) => left + i / Math.max(1, len - 1) * (right - left)
  return <div className="mt-4"><svg role="img" aria-label={`${series.map(s => s.name).join(' and ')} in ${units}`} viewBox={`0 0 ${width} ${height}`} className="w-full rounded-xl bg-base">
    {[0,.25,.5,.75,1].map(p => <g key={p}><line x1={left} x2={right} y1={py(p * max)} y2={py(p * max)} stroke="var(--color-line)"/><text x="40" y={py(p * max)+4} textAnchor="end" fill="var(--color-muted)" fontSize="12">{Math.round(p * max)}</text></g>)}
    {series.map(s => <polyline key={s.name} points={s.values.map((v, i) => `${px(i,s.values.length)},${py(v)}`).join(' ')} stroke={s.color} strokeWidth="2" fill="none"/>)}
    {marks.map(i => <circle key={i} r="4" cx={px(i,series[0].values.length)} cy={py(series[0].values[i])} fill="#a0522f"/>)}
    <text x={left} y="208" fill="var(--color-muted)" fontSize="13">{units}</text>
  </svg><div className="mt-2 flex flex-wrap gap-4 text-sm text-muted">{series.map(s => <span key={s.name}><span aria-hidden="true" style={{ color: s.color }}>● </span>{s.name}</span>)}{marks.length > 0 && <span className="text-clay">● Flagged anomalies</span>}</div></div>
}

function CoastalChart({ storm }: { storm: Storm }) {
  const { boundaries, storms } = useDashboardData()
  const coastal = storms.filter(s => s.basin === 'Bay of Bengal (Odisha)')
  const x = (lon: number) => 44 + (lon - 82) * 38
  const y = (lat: number) => 29 + (23.5 - lat) * 34
  const route = (s: Storm) => s.points.map(([lon, lat]) => `${x(lon)},${y(lat)}`).join(' ')
  const peak = storm.points.reduce((a, b) => b[2] > a[2] ? b : a)
  const annotationY = peak ? Math.min(276, Math.max(76, y(peak[1]) - 14)) : 200
  return <figure className="min-w-0 overflow-hidden rounded-xl border border-[#b5aa8f] bg-panel text-[#233e39] shadow-[3px_4px_0_#ded1aa]">
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[#c6bb9d] px-4 py-3 text-sm">
      <span className="font-display font-bold">Odisha coastal chart</span>
      <span className="font-medium text-[#4c6058]">Historical tracks · 2019–2024</span>
    </div>
    <svg viewBox="0 0 580 344" role="img" aria-label={`Odisha’s coastal study districts and historical cyclone tracks, with ${storm.name} highlighted`} className="block w-full bg-[#e4ebe0]">
      <defs><clipPath id="coastal-chart-frame"><rect x="38" y="21" width="522" height="301"/></clipPath><pattern id="coastal-chart-paper" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".45" fill="#617f74" opacity=".22"/></pattern></defs>
      <rect x="38" y="21" width="522" height="301" fill="#e1e9e0" stroke="#849a8c"/>
      <rect x="38" y="21" width="522" height="301" fill="url(#coastal-chart-paper)"/>
      {[84, 86, 88, 90, 92, 94].map(lon => <g key={lon}><path d={`M${x(lon)} 21v301`} stroke="#aabbb0" strokeDasharray="2 4"/><text x={x(lon)} y="16" textAnchor="middle" fontSize="13">{lon}°E</text></g>)}
      {[16, 18, 20, 22].map(lat => <g key={lat}><path d={`M38 ${y(lat)}h522`} stroke="#aabbb0" strokeDasharray="2 4"/><text x="34" y={y(lat) + 4} textAnchor="end" fontSize="13">{lat}°N</text></g>)}
      <g clipPath="url(#coastal-chart-frame)">
        {boundaries.map(d => <g key={d.name}><title>{d.name}</title>{d.rings.map((r,i) => <polygon key={i} points={r.map(([lon,lat]) => `${x(lon)},${y(lat)}`).join(' ')} fill="#c0cba0" stroke="#52694a" strokeWidth=".9"/>)}</g>)}
        <text x="56" y="78" fill="#374e3e" fontSize="14" fontWeight="700" letterSpacing="2">ODISHA</text>
        <text x="340" y="250" fill="#48625a" fontFamily="Georgia, serif" fontStyle="italic" fontSize="24">Bay of Bengal</text>
        {coastal.filter(s => s.name !== storm.name).map(s => <polyline key={s.name} points={route(s)} fill="none" stroke="#55736a" strokeWidth="1.8" strokeDasharray="4 5"/>)}
        <polyline points={route(storm)} fill="none" stroke="#a2442d" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>
        {peak && y(peak[1]) <= 322 && <g><circle cx={x(peak[0])} cy={y(peak[1])} r="5" fill="#f4edd9" stroke="#a2442d" strokeWidth="2"/><path d={`M${x(peak[0]) + 5} ${y(peak[1])} L${x(peak[0]) + 26} ${annotationY} H${x(peak[0]) + 48}`} fill="none" stroke="#a2442d"/><text x={x(peak[0]) + 54} y={annotationY + 4} fill="#862f20" fontSize="15" fontWeight="700" paintOrder="stroke" stroke="#e1e9e0" strokeWidth="4">{storm.name} · {storm.year}</text></g>}
      </g>
      <g fill="#233e39"><text x="531" y="65" textAnchor="middle" fontSize="14" fontWeight="700">N</text><path d="M531 72l-6 20 6-4 6 4z"/></g>
    </svg>
    <figcaption className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[#c6bb9d] px-4 py-3 text-sm"><span><span aria-hidden="true" className="mr-2 inline-block w-5 border-t-2 border-[#a2442d] align-middle"/>{storm.name} selected</span><span className="text-[#4c6058]">Source: NOAA IBTrACS v04r01</span></figcaption>
  </figure>
}

function Overview({ go, storm, change }: { go: (p: Page) => void; storm: Storm; change: (name: string) => void }) {
  const { storms, rain, assets, rainCount } = useDashboardData()
  const coastal = storms.filter(s => s.basin === 'Bay of Bengal (Odisha)')
  const sectors = [...new Set(assets.map(a => a[2]))]
  const active = coastal.find(s => s.name === storm.name) ?? coastal[0]
  return <>
    <section className="grid items-center gap-7 rounded-2xl border border-[#d9c99f] bg-butter p-5 sm:p-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)] xl:px-10">
      <div className="max-w-lg"><span className="inline-flex rounded-md border border-[#c7b88c] bg-shell px-3 py-1 text-xs font-bold tracking-wider text-ink">HACKODISHA · NIT ROURKELA</span><p className="mt-5 text-sm font-bold tracking-[.12em] text-signal uppercase">Odisha resilience console</p>
        <h1 className="mt-2 max-w-md font-serif text-[clamp(2.45rem,5.6vw,4.6rem)] leading-[.97] font-extrabold tracking-tight text-ink">Bay of Bengal<br/><span className="text-clay">watch</span></h1>
        <p className="mt-4 max-w-sm text-base leading-relaxed text-muted">Follow historical storms near Odisha’s coast and see which essential services are nearby.</p>
        <div className="mt-6 flex flex-wrap gap-3"><button className={primary} onClick={() => go('cyclones')}>Explore cyclone tracks <span className="ml-2" aria-hidden="true">↗</span></button><button className={control} onClick={() => go('simulator')}>Try the simulator</button></div>
      </div>
      <CoastalChart storm={active}/>
    </section>
    <div className="my-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
      <Metric label="Curated storms" value={storms.length} note="Across three storm cohorts" tone="sage"/>
      <Metric label="Mapped assets" value={num(assets.length)} note={`${sectors.length} infrastructure categories`} tone="peach"/>
      <Metric label="Daily rainfall records" value={num(rainCount)} note="ERA5 reanalysis · 2018–2024" tone="lilac"/>
      <Metric label="Study districts" value={rain.length} note="Coastal Odisha" tone="butter"/>
    </div>
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
      <section className={`${panel} p-5`}><div className="mb-4 flex flex-wrap items-start justify-between gap-3"><PanelHeading title="Coastal operations picture" note="Historical tracks over Odisha’s coastal study districts"/><Badge>NOAA IBTrACS v04r01</Badge></div><MapView storms={coastal} selected={active.name}/><div className="mt-3 flex flex-wrap gap-2" aria-label="Select a coastal storm">{coastal.map((s,i) => <button key={s.name} className={`${control} ${s.name === active.name ? 'border-signal!' : ''}`} aria-pressed={s.name === active.name} onClick={() => change(s.name)}><span style={{color: colors[i]}} aria-hidden="true">● </span>{s.name}</button>)}</div></section>
      <aside className={`${panel} p-5`}><Badge>Historical Observation</Badge><p className="mt-5 text-sm text-muted">Selected storm · {active.year}</p><h2 className="mt-1 font-display text-4xl font-bold">{active.name}</h2><p className="mt-1 text-sm text-muted">{active.basin}</p>
        <dl className="mt-4 divide-y divide-line">{[['Peak sustained wind', `${active.wind} kt`], ['Minimum pressure', `${active.pressure} hPa`], ['Track duration', `${active.hours} h`]].map(([label,value]) => <div key={label} className="flex justify-between gap-2 py-3 text-sm"><dt className="text-muted">{label}</dt><dd className="font-bold">{value}</dd></div>)}</dl>
        <button className={`${control} mt-4 w-full`} onClick={() => { change(active.name); go('cyclones') }}>Inspect lifecycle ↗</button>
      </aside>
    </div>
  </>
}

const methods = ['Z-score > 2', 'IQR fence', '95th percentile', 'Isolation Forest']
function Rainfall({ storm, district, setDistrict }: { storm: Storm; district: string; setDistrict: (s: string) => void }) {
  const { rain } = useDashboardData()
  const districts = rain.map(d => d.name).sort()
  const [start, setStart] = useState('2019-04-20'), [end, setEnd] = useState('2019-05-20'), [method, setMethod] = useState(methods[0])
  const selectedRain = rain.find(r => r.name === district)
  const days = (selectedRain?.daily ?? []).filter(([date]) => String(date) >= start && String(date) <= end)
  const mask = 1 << methods.indexOf(method)
  const marks = days.flatMap((r,i) => (Number(r[3]) & mask) ? [i] : [])
  const valid = days.length > 0
  function window() {
    const center = Date.parse(storm.landfall)
    const day = 86_400_000
    setStart(new Date(center - 3 * day).toISOString().slice(0,10))
    setEnd(new Date(center + 3 * day).toISOString().slice(0,10))
  }
  return <><Heading section="Hydrometeorology" title="Rainfall Intelligence">Inspect daily precipitation and flag statistical outliers across Odisha’s coastal districts.</Heading>
    <div className={`${panel} grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4`}><Select label="Study district" value={district} options={districts} change={setDistrict}/><Field label="From"><input className={control} type="date" min="2018-01-01" max="2024-12-31" value={start} onChange={e => setStart(e.target.value)}/></Field><Field label="Through"><input className={control} type="date" min="2018-01-01" max="2024-12-31" value={end} onChange={e => setEnd(e.target.value)}/></Field><Select label="Anomaly method" value={method} options={methods} change={setMethod}/></div>
    <div className="my-4 grid gap-3 sm:grid-cols-3"><Metric label="Daily records" value={num(days.length)} note="Within selected date range"/><Metric label="Peak daily rainfall" value={valid ? `${Math.max(...days.map(d => Number(d[1])))} mm` : '—'} note={district}/><Metric label="Flagged days" value={num(marks.length)} note={method}/></div>
    <section className={`${panel} p-5`}><div className="flex flex-wrap items-start justify-between gap-3"><div><Badge>Statistical Anomaly (Derived)</Badge><div className="mt-3"><PanelHeading title={`${district} · daily precipitation`} note="Open-Meteo ERA5 reanalysis · Baseline: 1 Jan 2018–31 Dec 2024"/></div></div><button className={control} onClick={window}>Use {storm.name} landfall ±72 h</button></div>
      {valid ? <><Plot series={[{name:district, values:days.map(d => Number(d[1])), color:colors[0]}]} units="Rainfall (mm/day)" marks={marks}/><p className="mt-3 text-sm text-muted">{days[0][0]} to {days[days.length-1][0]} · Daily totals, UTC dates. Coincidence does not establish causation.</p></> : <p className="mt-5 rounded-lg bg-peach p-3 text-sm font-medium text-clay">No records in this date range. Pick a start and end date between 2018 and 2024.</p>}</section>
  </>
}

function Cyclones({ storm, change }: { storm: Storm; change: (s: string) => void }) {
  const { storms } = useDashboardData()
  const coastal = storms.filter(s => s.basin === 'Bay of Bengal (Odisha)')
  const [compare, setCompare] = useState('Ian'), [metric, setMetric] = useState('Wind')
  const other = storms.find(s => s.name === compare) ?? storms[0]
  const choices = [storm, other]
  const pressure = metric === 'Pressure'
  const coastalStorm = coastal.some(s => s.name === storm.name)
  return <><Heading section="Multi-basin intelligence" title="Cyclone & Hurricane Explorer">Compare historical trajectories and intensity across the Bay of Bengal, broader Indian Ocean, and North Atlantic.</Heading>
    <div className={`${panel} grid gap-3 p-4 sm:grid-cols-3`}><Select label="Primary storm" value={storm.name} options={storms.map(s => s.name)} change={change}/><Select label="Compare with" value={other.name} options={storms.map(s => s.name)} change={setCompare}/><Select label="Lifecycle measure" value={metric} options={['Wind','Pressure']} change={setMetric}/></div>
    <div className="my-4 grid gap-3 sm:grid-cols-2">{choices.map((s,i) => <section key={i} className={`${panel} p-5`}><Badge>{s.basin}</Badge><h2 className="mt-3 font-display text-2xl font-bold">{s.name} · {s.year}</h2><dl className="mt-3 grid grid-cols-3 gap-2 text-sm"><div><dt className="text-muted">Peak wind</dt><dd>{s.wind} kt</dd></div><div><dt className="text-muted">Min. pressure</dt><dd>{s.pressure} hPa</dd></div><div><dt className="text-muted">Mean motion</dt><dd>{s.speed} km/h</dd></div></dl><p className="mt-3 text-sm text-muted">Landfall in export: {s.landfall.slice(0,16).replace('T',' ')} UTC</p></section>)}</div>
    <div className={`grid gap-4 ${coastalStorm ? 'xl:grid-cols-2' : ''}`}><section className={`${panel} p-5`}><Badge>Historical Observation</Badge><div className="mt-3"><PanelHeading title={`${metric} lifecycle`} note="NOAA IBTrACS v04r01 · Aligned by relative track progress"/></div><Plot series={choices.map((s,i) => ({name:s.name, color:colors[i], values:s.points.filter(p => p[pressure ? 3 : 2] > 0).map(p => p[pressure ? 3 : 2])}))} units={pressure ? 'Central pressure (hPa)' : 'Sustained wind (kt)'}/><p className="mt-3 text-sm text-muted">Reported wind averaging periods vary by agency; compare central pressure for an averaging-independent measure.</p></section>
    {coastalStorm && <section className={`${panel} p-5`}><div className="mb-4"><PanelHeading title="Bay of Bengal tracks" note="Regional view · non-Bay tracks are not shown on this map"/></div><MapView storms={coastal} selected={storm.name}/></section>}</div>
  </>
}

function Infrastructure({ district }: { district: string }) {
  const { assets, rain } = useDashboardData()
  const districts = rain.map(d => d.name).sort()
  const sectors = [...new Set(assets.map(a => a[2]))].sort()
  const [area, setArea] = useState(district), [sector, setSector] = useState('All categories'), [buffer, setBuffer] = useState('50 km'), [query, setQuery] = useState(''), [picked, setPicked] = useState<Asset | null>(null)
  const filtered = assets.filter(a => (area === 'All districts' || a[3] === area) && (sector === 'All categories' || a[2] === sector) && (buffer === 'All distances' || a[6] <= parseInt(buffer)) && `${a[0]} ${a[1]}`.toLowerCase().includes(query.trim().toLowerCase()))
  const active = picked && filtered.includes(picked) ? picked : filtered[0]
  return <><Heading section="Geospatial exposure" title="Infrastructure Explorer">Find critical services and examine their proximity to the nearest historical track. Exposure does not imply failure or verified damage.</Heading>
    <div className={`${panel} grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4`}><Field label="Search asset name or ID"><input className={control} value={query} onChange={e => setQuery(e.target.value)} placeholder="e.g. hospital"/></Field><Select label="District" value={area} options={['All districts',...districts]} change={setArea}/><Select label="Category" value={sector} options={['All categories',...sectors]} change={setSector}/><Select label="Distance threshold" value={buffer} options={['25 km','50 km','100 km','All distances']} change={setBuffer}/></div>
    <div className="mt-4 grid gap-4 xl:grid-cols-[1.2fr_1fr]"><section className={`${panel} p-5`}><Badge warm>Spatial Proximity / Exposure</Badge><div className="my-3"><PanelHeading title={`${num(filtered.length)} matching assets`} note="OpenStreetMap inventory · distance to nearest historical track"/></div><MapView points={filtered.slice(0,1000)} onAsset={setPicked}/>{filtered.length > 1000 && <p className="mt-2 text-sm text-muted">Map shows the first 1,000 matches. Narrow the filters to inspect more closely.</p>}</section>
    <section className={`${panel} min-w-0 p-5`}><PanelHeading title={active ? active[1] : 'Asset inspector'} note={active ? `${active[0]} · ${active[3]} · ${active[2]}` : 'No matches. Try widening your filters.'}/>{active && <><p className="mt-3 text-sm font-semibold text-clay">{active[6].toFixed(2)} km from {active[7]}’s historical track</p><label className="mt-5 block text-sm text-muted">Matching assets ({num(filtered.length)})<select className={`${control} mt-2 w-full`} value={active[0]} onChange={e => setPicked(filtered.find(a => a[0] === e.target.value) ?? null)}>{filtered.map(a => <option key={a[0]} value={a[0]}>{a[1]} · {a[0]}</option>)}</select></label></>}</section></div>
  </>
}

function ScenarioResult({ title, result }: { title: string; result: CascadeScenario }) {
  const { summary_metrics: metrics } = result
  const maxCount = Math.max(1, ...result.stage_breakdown.map(stage => stage.count))
  return <section className={`${panel} min-w-0 p-5`}>
    <PanelHeading title={title} note={`${metrics.total_affected} affected assets · ${metrics.max_cascade_depth} stages reached`}/>
    <div className="mt-4 grid grid-cols-2 gap-2">
      <Metric label="Direct impacts" value={metrics.direct_impacts} note="Stage 1"/>
      <Metric label="Indirect impacts" value={metrics.indirect_impacts} note="Stage 2+" tone="sage"/>
    </div>
    <div className="mt-4 space-y-2" aria-label={`${title} assets by cascade stage`}>
      {result.stage_breakdown.map(({ stage, count }) => <div key={stage} className="grid grid-cols-[5rem_1fr_3rem] items-center gap-2 text-sm">
        <span>Stage {stage}</span>
        <div className="h-3 overflow-hidden rounded-full bg-base"><div className="h-full rounded-full bg-signal" style={{ width: `${count / maxCount * 100}%` }}/></div>
        <span className="text-right font-semibold">{count}</span>
      </div>)}
    </div>
    <details className="mt-4">
      <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold text-signal">Affected assets and shortest paths ({result.impact_paths.length})</summary>
      <ul className="max-h-96 divide-y divide-line overflow-auto">
        {result.impact_paths.map(asset => <li key={asset.id} className="py-3">
          <p className="text-sm font-semibold">{asset.name} <span className="ml-2 font-normal text-signal">Stage {asset.stage}</span></p>
          <p className="mt-1 text-xs text-muted">{asset.id} · {asset.category} · {asset.district}</p>
          <p className="mt-1 break-words text-sm text-muted">{asset.path.join(' → ')}</p>
        </li>)}
      </ul>
    </details>
  </section>
}

function SeedSelect({ label, value, options, change }: { label: string; value: string; options: { id: string; label: string }[]; change: (id: string) => void }) {
  const [query, setQuery] = useState(() => options.find(node => node.id === value)?.label ?? '')
  const matches = options.filter(node => node.label.toLowerCase().includes(query.trim().toLowerCase()))
  const selectedNode = options.find(node => node.id === value)
  const visible = matches.filter(node => node.id !== value).slice(0, 50)

  return <Field label={label}>
    <input className={control} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by ID, name, sector, or district"/>
    <select className={control} value={value} onChange={event => {
      const node = options.find(option => option.id === event.target.value)
      if (node) {
        change(node.id)
        setQuery(node.label)
      }
    }}>
      {selectedNode && <option value={value}>{selectedNode.label}</option>}
      {visible.map(node => <option key={node.id} value={node.id}>{node.label}</option>)}
    </select>
    <span className="text-xs text-muted">{matches.length > 50 ? 'First 50 matches shown; refine the search.' : `${matches.length} matching assets`}</span>
  </Field>
}

function Simulator() {
  const { simulatorNodes } = useDashboardData()
  const [seedA, setSeedA] = useState(simulatorNodes[0]?.id ?? '')
  const [seedB, setSeedB] = useState(simulatorNodes[1]?.id ?? simulatorNodes[0]?.id ?? '')
  const [depth, setDepth] = useState(4)
  const [minWeight, setMinWeight] = useState(0.7)
  const [result, setResult] = useState<Awaited<ReturnType<typeof simulateCascade>> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function runSimulation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError(null)
    try {
      setResult(await simulateCascade({
        scenario_a_seeds: [seedA],
        scenario_b_seeds: [seedB],
        max_stages: depth,
        min_weight: minWeight,
      }))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The simulation could not be completed.')
    } finally {
      setLoading(false)
    }
  }

  return <><Heading section="What-if analysis" title="Cascade Simulator">Compare hypothetical disruptions across the repository’s modeled infrastructure dependency graph. This is not a real-world outage forecast.</Heading>
    <form className={`${panel} grid items-end gap-4 p-5 md:grid-cols-2`} onSubmit={runSimulation}>
      <SeedSelect label="Scenario A seed" value={seedA} options={simulatorNodes} change={setSeedA}/>
      <SeedSelect label="Scenario B seed" value={seedB} options={simulatorNodes} change={setSeedB}/>
      <Field label={`Maximum propagation depth · ${depth}`}><input className="min-h-11 w-full accent-signal" type="range" min="0" max="6" value={depth} onChange={event => setDepth(Number(event.target.value))}/></Field>
      <Field label={`Minimum criticality weight · ${minWeight.toFixed(2)}`}><input className="min-h-11 w-full accent-signal" type="range" min="0" max="1" step="0.05" value={minWeight} onChange={event => setMinWeight(Number(event.target.value))}/></Field>
      <button className={primary} disabled={loading || !seedA || !seedB}>{loading ? 'Running…' : 'Run comparison'}</button>
    </form>
    <div className="my-4 flex flex-wrap gap-2"><Badge warm>Hypothetical Initial Disruption (User Input)</Badge><Badge warm>Simulated Cascade Output (Illustrative)</Badge></div>
    {error && <p className="my-4 rounded-lg bg-peach p-3 text-sm font-semibold text-clay" role="alert">{error}</p>}
    {result && <>
      <div className="grid gap-4 xl:grid-cols-2" aria-live="polite">
        <ScenarioResult title="Scenario A" result={result.scenario_a}/>
        <ScenarioResult title="Scenario B" result={result.scenario_b}/>
      </div>
      <section className={`${panel} mt-4 overflow-x-auto p-5`}>
        <PanelHeading title="Scenario comparison" note="Delta is Scenario B minus Scenario A"/>
        <table className="mt-3 w-full min-w-[32rem] text-left text-sm">
          <thead><tr className="border-b border-line"><th className="py-2 pr-3">Metric</th><th className="py-2 pr-3">A</th><th className="py-2 pr-3">B</th><th className="py-2">Δ B − A</th></tr></thead>
          <tbody>{result.comparison_metrics.map(row => <tr key={row.metric} className="border-b border-line"><th className="py-2 pr-3 font-medium">{row.metric.replace(/_/g, ' ')}</th><td className="py-2 pr-3">{row.scenario_a}</td><td className="py-2 pr-3">{row.scenario_b}</td><td className="py-2">{row.delta_b_minus_a}</td></tr>)}</tbody>
        </table>
        {result.sector_impacts.length > 0 && <table className="mt-5 w-full min-w-[38rem] text-left text-sm">
          <caption className="mb-2 text-left font-semibold">Direct and indirect impacts by sector</caption>
          <thead><tr className="border-b border-line"><th className="py-2 pr-3">Sector</th><th className="py-2 pr-3">A direct</th><th className="py-2 pr-3">A indirect</th><th className="py-2 pr-3">B direct</th><th className="py-2">B indirect</th></tr></thead>
          <tbody>{result.sector_impacts.map(row => <tr key={row.sector} className="border-b border-line"><th className="py-2 pr-3 font-medium">{row.sector}</th><td className="py-2 pr-3">{row.scenario_a_direct}</td><td className="py-2 pr-3">{row.scenario_a_indirect}</td><td className="py-2 pr-3">{row.scenario_b_direct}</td><td className="py-2">{row.scenario_b_indirect}</td></tr>)}</tbody>
        </table>}
      </section>
    </>}
    <p className="mt-4 text-sm text-muted">Modeled Dependency Rules (Assumed). Direction is supplier → dependent. Results use deterministic breadth-first traversal and are illustrative, not live utility telemetry.</p>
  </>
}

const repo = 'https://github.com/utkarsh20-arch/Chakravyu/blob/main/'
function HandoffChecklist({ page }: { page: Page }) {
  const contract = handoffs[page]
  const details = contract.details
  return <div className="grid gap-4 p-4 sm:p-5">
    <ul className="grid gap-3 md:grid-cols-2">
      {details.map(([status, title, description]) => <li key={title} className="rounded-xl border border-line bg-base p-4">
        <Badge warm={status === 'Repo · not wired' || status === 'Architecture · planned'}>{status}</Badge>
        <h3 className="mt-2 font-display text-lg font-semibold">{title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p>
      </li>)}
    </ul>
    <div className="border-t border-line pt-3"><h3 className="text-sm font-semibold">Repository references</h3><ul className="mt-1 flex flex-wrap gap-x-4">{contract.sources.map(path => <li key={path} className="min-w-0"><a href={`${repo}${path}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center break-all py-2 text-sm text-signal underline decoration-signal/50 underline-offset-4">{path}</a></li>)}</ul></div>
  </div>
}
function HandoffIntro() {
  return <p className="text-sm leading-relaxed text-muted">The dashboard loads processed datasets from FastAPI, and cascade scenarios run through the Python NetworkX engine. Filters and charts run in the browser. <strong>Repo · not wired</strong> identifies additional Streamlit analyses not represented in this React UI. This checklist is not a live backend status monitor.</p>
}
function Methodology() {
  const { edges } = useDashboardData()
  const provenance = [
    ['Historical Observation', 'NOAA IBTrACS v04r01 best tracks, curated 2017–2024. Daily rainfall uses Open-Meteo ERA5 reanalysis, 2018–2024.'],
    ['Statistical Anomaly (Derived)', 'District-level 2018–2024 baseline. API data includes Z-score, IQR, 95th percentile and Isolation Forest flags.'],
    ['Spatial Proximity / Exposure', 'OpenStreetMap inventory and projected distance to historical tracks (UTM 45N). Proximity is not damage, disruption or risk probability.'],
    ['Modeled Dependency Rule (Assumed)', `${num(edges)} modeled edges reflect structural assumptions, not utility telemetry.`],
    ['Hypothetical Initial Disruption (User Input)', 'Stage 0 starts from user-selected repository asset IDs. Stage 1 is direct and Stage 2+ is indirect.'],
    ['Simulated Cascade Output (Illustrative)', 'The API runs deterministic breadth-first propagation over the repository dependency graph using Python / NetworkX.'],
    ['Documented Historical Impact', 'Only post-event sources can verify real damage. This dashboard does not display verified damage assessments.'],
  ]
  return <><Heading section="Scientific responsibility" title="Methodology & limitations">How Chakravyu separates observations, derived metrics, exposure and hypothetical outcomes.</Heading>
    <div className="grid gap-3 md:grid-cols-2">{provenance.map(([title,note]) => <article key={title} className={`${panel} p-5`}><h2 className="font-display text-lg font-semibold text-signal">{title}</h2><p className="mt-2 text-sm leading-relaxed text-muted">{note}</p></article>)}</div>
    <div className={`${panel} mt-4 p-5`}><PanelHeading title="From raw records to the dashboard" note="Data sources → processed datasets → Python analytics and NetworkX → FastAPI → React"/><p className="mt-3 text-sm text-muted">FastAPI reads the repository’s processed files; the React UI filters the returned data and submits cascade scenarios to the Python engine. Coverage varies by district; winds vary by agency averaging period. Not for operational forecasting or emergency dispatch.</p><a className={`${control} mt-4 inline-flex items-center`} href="https://github.com/utkarsh20-arch/Chakravyu" target="_blank" rel="noreferrer">Open project repository ↗</a></div>
    <section aria-labelledby="handoff-index-title" className="mt-8">
      <h2 id="handoff-index-title" className="mb-2 font-display text-2xl font-bold">Backend-to-frontend checklist</h2>
      <HandoffIntro/>
      <div className="mt-4 grid gap-2">{pages.map(([id]) => <details className={panel} key={id}><summary className="min-h-11 cursor-pointer px-4 py-3 text-sm font-semibold text-signal">{handoffs[id].name}</summary><HandoffChecklist page={id}/></details>)}</div>
    </section>
  </>
}

export default function App() {
  const snapshot = useDashboardData()
  const [page, setPage] = useState<Page>('overview'), [stormName, setStorm] = useState('Fani'), [district, setDistrict] = useState('Puri')
  const [showHandoff, setShowHandoff] = useState(false)
  const storm = snapshot.storms.find(s => s.name === stormName) ?? snapshot.storms[0]
  function go(next: Page) { setPage(next); window.scrollTo(0,0); requestAnimationFrame(() => document.getElementById('workspace')?.focus({ preventScroll:true })) }
  return <div className="min-h-screen">
    <header className="relative z-10 flex min-h-[70px] flex-wrap items-center justify-between gap-3 border-b border-line bg-shell px-4 py-2 sm:px-7">
      <button onClick={() => go('overview')} aria-label="Chakravyu home" className="flex min-h-11 items-center gap-3 text-left"><img src="/icons/chakravyu-logo.png" alt="" className="size-10 rounded-xl object-contain"/><span><strong className="block font-display text-xl leading-tight">Chakravyu</strong><span className="text-xs font-semibold tracking-[.14em] text-muted uppercase">Disaster & Grid Resilience</span></span></button>
      <div className="flex flex-wrap items-center gap-3"><Badge><span aria-hidden="true" className="mr-2 text-signal">●</span>Research demo</Badge><span className="hidden text-sm text-muted sm:inline">Open Innovation · HackOdisha</span><button type="button" aria-expanded={showHandoff} aria-controls="page-data-handoff" onClick={() => setShowHandoff(v => !v)} className={`${control} ${showHandoff ? 'border-signal bg-selected' : 'hover:bg-selected'}`}>{showHandoff ? 'Hide data handoff' : 'Data handoff'}</button></div>
    </header>
    <div className="mx-auto max-w-[1680px] md:grid md:grid-cols-[172px_minmax(0,1fr)] lg:grid-cols-[190px_minmax(0,1fr)]">
      <aside className="border-b border-line bg-shell md:border-r md:border-b-0"><nav aria-label="Primary navigation" className="grid grid-cols-3 gap-1.5 px-3 py-3 sm:grid-cols-6 md:sticky md:top-3 md:grid-cols-1 md:gap-2 md:py-5">
        <p className="hidden px-2 pb-2 text-sm font-bold text-muted md:block">Explore</p>
        {pages.map(([id,label,shortLabel]) => <button key={id} title={label} aria-label={label} aria-current={page === id ? 'page' : undefined} onClick={() => go(id)} className={`flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg border px-0.5 py-2 text-sm leading-tight font-bold hover:bg-selected md:flex-row md:justify-start md:gap-2 md:px-2 ${page === id ? 'border-signal/60 bg-selected text-signal' : 'border-transparent'}`}><img src={`/icons/${id}.png`} alt="" onError={e => { e.currentTarget.hidden = true }} className="size-7 shrink-0 rounded-md object-contain"/><span>{shortLabel}</span></button>)}
      </nav></aside>
      <main id="workspace" tabIndex={-1} className="min-w-0 px-4 py-5 outline-none sm:px-6 lg:px-8 lg:py-6">
        <section id="page-data-handoff" hidden={!showHandoff} aria-labelledby="page-data-handoff-title" className={`${panel} mb-5`}>
          <div className="border-b border-line px-4 py-4 sm:px-5"><p className="mb-1 text-xs font-bold tracking-widest text-signal uppercase">Integration notes</p><h2 id="page-data-handoff-title" className="mb-2 font-display text-xl font-bold">{handoffs[page].name} · Data handoff</h2><HandoffIntro/></div>
          <HandoffChecklist page={page}/>
        </section>
        {page === 'overview' && <Overview go={go} storm={storm} change={setStorm}/>}
        {page === 'rainfall' && <Rainfall storm={storm} district={district} setDistrict={setDistrict}/>}
        {page === 'cyclones' && <Cyclones storm={storm} change={setStorm}/>}
        {page === 'infrastructure' && <Infrastructure district={district}/>}
        {page === 'simulator' && <Simulator/>}
        {page === 'methodology' && <Methodology/>}
        <footer className="mt-6 flex flex-wrap justify-between gap-2 border-t border-line py-4 text-sm text-muted"><span>Chakravyu · Coastal Odisha preparedness</span><span>Historical data & illustrative scenarios · Not a live warning system</span></footer>
      </main>
    </div>
  </div>
}
