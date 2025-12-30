# NeuroFlow Canvas Architecture / Architektúra

## English
This document describes the architecture and technical design of NeuroFlow Canvas.

## Magyar
Ez a dokumentum a NeuroFlow Canvas architektúráját és technikai tervezését írja le.

---

## Overview / Áttekintés

### English
NeuroFlow Canvas is a React-based visual workflow editor built on top of React Flow. It provides an infinite canvas where users can create AI-powered data pipelines by connecting various types of nodes.

### Magyar
A NeuroFlow Canvas egy React-alapú vizuális munkafolyamat-szerkesztő, amely a React Flow-ra épül. Egy végtelen vászont biztosít, ahol a felhasználók AI-alapú adatcsöveket hozhatnak létre különféle típusú csomópontok összekötésével.

---

## Project Structure / Projektstruktúra

```
neuroflow/
├── components/          # React components / React komponensek
│   ├── nodes/          # Node components / Csomópont komponensek
│   ├── edges/          # Edge components / Él komponensek
│   └── ...             # Other UI components / Egyéb UI komponensek
├── services/           # Business logic services / Üzleti logikai szolgáltatások
├── styles/             # CSS styles / CSS stílusok
├── utils/              # Utility functions / Segédfüggvények
├── hooks/              # Custom React hooks / Egyedi React hookok
├── server/             # Server-side code / Szerver oldali kód
├── docs/               # Documentation / Dokumentáció
├── App.tsx             # Main application component / Fő alkalmazás komponens
├── index.tsx           # Entry point / Belépési pont
└── types.ts            # TypeScript type definitions / TypeScript típusdefiníciók
```

---

## Core Components / Alapvető Komponensek

### App.tsx

**English**: The main application component that manages the React Flow canvas, node registry, and global state.

**Magyar**: A fő alkalmazás komponens, amely a React Flow vásznat, a csomópont regisztrációt és a globális állapotot kezeli.

**Key Responsibilities / Főbb felelősségek**:
- Canvas initialization / Vászon inicializálása
- Node type registration / Csomópont típusok regisztrációja
- Edge type registration / Él típusok regisztrációja
- Global state management / Globális állapotkezelés
- Event handling / Eseménykezelés
- Auto-layout functionality / Automatikus elrendezés funkció

---

### Node Components / Csomópont Komponensek

**English**: Each node type has its own component in `components/nodes/`.

**Magyar**: Minden csomópont típusnak saját komponense van a `components/nodes/` mappában.

**Available Nodes / Elérhető Csomópontok**:
- `TextInputNode.tsx` - Text input / Szövegbemenet
- `FileInputNode.tsx` - File upload / Fájlfeltöltés
- `UniversalAINode.tsx` - AI processor / AI feldolgozó
- `ViewerNodes.tsx` - Various viewers / Különféle megjelenítők
- `DocxComposerNode.tsx` - DOCX generator / DOCX generátor
- `MemoryNode.tsx` - Conversation memory / Beszélgetés memória
- `OCRNode.tsx` - OCR processing / OCR feldolgozás
- `VectorStoreNode.tsx` - Vector embeddings / Vektor beágyazások
- `ConditionNode.tsx` - Conditional logic / Feltételes logika
- `VariableNode.tsx` - Variable management / Változókezelés
- `WebhookNode.tsx` - HTTP requests / HTTP kérések

---

### Edge Components / Él Komponensek

**English**: Edges connect nodes and define data flow between them.

**Magyar**: Az élek összekötik a csomópontokat és meghatározzák az adatáramlást köztük.

**Available Edges / Elérhető Élek**:
- `ButtonEdge.tsx` - Standard edge with delete button / Törlő gombbal rendelkező szabványos él
- `AnimatedEdge.tsx` - Animated edge for visual feedback / Vizuális visszajelzést nyújtó animált él

---

## Services / Szolgáltatások

### AI Services / AI Szolgáltatások

**English**: Services for interacting with AI models.

**Magyar**: Szolgáltatások AI modellekkel való interakcióhoz.

- `geminiService.ts` - Google Gemini API integration / Google Gemini API integráció
- `unifiedLLMService.ts` - Unified LLM interface / Egyesített LLM interfész
- `litellmService.ts` - LiteLLM proxy integration / LiteLLM proxy integráció
- `ollamaService.ts` - Ollama local models / Ollama helyi modellek

### Data Services / Adat Szolgáltatások

**English**: Services for data storage and retrieval.

**Magyar**: Szolgáltatások adattároláshoz és -visszakereséshez.

- `memoryService.ts` - Conversation memory / Beszélgetés memória
- `vectorStoreService.ts` - Vector embeddings and search / Vektor beágyazások és keresés
- `indexedDBService.ts` - Local database storage / Helyi adatbázis tárolás
- `settingsStorageService.ts` - Settings persistence / Beállítások megőrzése

### Utility Services / Segéd Szolgáltatások

**English**: Supporting services for specific functionality.

**Magyar**: Támogató szolgáltatások specifikus funkciókhoz.

- `ocrService.ts` - OCR processing / OCR feldolgozás
- `encryptionService.ts` - Data encryption / Adattitkosítás
- `secureStorageService.ts` - Secure data storage / Biztonságos adattárolás

---

## State Management / Állapotkezelés

**English**: NeuroFlow uses React's built-in state management with hooks.

**Magyar**: A NeuroFlow a React beépített állapotkezelését használja hookokkal.

**Key State Variables / Főbb Állapotváltozók**:
- `nodes` - Array of all nodes / Minden csomópont tömbje
- `edges` - Array of all edges / Minden él tömbje
- `selectedNodes` - Currently selected nodes / Jelenleg kiválasztott csomópontok
- `apiKey` - API key for AI services / API kulcs AI szolgáltatásokhoz
- `autoRun` - Global auto-run toggle / Globális automatikus futtatás kapcsoló

