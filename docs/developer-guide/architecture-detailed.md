# NeuroFlow Canvas - System Architecture

## High-Level Architecture

```mermaid
graph TB
    subgraph "User Interface Layer"
        Toolbar[Toolbar - Node Creation]
        Canvas[React Flow Canvas]
        NodeComponents[Node Components]
    end

    subgraph "Application Layer"
        AppState[App.tsx - State Management]
        NodeRegistry[Node Registry]
        AutoRunController[Auto-Run Controller]
        ProjectManager[Project Save/Load]
    end

    subgraph "Service Layer"
        GeminiService[Gemini AI Service]
        VariableResolver[Variable Resolver]
        DataFlowManager[Data Flow Manager]
    end

    subgraph "External Services"
        GeminiAPI[Gemini API]
        GoogleSearch[Google Search API]
    end

    Toolbar --> AppState
    Canvas --> AppState
    NodeComponents --> AppState
    AppState --> NodeRegistry
    AppState --> AutoRunController
    AppState --> ProjectManager
    NodeComponents --> VariableResolver
    NodeComponents --> DataFlowManager
    VariableResolver --> GeminiService
    DataFlowManager --> GeminiService
    GeminiService --> GeminiAPI
    GeminiService --> GoogleSearch
```

## Node Type Hierarchy

```mermaid
graph LR
    subgraph "Input Nodes"
        TextInput[TextInputNode]
        FileInput[FileInputNode]
    end

    subgraph "Processor Nodes"
        UniversalAI[UniversalAINode]
    end

    subgraph "Viewer Nodes"
        TextViewer[TextViewer]
        ImageViewer[ImageViewer]
        HTMLViewer[HTMLViewer]
    end

    subgraph "Export Nodes"
        DocxComposer[DocxComposerNode]
    end

    TextInput --> UniversalAI
    FileInput --> UniversalAI
    UniversalAI --> TextViewer
    UniversalAI --> ImageViewer
    UniversalAI --> HTMLViewer
    UniversalAI --> DocxComposer
    TextInput --> DocxComposer
    FileInput --> DocxComposer
```

## Data Flow Architecture

```mermaid
sequenceDiagram
    participant User
    participant InputNode
    participant ProcessorNode
    participant ViewerNode
    participant GeminiService
    participant GeminiAPI

    User->>InputNode: Enter text/upload file
    InputNode->>ProcessorNode: Edge connection
    User->>ProcessorNode: Click RUN
    ProcessorNode->>ProcessorNode: Collect inputs from edges
    ProcessorNode->>ProcessorNode: Resolve variables {{Label}}
    ProcessorNode->>GeminiService: generateText/analyzeVision/generateImage
    GeminiService->>GeminiAPI: API call
    GeminiAPI-->>GeminiService: Response
    GeminiService-->>ProcessorNode: Result
    ProcessorNode->>ProcessorNode: Update data.value
    ViewerNode->>ProcessorNode: Pull data from source
    ProcessorNode-->>ViewerNode: Return data.value
    ViewerNode->>User: Display result
```

## Auto-Run Cascade Flow

```mermaid
graph TD
    A[Node A Changes] -->|Auto-Run ON| B[Node B syncEnabled?]
    B -->|Yes| C{B Loading?}
    B -->|No| D[Stop Cascade]
    C -->|Yes| E[Queue Pending]
    C -->|No| F[Debounce 400-1000ms]
    F --> G[Run Node B]
    E -->|Loading False| G
    G --> H[B Changes]
    H -->|Auto-Run ON| I[Node C syncEnabled?]
    I -->|Yes| J{C Loading?}
    I -->|No| D
    J -->|Yes| K[Queue Pending]
    J -->|No| L[Debounce]
    L --> M[Run Node C]
    K -->|Loading False| M
    M --> N[C Changes]
    N -->|Auto-Run ON| O[Continue Cascade]
```

## Universal AI Node Mode Architecture

```mermaid
graph TB
    subgraph "UniversalAINode"
        ModeSelector[Mode Selector]
        
        subgraph "Text Mode"
            TextPrompt[Text Prompt]
            TextSearch[Web Search Toggle]
            TextVariables[Connected Variables]
        end
        
        subgraph "Vision Mode"
            VisionPrompt[Image/PDF Prompt]
            VisionVariables[Connected Variables]
        end
        
        subgraph "Image Mode"
            ImagePrompt[Image Prompt]
            ImageRatio[Aspect Ratio Selector]
            ImageSearch[Web Search Toggle]
            ImageVariables[Connected Variables]
        end
        
        subgraph "Docx Mode"
            DocxPrompt[Document Instruction]
            DocxVariables[Connected Variables]
        end
        
        subgraph "PDF Mode"
            PDFPrompt[Document Instruction]
            PDFVariables[Connected Variables]
        end
    end
    
    ModeSelector --> TextMode
    ModeSelector --> VisionMode
    ModeSelector --> ImageMode
    ModeSelector --> DocxMode
    ModeSelector --> PDFMode
```

