export type HandoffStatus = 'API · processed data' | 'API · Python simulation' | 'In-browser' | 'Repo · not wired' | 'Architecture · planned'
type Detail = [HandoffStatus, string, string]
type Contract = {
  name: string
  sources: string[]
  details: Detail[]
}

export const handoffs = {
  overview: {
    name: 'Overview',
    sources: ['app.py', 'data/processed/cyclone_events_summary.csv', 'data/processed/infrastructure_assets.csv', 'data/processed/district_rainfall_summary.csv', 'data/processed/dependency_edges.csv'],
    details: [
      ['API · processed data', 'Coverage cards', 'Storm count and cohort count; asset count, district count and categories; ERA5 daily record count and archive years.'],
      ['API · processed data', 'Coastal chart and storm inspector', 'District geometry and cyclone track coordinates; storm name, season, basin/cohort, peak wind (kt), minimum pressure (hPa) and duration (h).'],
      ['Repo · not wired', 'Streamlit overview indicators', 'Modeled dependency-edge count and archive-wide peak daily rainfall are additional overview cards in app.py.'],
      ['Repo · not wired', 'Exposure preview layers', 'Regional tracks, distance buffer geometries, assets within 25 km, and asset counts by category. Show a missing-data fallback rather than an empty or fabricated map.'],
    ],
  },
  rainfall: {
    name: 'Rainfall Intelligence',
    sources: ['pages/01_Rainfall_Intelligence.py', 'src/modules/rainfall_api.py', 'data/processed/rainfall_anomalies.csv', 'data/processed/district_rainfall_summary.csv'],
    details: [
      ['API · processed data', 'Daily series and anomaly flags', 'District, date, rainfall (mm/day), and flags for Z > 2, IQR, P95 and Isolation Forest; label the ERA5 reanalysis source and 2018–2024 baseline.'],
      ['In-browser', 'Date filters and period KPIs', 'Selected district, start/end dates, record count, peak daily rainfall and flagged-day count. The shortcut selects UTC calendar dates around the selected storm’s landfall; it is not the backend accumulation calculation.'],
      ['Repo · not wired', 'District summary and diagnostic charts', 'All-district option, districts selected, district P95 and baseline anomaly counts; expose Z-score and anomaly scatter, distribution/skew and district comparison. Preserve source, baseline and imputation flags; keep date-range and archive metrics separate.'],
      ['Repo · not wired', 'Cyclone-window totals and CSV', 'Use compute_cyclone_window_rainfall() for district/storm cumulative rainfall and its landfall-or-peak window; display the results table, CSV download and no-records state.'],
    ],
  },
  cyclones: {
    name: 'Cyclone & Hurricane Explorer',
    sources: ['pages/02_Cyclone_Hurricane_Explorer.py', 'src/modules/cyclone_api.py', 'data/processed/cyclone_events_summary.csv', 'data/processed/cyclone_track_steps.csv', 'data/processed/cyclone_tracks_clean.geojson'],
    details: [
      ['API · processed data', 'Storm selectors and headline values', 'Name, season, basin/cohort, reported peak wind (kt), minimum pressure (hPa), average forward speed (km/h) and landfall UTC; historical NOAA IBTrACS v04r01.'],
      ['API · processed data', 'Track points and intensity chart', 'Longitude/latitude and wind/pressure at each track step. The map shows the Bay cohort; lifecycle charts compare selected storms.'],
      ['Repo · not wired', 'Full multi-basin map and lifecycle', 'Plot any selected storm IDs with UTC track steps, intensity, peak markers and track speed; plot hours relative to peak rather than normalized progress.'],
      ['Repo · not wired', 'Kinematics comparison and proximity', 'Selectable metric bars and summary table: 1-minute-equivalent peak wind (distinguish from reported wind), minimum pressure, Haversine track length, duration, mean/peak forward speed, time to peak and landfall; show North Indian Ocean storm-to-district centroid distances in km.'],
    ],
  },
  infrastructure: {
    name: 'Infrastructure Explorer',
    sources: ['pages/03_Infrastructure_Explorer.py', 'src/modules/spatial_exposure.py', 'data/processed/infrastructure_exposure_summary.csv', 'data/processed/infrastructure_exposure.geojson', 'data/processed/dependency_edges.csv'],
    details: [
      ['API · processed data', 'Inventory and inspector', 'ID, name, category, district, coordinates, nearest historical storm and track distance (km). Search by name/ID and filter by district, sector and 25/50/100 km distance.'],
      ['Repo · not wired', 'Exposure map and inventory table', 'Render actual 25/50/100 km buffer geometries, exposure tier and capacity tier, plus filtered asset, high/moderate proximity and modeled-edge counts. Filters should support multiple districts, categories and tiers. Mark proximity as exposure, never damage.'],
      ['Repo · not wired', 'Assumed dependencies and rainfall context', 'Filtered source/target IDs, dependency type, distance, criticality and assumption basis from the edge file; joined district rainfall/anomaly context and source availability flags from the exposure output.'],
    ],
  },
  simulator: {
    name: 'Cascade Simulator',
    sources: ['pages/04_Cascade_Simulator.py', 'src/modules/cascade_engine.py', 'src/modules/scenario_comparator.py', 'src/modules/cascade_api.py', 'docs/cascade_semantics.md'],
    details: [
      ['API · Python simulation', 'Repository dependency graph', 'Seed choices come from assets with downstream dependencies; the FastAPI endpoint runs the Python NetworkX engine against processed dependency edges.'],
      ['In-browser', 'Scenario controls and results', 'Select A/B seeds, propagation depth and criticality threshold; display stage counts, shortest impact paths, metric deltas and sector breakdown returned by the API.'],
      ['Architecture · planned', 'Pre-impact triage', 'Expose auditable bottleneck rankings only after a ranking method, score fields and tie-breaking are agreed with the backend team.'],
    ],
  },
  methodology: {
    name: 'Methodology & Limitations',
    sources: ['pages/05_Methodology_Limitations.py', 'docs/cascade_semantics.md', 'docs/dependency_assumptions.md', 'docs/gis_data_dictionary.md'],
    details: [
      ['API · processed data', 'Provenance and scientific labels', 'Show sources, dataset versions, archive windows, anomaly baselines, assumed dependencies, modeled outcomes and methodology limits. Do not label anything as documented historical impact without a verified post-event citation.'],
      ['Repo · not wired', 'Data quality and traceability', 'Use processed-file provenance and metadata for missing/imputed records, map coverage and coordinate systems (WGS84 and UTM 45N). Document wind averaging differences, static heuristic weights and non-predictive scope.'],
      ['Architecture · planned', 'Additional data-quality detail', 'Expose file provenance and missing/imputed coverage as more detailed panels if needed. No live warnings or dispatch.'],
    ],
  },
} satisfies Record<string, Contract>