---

## Data Flow / Adatáramlás

**English**: Data flows from right handle (output) of one node to left handle (input) of another node.

**Magyar**: Az adatok a csomópont jobb fogantyújától (kimenet) egy másik csomópont bal fogantyújáig (bemenet) folynak.

**Flow Process / Áramlási Folyamat**:
1. User enters data in input node / Felhasználó adatot visz be bemeneti csomópontba
2. Data is stored in node's `data` property / Adatok tárolása a csomópont `data` tulajdonságában
3. User runs processor node / Felhasználó futtatja a feldolgozó csomópontot
4. Processor reads connected node data / Feldolgozó beolvassa a kapcsolt csomópont adatait
5. Variables are resolved using `{{Node Label}}` syntax / Változók feloldása `{{Csomópont neve}}` szintaxissal
6. AI service processes the data / AI szolgáltatás feldolgozza az adatokat
7. Result is stored in processor node's `data` property / Eredmény tárolása a feldolgozó csomópont `data` tulajdonságában
8. Downstream nodes can access the result / Lefelé lévő csomópontok hozzáférhetnek az eredményhez

---

## Variable Resolution / Változó Feloldás

**English**: Variables are resolved using the `{{Node Label}}` syntax.

**Magyar**: A változók a `{{Csomópont neve}}` szintaxissal oldódnak fel.

**Implementation / Megvalósítás**:
```typescript
// Example / Példa
const prompt = "Summarize this: {{My Text Input}}";
// Resolved to / Feloldva:
// "Summarize this: [actual text from My Text Input node]"
```

**Service / Szolgáltatás**: `variableResolver.ts`

---

## Canvas Features / Vászon Funkciók

### Infinite Canvas / Végtelen Vászon

**English**: The canvas can be panned infinitely in all directions.

**Magyar**: A vászon végtelenül eltolható minden irányban.

### Zoom / Nagyítás

**English**: Zoom from 10% to 500% with smooth transitions.

**Magyar**: Nagyítás 10%-tól 500%-ig sima átmenetekkel.

### Auto-Layout / Automatikus Elrendezés

**English**: Automatic node arrangement using Dagre library.

**Magyar**: Automatikus csomópont elrendezés a Dagre könyvtár használatával.

**Algorithm / Algoritmus**:
- Direction: Left to Right / Irány: Balról jobbra
- Node spacing: 100px / Csomópont távolság: 100px
- Rank spacing: 200px / Szint távolság: 200px

---

## Styling / Stílusok

### Glassmorphism Design / Üvegmorfizmus Dizájn

**English**: The UI uses a glassmorphism design system with translucent backgrounds and blur effects.

**Magyar**: A felhasználói felület egy üvegmorfizmus dizájnszrendszert használ átlátszó hátterekkel és elmosás effektekkel.

**File / Fájl**: `styles/glassmorphism.css`

**Key Features / Főbb Funkciók**:
- Translucent backgrounds / Átlátszó hátterek
- Blur effects / Elmosás effektek
- Subtle borders / Finom keretek
- Smooth animations / Sima animációk
- Consistent color scheme / Konzisztens színséma

---

## Security Considerations / Biztonsági Megfontolások

### English
- API keys stored in localStorage (consider environment variables for production)
- HTML viewer uses sandboxed iframe
- File inputs validate MIME types
- Rate limiting recommended for API calls

### Magyar
- API kulcsok localStorage-ban tárolva (környezeti változók javasoltak éles környezetben)
- HTML megjelenítő izolált iframe-et használ
- Fájlbemenetek MIME típusokat validálnak
- Ráta korlátozás javasolt API hívásokhoz

---

## Performance Considerations / Teljesítményi Megfontolások

### English
- React Flow handles large graphs efficiently
- Virtual scrolling for large node counts (future enhancement)
- Lazy loading for heavy components (future enhancement)
- Debouncing for auto-run to prevent excessive API calls

### Magyar
- A React Flow hatékonyan kezeli a nagy gráfokat
- Virtuális görgetés nagy csomópontszámhoz (jövőbeli fejlesztés)
- Lusta betöltés nehéz komponensekhez (jövőbeli fejlesztés)
- Debouncing automatikus futtatáshoz a túlzott API hívások megelőzésére

---

## Future Enhancements / Jövőbeli Fejlesztések

### English
- Graph execution mode (topological run, dependency-aware)
- Advanced HTML→PDF rendering
- Asset pipeline with URL/binary handling
- More export formats (PPTX, Excel, etc.)
- Node templates library
- Collaboration features
- Automated testing
- Performance profiling

### Magyar
- Gráf végrehajtási mód (topológiai futtatás, függőség-tudatos)
- Fejlett HTML→PDF renderelés
- Eszközcsővezeték URL/bináris kezeléssel
- Több export formátum (PPTX, Excel, stb.)
- Csomópont sablon könyvtár
- Együttműködési funkciók
- Automatizált tesztelés
- Teljesítmény profilozás

---

## Known Issues / Ismert Problémák

### English
See the main [README.md](../../README.md#known-issues) for a list of known issues and areas requiring development.

### Magyar
Lásd a fő [README.md](../../README.md#known-issues) fájlt az ismert problémák és fejlesztést igénylő területek listájáért.

---

## Contributing / Közreműködés

**English**: See [CONTRIBUTING.md](../../CONTRIBUTING.md) for guidelines on contributing to the project.

**Magyar**: Lásd a [CONTRIBUTING.md](../../CONTRIBUTING.md) fájlt a projekthez való közreműködés irányelveiért.