## Project Save/Load Architecture

```mermaid
graph LR
    subgraph "Save Flow"
        AppState[App State]
        Serializer[Serialize State]
        JSON[JSON String]
        Download[Download .json]
        
        AppState --> Serializer
        Serializer --> JSON
        JSON --> Download
    end
    
    subgraph "Load Flow"
        Upload[Upload .json]
        Parser[Parse JSON]
        Validator[Validate Schema]
        Restorer[Restore State]
        Decorator[Decorate Callbacks]
        AppState2[App State]
        
        Upload --> Parser
        Parser --> Validator
        Validator --> Restorer
        Restorer --> Decorator
        Decorator --> AppState2
    end
    
    subgraph "Drag & Drop Flow"
        Drop[Drop JSON on Canvas]
        Validator2[Validate Schema]
        Restorer2[Restore State]
        Decorator2[Decorate Callbacks]
        AppState3[App State]
        
        Drop --> Validator2
        Validator2 --> Restorer2
        Restorer2 --> Decorator2
        Decorator2 --> AppState3
    end
```

## Variable Resolution System

```mermaid
graph TD
    ProcessorNode[Processor Node]
    InputEdges[Incoming Edges]
    SourceNodes[Source Nodes]
    VariableMap[Label → Value Map]
    Prompt[Prompt with {{Label}}]
    ResolvedPrompt[Resolved Prompt]
    
    ProcessorNode --> InputEdges
    InputEdges --> SourceNodes
    SourceNodes --> VariableMap
    VariableMap --> Prompt
    Prompt --> ResolvedPrompt
    ResolvedPrompt --> GeminiService
    
    style ProcessorNode fill:#e1f5ff
    style VariableMap fill:#fff4e1
    style ResolvedPrompt fill:#e1ffe1
```

## Multimodal Data Handling

```mermaid
graph LR
    subgraph "Input"
        Text[Text Content]
        Images[Images base64]
        PDFs[PDFs base64]
    end
    
    subgraph "Processing"
        Prompt[Main Prompt]
        InlineData[inlineData Parts]
        Parts[Combined Parts]
    end
    
    subgraph "Gemini API"
        APIRequest[API Request]
    end
    
    Text --> Prompt
    Images --> InlineData
    PDFs --> InlineData
    Prompt --> Parts
    InlineData --> Parts
    Parts --> APIRequest
    
    style InlineData fill:#ffe1e1
    style Parts fill:#e1ffe1
```

## Component Interaction Map

```mermaid
graph TB
    App[App.tsx]
    
    subgraph "Node Components"
        TIN[TextInputNode]
        FIN[FileInputNode]
        UAI[UniversalAINode]
        TVN[TextViewer]
        IVN[ImageViewer]
        HVN[HTMLViewer]
        DCN[DocxComposerNode]
    end
    
    subgraph "Edge Components"
        BE[ButtonEdge]
    end
    
    subgraph "Services"
        GS[GeminiService]
    end
    
    App --> TIN
    App --> FIN
    App --> UAI
    App --> TVN
    App --> IVN
    App --> HVN
    App --> DCN
    App --> BE
    
    UAI --> GS
    DCN --> GS
    
    TIN -.->|Edge| UAI
    FIN -.->|Edge| UAI
    UAI -.->|Edge| TVN
    UAI -.->|Edge| IVN
    UAI -.->|Edge| HVN
    UAI -.->|Edge| DCN
```

## State Management Flow

```mermaid
graph LR
    subgraph "Local Node State"
        NodeData[NodeData Object]
        Label[label]
        Value[value]
        Files[files]
        Prompt[prompt]
        AspectRatio[aspectRatio]
        UseSearch[useSearch]
        SyncEnabled[syncEnabled]
    end
    
    subgraph "Global App State"
        Nodes[nodes array]
        Edges[edges array]
        AutoRun[autoRun boolean]
    end
    
    subgraph "Callbacks"
        OnDataUpdate[onDataUpdate]
        OnDelete[onDelete]
    end
    
    NodeData --> OnDataUpdate
    OnDataUpdate --> Nodes
    Nodes --> AutoRun
    AutoRun --> NodeData
    
    style OnDataUpdate fill:#ffe1e1
    style Nodes fill:#e1f5ff
```

## Error Handling Strategy

