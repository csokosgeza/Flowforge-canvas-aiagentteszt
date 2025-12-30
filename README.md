# FlowForge Canvas

## English

A React Flow-based visual workflow editor with infinite canvas support, enabling users to create AI-powered data pipelines by connecting nodes.

## Magyar

Egy React Flow alapú vizuális munkafolyamat-szerkesztő végtelen vászon támogatással, amely lehetővé teszi a felhasználók számára, hogy AI-alapú adatcsöveket hozzanak létre csomópontok összekötésével.

---

## ⚠️ Important Note / Fontos megjegyzés

### English
**This is a test project for evaluating a coding agent's capabilities.** The project contains the results of testing an AI coding agent with various development tasks. Many features are still under development, and there are known issues with:

- Node resizing functionality
- UI/UX appearance and consistency
- Edge cases and error handling
- Performance optimizations
- Additional features and enhancements

### Magyar
**Ez egy tesztprojekt egy kódoló AI képességeinek értékelésére.** A projekt tartalmazza egy AI kódoló ügynök tesztelésének eredményeit különféle fejlesztési feladatokkal. Számos funkció még fejlesztés alatt áll, és ismert problémák vannak:

- Csomópontok átméretezési funkciója
- Felhasználói felület megjelenése és konzisztenciája
- Szélsőséges esetek és hibakezelés
- Teljesítmény-optimalizációk
- További funkciók és fejlesztések

---

## Features / Funkciók

### Input Nodes / Bemeneti Csomópontok

- **Text Input / Szövegbemenet**: Enter text for AI processing / Szöveg megadása AI feldolgozáshoz
- **File Input / Fájlbemenet**: Upload multiple files (images, PDFs, text, HTML, JSON) / Több fájl feltöltése (képek, PDF-ek, szövegek, HTML, JSON)

### Processor Node / Feldolgozó Csomópont

- **Universal AI Node / Univerzális AI Csomópont**: Unified AI processor with multiple modes / Egyesített AI feldolgozó több móddal:
  - **Text Mode / Szöveges mód**: Text generation with optional web search grounding / Szöveggenerálás opcionális webes keresés alapú megalapozással
  - **Vision Mode / Látó mód**: Image/PDF analysis / Kép/PDF elemzés
  - **Image Mode / Képmód**: Text-to-image or image-to-image with aspect ratio support / Szövegből kép vagy képből kép képarány támogatással
  - **DOCX Mode / DOCX mód**: Document generation (coming soon / hamarosan)
  - **PDF Mode / PDF mód**: PDF generation (coming soon / hamarosan)

### Viewer Nodes / Megjelenítő Csomópontok

- **Text Viewer / Szövegmegjelenítő**: Display text with markdown rendering / Szöveg megjelenítése markdown rendereléssel
- **Image Viewer / Képmegjelenítő**: Display base64 images with zoom controls / Base64 képek megjelenítése nagyítási vezérlőkkel
- **HTML Viewer / HTML megjelenítő**: Display AI-generated HTML (sandboxed) / AI által generált HTML megjelenítése (izolált környezetben)

### Export Node / Exportáló Csomópont

- **DOCX Composer / DOCX Szerkesztő**: Generate Word documents from workflow outputs / Word dokumentumok generálása munkafolyamat kimeneteiből

### Advanced Features / Speciális Funkciók

- **Connected Variables / Kapcsolódó változók**: Reference upstream node values using `{{Node Label}}` syntax / Feljebb lévő csomópontok értékeinek hivatkozása `{{Csomópont neve}}` szintaxissal
- **Auto-Run / Automatikus futtatás**: Global toggle with node-level sync for cascading execution / Globális kapcsoló csomópontszintű szinkronizációval kaszkád végrehajtáshoz
- **Web Search Grounding / Webes keresés alapú megalapozás**: Optional web search with source citations / Opcionális webes keresés forráshivatkozásokkal
- **Aspect Ratio Support / Képarány támogatás**: Choose from 1:1, 3:4, 4:3, 9:16, 16:9 for images / Választás a következőkből képekhez: 1:1, 3:4, 4:3, 9:16, 16:9
- **Inline Label Editing / Címkék szerkesztése**: Click any node header to edit its label / Kattintson bármelyik csomópont fejlécére a címke szerkesztéséhez
- **Markdown Rendering / Markdown renderelés**: Beautiful markdown display with syntax highlighting / Szép markdown megjelenítés szintaxis kiemeléssel
- **Project Save/Load / Projekt mentés/betöltés**: Save and load complete workflows as JSON / Teljes munkafolyamatok mentése és betöltése JSON-ként
- **Drag & Drop / Húzd és ejtsd**: Load projects by dropping JSON files onto canvas / Projektek betöltése JSON fájlok vászonra dobásával

