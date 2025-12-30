# NeuroFlow Canvas Documentation / NeuroFlow Canvas Dokumentáció

## English
Welcome to the NeuroFlow Canvas documentation. This documentation covers all aspects of the project, from user guides to developer documentation.

## Magyar
Üdvözöljük a NeuroFlow Canvas dokumentációjában. Ez a dokumentáció a projekt minden aspektusát lefedi, a felhasználói útmutatóktól a fejlesztői dokumentációig.

---

## Table of Contents / Tartalomjegyzék

### User Guide / Felhasználói Útmutató

- [Getting Started](user-guide/getting-started.md) / [Kezdeti lépések](user-guide/getting-started.md)
- [Node Reference](user-guide/node-reference.md) / [Csomópont referencia](user-guide/node-reference.md)
- [Examples](user-guide/examples.md) / [Példák](user-guide/examples.md)
- [Quick Reference](user-guide/quick-reference.md) / [Gyors referencia](user-guide/quick-reference.md)

### Developer Guide / Fejlesztői Útmutató

- [Architecture](developer-guide/architecture.md) / [Architektúra](developer-guide/architecture.md)
- [Component Specs](developer-guide/component-specs.md) / [Komponens specifikációk](developer-guide/component-specs.md)
- [Contributing](../CONTRIBUTING.md) / [Közreműködés](../CONTRIBUTING.md)

### Features / Funkciók

- [Glassmorphism UI](features/glassmorphism-ui.md) / [Üvegmorfizmus UI](features/glassmorphism-ui.md)
- [Logic Nodes](features/logic-nodes.md) / [Logikai csomópontok](features/logic-nodes.md)
- [Advanced Variables](features/advanced-variables.md) / [Speciális változók](features/advanced-variables.md)
- [Local Persistence](features/local-persistence.md) / [Helyi megőrzés](features/local-persistence.md)
- [Multimodal Enhancements](features/multimodal-enhancements.md) / [Multimodális fejlesztések](features/multimodal-enhancements.md)
- [Multi-LLM Integration](features/multi-llm-integration.md) / [Több-LLM integráció](features/multi-llm-integration.md)
- [Secure API Key Storage](features/secure-api-key-storage.md) / [Biztonságos API kulcs tárolás](features/secure-api-key-storage.md)
- [Advanced Nodes](features/advanced-nodes.md) / [Speciális csomópontok](features/advanced-nodes.md)
- [LiteLLM Integration](features/litellm-integration.md) / [LiteLLM integráció](features/litellm-integration.md)
- [Settings Page](features/settings-page.md) / [Beállítások oldal](features/settings-page.md)

### Changelog / Változási napló

- [Implementation Summary](changelog/implementation-summary.md) / [Megvalósítási összefoglaló](changelog/implementation-summary.md)
- [Selection, Layout & Resizing Improvements](changelog/selection-layout-resizing.md) / [Kiválasztás, elrendezés és átméretezési fejlesztések](changelog/selection-layout-resizing.md)

#### Bug Fixes / Hibajavítások

- [FileInputNode TypeScript Error](changelog/bug-fixes/fileinputnode-typescript-error.md)
- [Interaction Issues](changelog/bug-fixes/interaction-issues.md)
- [MoonshotAI Proxy Support](changelog/bug-fixes/moonshotai-proxy-support.md)
- [Node Resize Bug](changelog/bug-fixes/node-resize-bug.md)
- [Node Appearance Inconsistency](changelog/bug-fixes/node-appearance-inconsistency.md)
- [Node Background Color](changelog/bug-fixes/node-background-color.md)
- [Node Background Fix](changelog/bug-fixes/node-background-fix.md)

### Plans / Tervek

- [Implementation Plan](plans/implementation-plan.md) / [Megvalósítási terv](plans/implementation-plan.md)
- [Implementation Roadmap](plans/implementation-roadmap.md) / [Megvalósítási ütemterv](plans/implementation-roadmap.md)
- [NeuroFlow Enhancement](plans/neuroflow-enhancement.md) / [NeuroFlow fejlesztés](plans/neuroflow-enhancement.md)
- [Canvas Enhancement](plans/canvas-enhancement.md) / [Vászon fejlesztés](plans/canvas-enhancement.md)
- [Node Standardization](plans/node-standardization.md) / [Csomópont szabványosítás](plans/node-standardization.md)