```mermaid
graph TD
    APIError[API Error]
    ValidationError[Validation Error]
    NetworkError[Network Error]
    FileError[File Error]
    
    APIError -->|Retry| RetryLogic[Retry Logic]
    APIError -->|Max Retries| UserError[Show User Error]
    
    ValidationError -->|Fix| ValidationFix[Fix Data]
    ValidationError -->|Cannot Fix| UserError
    
    NetworkError -->|Reconnect| Reconnect[Reconnect]
    NetworkError -->|Failed| UserError
    
    FileError -->|Retry| FileRetry[Retry Upload]
    FileError -->|Invalid| UserError
    
    style UserError fill:#ffe1e1
    style RetryLogic fill:#fff4e1
```

## Performance Optimization Points

```mermaid
graph TB
    subgraph "Debounce"
        AutoRun[Auto-Run]
        DebounceTimer[400-1000ms Timer]
    end
    
    subgraph "Memoization"
        VariableResolution[Variable Resolution]
        useMemo[useMemo Hook]
    end
    
    subgraph "Smart Queue"
        PendingUpdates[Pending Updates]
        LoadingCheck[Loading State Check]
    end
    
    AutoRun --> DebounceTimer
    VariableResolution --> useMemo
    PendingUpdates --> LoadingCheck
    
    style DebounceTimer fill:#e1ffe1
    style useMemo fill:#e1ffe1
    style LoadingCheck fill:#e1ffe1
```

## Security Layers

```mermaid
graph LR
    subgraph "Input Validation"
        FileMIME[MIME Type Check]
        FileSize[File Size Limit]
        InputSanitize[Input Sanitization]
    end
    
    subgraph "Output Security"
        HTMLSandbox[HTML Sandbox]
        XSSPrevention[XSS Prevention]
        ContentSecurity[Content Security Policy]
    end
    
    subgraph "API Security"
        APIKey[API Key Management]
        RateLimit[Rate Limiting]
        ErrorHandling[Error Handling]
    end
    
    FileMIME --> HTMLSandbox
    FileSize --> RateLimit
    InputSanitize --> XSSPrevention
    HTMLSandbox --> ContentSecurity
    APIKey --> ErrorHandling
    
    style HTMLSandbox fill:#ffe1e1
    style APIKey fill:#ffe1e1
```

## Testing Strategy

```mermaid
graph TB
    subgraph "Unit Tests"
        NodeTests[Node Component Tests]
        ServiceTests[Service Layer Tests]
        UtilTests[Utility Tests]
    end
    
    subgraph "Integration Tests"
        WorkflowTests[Workflow Tests]
        DataFlowTests[Data Flow Tests]
        SaveLoadTests[Save/Load Tests]
    end
    
    subgraph "E2E Tests"
        TextAITest[Text → AI → Viewer]
        ImageEditTest[Image Edit Workflow]
        HTMLDocxTest[HTML → DOCX]
        AutoRunTest[Auto-Run Cascade]
    end
    
    NodeTests --> WorkflowTests
    ServiceTests --> DataFlowTests
    WorkflowTests --> TextAITest
    DataFlowTests --> AutoRunTest
    
    style TextAITest fill:#e1ffe1
    style ImageEditTest fill:#e1ffe1
    style HTMLDocxTest fill:#e1ffe1
    style AutoRunTest fill:#e1ffe1
```

## Deployment Architecture

```mermaid
graph LR
    subgraph "Development"
        LocalDev[Local Development]
        ESM[ESM Modules]
        CDN[CDN Dependencies]
    end
    
    subgraph "Production"
        StaticFiles[Static Files]
        CDN2[CDN Hosting]
        Browser[User Browser]
    end
    
    LocalDev --> ESM
    ESM --> CDN
    StaticFiles --> CDN2
    CDN2 --> Browser
    
    style Browser fill:#e1ffe1
    style CDN2 fill:#fff4e1
```

## Key Design Decisions

1. **ESM Import Map**: Enables direct CDN imports without build tools
2. **Viewer Pull Model**: Eliminates data redundancy, ensures freshness
3. **Universal AI Node**: Simplifies UI, reduces code duplication
4. **InlineData Parts**: Protects against token limits for multimodal content
5. **Auto-Run with Smart Queue**: Prevents API spam while maintaining responsiveness
6. **Variable Resolution**: Enables dynamic workflow composition
7. **Project JSON Persistence**: Enables workflow sharing and backup
8. **Drag & Drop Loading**: Improves UX for loading saved projects
9. **Markdown Rendering**: Enhances readability of AI outputs
10. **Aspect Ratio Support**: Provides flexibility in image generation

## Technology Rationale

- **React 19**: Latest features, improved performance
- **React Flow 11**: Mature, stable node-based editor
- **Gemini API**: Strong multimodal capabilities, good pricing
- **marked**: Lightweight markdown parser
- **docx**: Reliable DOCX generation
- **file-saver**: Cross-browser file download support
- **Tailwind**: Rapid UI development
- **framer-motion**: Smooth animations for better UX
