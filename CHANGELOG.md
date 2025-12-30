# Changelog / Változási napló

All notable changes to NeuroFlow Canvas will be documented in this file.

A NeuroFlow Canvas minden jelentős változását ebben a fájlban dokumentáljuk.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

A formátum a [Keep a Changelog](https://keepachangelog.com/en/1.0.0/) alapján készült,
és ez a projekt követi a [Semantic Versioning](https://semver.org/spec/v2.0.0.html) szabványt.

---

## [Unreleased] / [Kiadásra vár]

### Added / Hozzáadva
- Initial project structure / Kezdeti projektstruktúra
- React Flow integration / React Flow integráció
- Basic node types (Text Input, File Input, Universal AI, Viewers) / Alapvető csomópont típusok (Szövegbemenet, Fájlbemenet, Univerzális AI, Megjelenítők)
- Glassmorphism UI design / Üvegmorfizmus UI dizájn
- Variable resolution system / Változó feloldó rendszer
- Auto-run functionality / Automatikus futtatás funkció
- Project save/load / Projekt mentés/betöltés
- Multi-LLM support / Több-LLM támogatás
- Memory node for conversation history / Memória csomópont beszélgetés előzményekhez
- Vector store for semantic search / Vektor tároló szemantikus kereséshez
- OCR processing / OCR feldolgozás
- DOCX export / DOCX export
- Webhook support / Webhook támogatás
- Settings page / Beállítások oldal

### Changed / Módosítva
- Improved node resizing with 8-direction handles / Javított csomópont átméretezés 8 irányú fogantyúkkal
- Enhanced auto-layout with better spacing / Javított automatikus elrendezés jobb távolságokkal
- Extended zoom range (10% - 500%) / Kibővített nagyítási tartomány (10% - 500%)
- Improved selection mode / Javított kiválasztási mód
- Enhanced canvas panning / Javított vászon eltolás

### Fixed / Javítva
- Node resize bug (nodes moving during resize) / Csomópont átméretezési hiba (csomópontok mozognak átméretezés közben)
- Interaction issues with glassmorphism overlay / Interakciós problémák üvegmorfizmus réteggel
- TypeScript errors in FileInputNode / TypeScript hibák a FileInputNode-ban
- MoonshotAI proxy support / MoonshotAI proxy támogatás
- Node appearance inconsistencies / Csomópont megjelenés inkonzisztenciák
- Node background color issues / Csomópont háttérszín problémák
- Selection and layout improvements / Kiválasztás és elrendezés fejlesztések

### Known Issues / Ismert Problémák
- Diagonal node resizing may still have issues in some cases / Átlós csomópont átméretezésnek lehetnek problémái bizonyos esetekben
- UI consistency across different node types / UI konzisztencia különböző csomópont típusokon
- Performance with large workflows / Teljesítmény nagy munkafolyamatoknál
- Edge cases in error handling / Szélsőséges esetek hibakezelésben

---

## [1.0.0] - 2024-12-29

### Added / Hozzáadva
- Initial release / Kezdeti kiadás
- Core workflow editor functionality / Alapvető munkafolyamat-szerkesztő funkciók
- AI integration with Google Gemini / AI integráció Google Gemini-vel
- Basic documentation / Alapvető dokumentáció

---

## Links / Linkek

- [Implementation Summary](docs/changelog/implementation-summary.md) / [Megvalósítási összefoglaló](docs/changelog/implementation-summary.md)
- [Bug Fixes](docs/changelog/bug-fixes/) / [Hibajavítások](docs/changelog/bug-fixes/)
- [Roadmap](docs/plans/implementation-roadmap.md) / [Ütemterv](docs/plans/implementation-roadmap.md)