---

## Known Issues / Ismert problémák

### English
The following features are known to have issues and need further development:

1. **Node Resizing**: Diagonal resizing may cause nodes to move instead of just resizing
2. **UI Consistency**: Some nodes have inconsistent styling or appearance
3. **Edge Cases**: Not all edge cases are handled properly
4. **Performance**: Large workflows may experience performance issues
5. **Error Handling**: Some error scenarios may not be handled gracefully
6. **Documentation**: Documentation may be incomplete or outdated

### Magyar
A következő funkcióknál ismert problémák vannak és további fejlesztésre szorulnak:

1. **Csomópontok átméretezése**: Az átlós átméretezés okozhatja, hogy a csomópontok elmozdulnak az átméretezés helyett
2. **UI konzisztencia**: Néhány csomópontnak inkonzisztens stílusa vagy megjelenése van
3. **Szélsőséges esetek**: Nem minden szélsőséges esetet kezelnek megfelelően
4. **Teljesítmény**: Nagy munkafolyamatoknál teljesítményproblémák léphetnek fel
5. **Hibakezelés**: Néhány hiba forgatókönyv nem kerül megfelelően kezelésre
6. **Dokumentáció**: A dokumentáció lehet, hogy hiányos vagy elavult

---

## Setup Instructions / Telepítési utasítások

### Prerequisites / Előfeltételek

- A modern web browser (Chrome, Firefox, Safari, Edge) / Modern webböngésző
- A Google Gemini API key / Google Gemini API kulcs

### Installation / Telepítés

1. **Clone or download the project / Klónozza vagy töltse le a projektet**
   ```bash
   git clone <repository-url>
   cd flowforge
   ```

2. **Install dependencies / Telepítse a függőségeket**
   ```bash
   npm install
   ```

3. **Run development server / Futtassa a fejlesztői szervert**

   **Option 1: Using Vite (recommended / ajánlott)**
   ```bash
   npm run dev
   ```

   **Option 2: Using Python**
   ```bash
   python -m http.server 8000
   ```

   **Option 3: Using Node.js**
   ```bash
   npx serve
   ```

   **Option 4: Using PHP**
   ```bash
   php -S localhost:8000
   ```

4. **Open in browser / Nyissa meg böngészőben**
   ```
   http://localhost:8000
   ```

### API Key Setup / API Kulcs Beállítása

1. Click the **API Key** button in the toolbar / Kattintson az **API Key** gombra az eszköztáron
2. Enter your Google Gemini API key / Adja meg a Google Gemini API kulcsát
3. The key will be saved to localStorage for future sessions / A kulcs mentésre kerül a localStorage-ba jövőbeli munkamenetekhez

**Get your API key / Szerezze be API kulcsát**: https://makersuite.google.com/app/apikey

---

## Usage / Használat

### Creating a Workflow / Munkafolyamat létrehozása

1. **Add nodes / Adjon hozzá csomópontokat** using the toolbar buttons / az eszköztár gombjaival:
   - Click **+ Text** to add a text input node / Kattintson a **+ Text** gombra szövegbemeneti csomópont hozzáadásához
   - Click **+ File** to add a file input node / Kattintson a **+ File** gombra fájlbemeneti csomópont hozzáadásához
   - Click **+ AI** to add an AI processor node / Kattintson a **+ AI** gombra AI feldolgozó csomópont hozzáadásához
   - Click **+ Text View** to add a text viewer / Kattintson a **+ Text View** gombra szövegmegjelenítő hozzáadásához
   - Click **+ Image View** to add an image viewer / Kattintson a **+ Image View** gombra képmegjelenítő hozzáadásához
   - Click **+ HTML View** to add an HTML viewer / Kattintson a **+ HTML View** gombra HTML megjelenítő hozzáadásához
   - Click **+ DOCX** to add a DOCX composer / Kattintson a **+ DOCX** gombra DOCX szerkesztő hozzáadásához

2. **Connect nodes / Csatlakoztassa a csomópontokat** by dragging from the right handle of a node to the left handle of another node / a csomópont jobb fogantyújáról egy másik csomópont bal fogantyújára húzással

