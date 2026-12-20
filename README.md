# GeoMeta Atlas – Interaktive GeoGuessr Champion-Weltkarte

Kartenbasierter GeoGuessr-Lernatlas mit **Semantic Zoom (Level of Detail)**, **Google Street View Coverage Overlay**, **3D-Terrain & Relief**, **Compare-View** und **Champion-Trainer** (Meta-Guess, 38-Provinzen- & 515-Kabupatens-Drill).

**Phase 1 (MVP):** Global skalierbare Weltkarten-Architektur mit **Indonesien** als vollständig ausgearbeitetem Pilotland (38 Provinzen nach Papua-Reform, 515 Kabupatens & Kota, 25 kuratierte Metas, 56 Kennzeichen-Präfixe) sowie 37 weiteren geplanten GeoGuessr-Ländern auf der Weltkarte.

---

## Lokal starten (Port `8081`)

```bash
npm install
npm run dev
```

Der Dev-Server startet strikt auf **Port `8081`** (`vite.config.ts`: `port: 8081, strictPort: true`).

### Tastatur-Shortcuts
- `⌘K` / `/`: Globale Suche (Metas, Provinzen, 515 Kabupatens, Kennzeichen-Präfixe)
- `S`: Google Street View Coverage (blaue Linien) ein-/ausblenden
- `T`: 3D-Terrain + Hillshade-Relief umschalten
- `M`: Standard-Karte ↔ Satellitenansicht wechseln
- `P`: Provinz-Grenzen ein-/ausblenden
- `K`: Kabupaten-Grenzen ein-/ausblenden
- `Esc`: Aktives Modal / Detail-Drawer schließen

---

## Daten-Pipeline & Erweiterbarkeit

Alle Länderdaten liegen modular unter `src/data/countries/<iso>/`:
- `meta.json` – Stammdaten, Google-Car-Metas & Kennzeichen-System
- `clues.json` – GeoGuessr-Metas (Punkte & Regionen-Polygone)
- `provinces.geojson` – vereinfachte Ebene-1-Grenzen (38 Provinsi)
- `kabupatens.geojson` – vereinfachte Ebene-2-Grenzen (515 Kabupatens & Kota)
- `adminIndex.json` – vorberechneter Such- & `flyTo`-Index

### Nützliche Skripte
```bash
# Indonesien-Grenzen frisch aus geoBoundaries laden & topologie-erhaltend vereinfachen
npm run data:fetch-id

# Datenintegrität & GeoJSON-Verknüpfungen prüfen
npm run data:validate

# TypeScript-Check & Production-Build
npm run typecheck && npm run build
```

### Eigene Screenshots ergänzen
Lege Screenshots einfach unter `public/images/indonesia/<dateiname>.jpg` (passend zum `images[].url`-Pfad in `clues.json`) ab — sie ersetzen das integrierte Tactical-SVG-Schema automatisch.

---

## VPS-Deployment (Docker + Nginx Alpine, Port `8081`)

```bash
docker compose up -d --build
```

- Multi-Stage-Build (`node:22-alpine` → Non-Root `nginxinc/nginx-unprivileged:1.27-alpine`)
- Mapping `8081:8080`, `read_only: true`, `cap_drop: ALL`, `no-new-privileges:true`, Healthcheck `/healthz`
- Gehärtete Security-Header (CSP, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`)
- Optionaler CORS-Proxy `/tiles/sv/{z}/{x}/{y}` bereits in `nginx/default.conf` vorbereitet (über das Zahnrad-Menü im Street-View-Toggle auswählbar)

---

## Versionierung & Rollback auf GitHub

Jede stabile Version wird zusätzlich als **Git-Tag & GitHub Release** (startend mit `v1.0.0-alpha`) eingefroren. Zukünftige Änderungen laufen idealerweise über Feature-Branches & Pull Requests statt Force-Push auf `main`, sodass jeder Stand jederzeit sauber wiederherstellbar ist:

```bash
# 1) Einzelnen Commit sauber rückgängig machen (empfohlen, Historie bleibt erhalten)
git revert <COMMIT_HASH>
git push origin main

# 2) Komplett auf ein Release-Tag (z. B. Alpha 1.0) zurücksetzen (als neuer sicherer Commit)
git checkout v1.0.0-alpha -- .
git commit -m "revert: rollback to v1.0.0-alpha"
git push origin main

# 3) Lokal oder auf dem VPS exakt einen Release-Stand auschecken & deployen
git fetch --tags
git checkout v1.0.0-alpha
docker compose up -d --build
```