---

## Quick Links / Gyorslinkek

### For Users / Felhasználóknak

- [Quick Start Guide](../README.md#setup-instructions--telepítési-utasítások)
- [Node Reference](user-guide/node-reference.md)
- [Example Workflows](user-guide/examples.md)

### For Developers / Fejlesztőknek

- [Architecture Overview](developer-guide/architecture.md)
- [Contributing Guidelines](../CONTRIBUTING.md)
- [Project Structure](../README.md#development--fejlesztés)

### For Testing / Teszteléshez

- [Known Issues](../README.md#known-issues--ismert-problémák)
- [Bug Reports](changelog/bug-fixes/)
- [Implementation Summary](changelog/implementation-summary.md)

---

## Project Context / Projekt Kontextus

### English
This project is a test to evaluate the capabilities of an AI coding agent. The codebase represents the agent's attempt to implement a complex visual workflow editor with AI integration. Many features are functional, but there are areas that require further development and refinement.

### Magyar
Ez a projekt egy tesztként jött létre egy AI kódoló ügynök képességeinek értékelésére. A kódbázis az ügynök kísérlete egy komplex vizuális munkafolyamat-szerkesztő megvalósítására AI integrációval. Számos funkció működőképes, de vannak területek, amelyek további fejlesztést és finomítást igényelnek.

---

## Documentation Structure / Dokumentáció Struktúra

```
docs/
├── user-guide/          # User-facing documentation / Felhasználói dokumentáció
│   ├── getting-started.md
│   ├── node-reference.md
│   ├── examples.md
│   └── quick-reference.md
├── developer-guide/     # Developer documentation / Fejlesztői dokumentáció
│   ├── architecture.md
│   ├── component-specs.md
│   └── architecture-detailed.md
├── features/            # Feature-specific guides / Funkció-specifikus útmutatók
│   ├── glassmorphism-ui.md
│   ├── logic-nodes.md
│   ├── advanced-variables.md
│   ├── local-persistence.md
│   ├── multimodal-enhancements.md
│   ├── multi-llm-integration.md
│   ├── secure-api-key-storage.md
│   ├── advanced-nodes.md
│   ├── litellm-integration.md
│   └── settings-page.md
├── changelog/           # Change history and bug fixes / Változási napló és hibajavítások
│   ├── implementation-summary.md
│   ├── selection-layout-resizing.md
│   └── bug-fixes/
│       ├── fileinputnode-typescript-error.md
│       ├── interaction-issues.md
│       ├── moonshotai-proxy-support.md
│       ├── node-resize-bug.md
│       ├── node-appearance-inconsistency.md
│       ├── node-background-color.md
│       └── node-background-fix.md
└── plans/              # Future plans and roadmaps / Jövőbeli tervek és ütemtervek
    ├── implementation-plan.md
    ├── implementation-roadmap.md
    ├── neuroflow-enhancement.md
    ├── canvas-enhancement.md
    └── node-standardization.md
```

---

## Getting Help / Segítség kérése

### English
If you need help or have questions:

1. Check the relevant documentation section
2. Review the [Troubleshooting](../README.md#troubleshooting) section in the main README
3. Check browser console for errors
4. Open an issue on GitHub with detailed information

### Magyar
Ha segítségre van szüksége vagy kérdése van:

1. Ellenőrizze a megfelelő dokumentációs részt
2. Tekintse át a [Hibaelhárítás](../README.md#troubleshooting) részt a fő README-ben
3. Ellenőrizze a böngésző konzolját hibákért
4. Nyisson egy issue-t a GitHub-on részletes információkkal

---

## Contributing to Documentation / Dokumentációhoz való hozzájárulás

### English
Found an error or want to improve the documentation? Contributions are welcome! Please:

1. Fork the repository
2. Make your changes
3. Submit a pull request with a clear description

### Magyar
Talált hibát vagy szeretné javítani a dokumentációt? A közreműködéseket szívesen fogadjuk! Kérjük:

1. Klónozza a repository-t
2. Végezze el a módosításokat
3. Küldjön be egy pull requestet egyértelmű leírással

---

**Last Updated / Utolsó frissítés**: 2024-12-29