3. **Configure nodes / Konfigurálja a csomópontokat**:
   - Click node headers to edit labels / Kattintson a csomópont fejléceire a címkék szerkesztéséhez
   - Enter text in input nodes / Adjon meg szöveget a bemeneti csomópontokban
   - Upload files in file input nodes / Töltsön fel fájlokat a fájlbemeneti csomópontokban
   - Configure AI processor mode and options / Konfigurálja az AI feldolgozó módját és beállításait
   - Use `{{Node Label}}` to reference upstream values / Használja a `{{Csomópont neve}}` szintaxist a feljebb lévő értékek hivatkozásához

4. **Run the workflow / Futtassa a munkafolyamatot**:
   - Click **RUN** on AI processor nodes / Kattintson a **RUN** gombra az AI feldolgozó csomópontokon
   - Or enable **Auto-Run** for automatic cascading execution / Vagy engedélyezze az **Auto-Run** funkciót automatikus kaszkád végrehajtáshoz

---

## Technology Stack / Technológiai verem

- **React 19.2.3**: UI framework / UI keretrendszer
- **React Flow 11.11.4**: Node-based visual editor / Csomópont-alapú vizuális szerkesztő
- **@google/genai 1.34.0**: Gemini AI API client / Gemini AI API kliens
- **marked 15.0.0**: Markdown rendering / Markdown renderelés
- **docx 9.1.0**: DOCX document generation / DOCX dokumentum generálás
- **file-saver 2.0.5**: File download handling / Fájlletöltés kezelése
- **Tailwind CSS**: UI styling / UI stílusok

---

## License / Licenc

This project is licensed under the Creative Commons Attribution-NonCommercial 4.0 International License (CC BY-NC 4.0).

### English
This software is provided for educational, personal, and non-commercial use only. Any use for business, commercial, or profit-making purposes is strictly prohibited without explicit written permission from the copyright holders.

### Magyar
Ez a szoftver oktatási, személyes és nem kereskedelmi célokra került biztosításra. Bármilyen üzleti, kereskedelmi vagy profitot termelő célú felhasználás szigorúan tilos a szerzői jogtulajdonosok kifejezett írásos engedélye nélkül.

---

## Contributing / Közreműködés

Contributions are welcome! Please read our [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

A közreműködéseket szívesen fogadjuk! Kérjük, olvassa el a [CONTRIBUTING.md](CONTRIBUTING.md) fájlt az irányelvekért.

---

## Documentation / Dokumentáció

- [Getting Started](docs/user-guide/getting-started.md) / [Kezdeti lépések](docs/user-guide/getting-started.md)
- [Node Reference](docs/user-guide/node-reference.md) / [Csomópont referencia](docs/user-guide/node-reference.md)
- [Examples](docs/user-guide/examples.md) / [Példák](docs/user-guide/examples.md)
- [Architecture](docs/developer-guide/architecture.md) / [Architektúra](docs/developer-guide/architecture.md)
- [Implementation Roadmap](docs/plans/implementation-roadmap.md) / [Megvalósítási ütemterv](docs/plans/implementation-roadmap.md)

---

## Support / Támogatás

For issues or questions:

Problémák vagy kérdések esetén:

1. Check the troubleshooting section / Ellenőrizze a hibaelhárítási részt
2. Review browser console for errors / Ellenőrizze a böngésző konzolját hibákért
3. Verify API key and permissions / Ellenőrizze az API kulcsot és engedélyeket
4. Open an issue on GitHub / Nyisson egy issue-t a GitHub-on

---

## Credits / Köszönet

Built with:

Készült:

- React Flow for the visual editor / a vizuális szerkesztőért
- Google Gemini AI for AI capabilities / az AI képességekért
- Modern web technologies for a seamless experience / modern webtechnológiák a zökkenőmentes élményért

---

## Test Agent Information / Teszt Ügynök Információ

### English
This project was created as a test to evaluate the capabilities of an AI coding agent. The codebase represents the agent's attempt to implement a complex visual workflow editor with AI integration. Many features are functional, but there are areas that require further development and refinement.

### Magyar
Ez a projekt egy tesztként jött létre egy AI kódoló ügynök képességeinek értékelésére. A kódbázis az ügynök kísérlete egy komplex vizuális munkafolyamat-szerkesztő megvalósítására AI integrációval. Számos funkció működőképes, de vannak területek, amelyek további fejlesztést és finomítást igényelnek.
