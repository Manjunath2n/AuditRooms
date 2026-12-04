# Technical Design Document: AuditRooms

## Overview

AuditRooms is a web security auditing tool with horror-themed 3D visualization. The system performs automated security, accessibility, and performance audits on URLs and visualizes results in an interactive First-Person 3D horror dungeon. Users navigate through 4 rooms (Security Headers, Broken Links, WCAG Accessibility, Performance), collect keys, and unlock a final report with code fixes.

**Key Architecture Decisions:**

- **FastAPI Backend**: Chosen for async support, automatic OpenAPI docs, and efficient concurrent request handling
- **Three.js Frontend**: Industry-standard 3D library with excellent browser support and active community
- **Web Audio API**: Native browser audio with spatial positioning for immersive horror effects
- **Async Concurrency**: All audit operations use asyncio with bounded concurrency to prevent resource exhaustion

## Architecture

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant SecurityModule
    participant BrokenLinksModule
    participant WCAGModule
    participant PerformanceModule

    User->>Frontend: Enter URL + Click Start
    Frontend->>Backend: POST /api/audit {url}
    Backend->>Backend: Validate URL
    Backend->>SecurityModule: Async: Check headers
    Backend->>BrokenLinksModule: Async: Crawl links
    Backend->>WCAGModule: Async: Check accessibility
    Backend->>PerformanceModule: Async: Measure performance
    
    SecurityModule-->>Backend: Security audit results
    BrokenLinksModule-->>Backend: Broken links results
    WCAGModule-->>Backend: WCAG audit results
    PerformanceModule-->>Backend: Performance results
    
    Backend->>Backend: Generate Dungeon Blueprint
    Backend-->>Frontend: Dungeon Blueprint JSON
    Frontend->>Frontend: Render 3D Dungeon
    Frontend->>User: Interactive horror experience
```

```mermaid
graph TB
    subgraph "Frontend Layer"
        LandingPage[Landing Page]
        ThreeScene[Three.js 3D Scene]
        AudioSys[Web Audio API]
        UIRenderer[UI Renderer]
    end
    
    subgraph "Backend Layer"
        APIEndpoint[POST /api/audit]
        AuditScheduler[Async Scheduler]
        DungeonGen[Dungeon Blueprint Generator]
    end
    
    subgraph "Audit Modules"
        SecurityAudit[Security Headers]
        BrokenLinksAudit[Broken Links]
        WcagAudit[WCAG Accessibility]
        PerformanceAudit[Performance]
    end
    
    subgraph "External Services"
        TargetSite[Target Website]
        CDN[CDN/Assets]
    end
    
    LandingPage --> APIEndpoint
    APIEndpoint --> AuditScheduler
    AuditScheduler --> SecurityAudit
    AuditScheduler --> BrokenLinksAudit
    AuditScheduler --> WcagAudit
    AuditScheduler --> PerformanceAudit
    
    SecurityAudit --> TargetSite
    BrokenLinksAudit --> TargetSite
    WcagAudit --> TargetSite
    PerformanceAudit --> TargetSite
    
    SecurityAudit --> DungeonGen
    BrokenLinksAudit --> DungeonGen
    WcagAudit --> DungeonGen
    PerformanceAudit --> DungeonGen
    
    DungeonGen --> ThreeScene
    DungeonGen --> UIRenderer
    DungeonGen --> AudioSys
```

## Components and Interfaces

### Backend Component Structure

```
auditrooms/
├── main.py                 # FastAPI app entry point
├── config/
│   ├── __init__.py
│   └── settings.py        # Configuration management
├── api/
│   ├── __init__.py
│   └── v1/
│       ├── __init__.py
│       ├── endpoints.py   # API route handlers
│       └── models.py      # Pydantic request/response models
├── audits/
│   ├── __init__.py
│   ├── base.py            # Base audit class with async scheduling
│   ├── security_headers.py
│   ├── broken_links.py
│   ├── wcag_accessibility.py
│   └── performance.py
├── dungeon/
│   ├── __init__.py
│   ├── blueprint.py       # Dungeon blueprint generation
│   └── monsters.py        # Procedural monster generation
├── utils/
│   ├── __init__.py
│   ├── validators.py      # URL and data validation
│   └── logger.py          # Structured logging
└── tests/
    ├── __init__.py
    └── test_audit_modules.py
```

### API Endpoints

#### POST /api/audit

**Request:**
```json
{
  "url": "https://example.com",
  "preset": "clean_sanctuary"  // optional: "clean_sanctuary" | "cursed_mansion"
}
```

**Success Response (200):**
```json
{
  "request_id": "uuid-v4",
  "audit_timestamp": "2024-01-01T12:00:00Z",
  "target_url": "https://example.com",
  "dungeon_blueprint": {
    "rooms": [
      {
        "room_name": "Security Headers",
        "pass_status": "passed",
        "severity_score": 15,
        "monster_count": 0,
        "error_details": [],
        "code_fixes": []
      },
      ...
    ]
  }
}
```

**Error Responses:**
- 400: Invalid URL format or unsupported scheme
- 429: Rate limit exceeded
- 502: DNS resolution error
- 504: Gateway timeout
- 500: Internal server error

### Frontend Component Structure

```
frontend/
├── index.html
├── main.js                 # Entry point, scene initialization
├── scenes/
│   ├── landing.js          # Landing screen UI
│   └── dungeon.js          # 3D dungeon scene
├── components/
│   ├── audio/
│   │   ├── manager.js      # Web Audio API wrapper
│   │   └── spatial.js      # Spatial audio positioning
│   ├── controls/
│   │   ├── keyboard.js     # WASD movement
│   │   └── mouse.js        # First-person camera
│   ├── dungeon/
│   │   ├── room_renderer.js
│   │   ├── monster_factory.js
│   │   └── key_manager.js
│   └── report/
│       ├── exorcism_report.js
│       └── code_snippets.js
├── utils/
│   ├── events.js           # Event bus
│   ├── validators.js       # Frontend validation
│   └── math.js             # Helper math functions
└── assets/
    ├── models/             # 3D models (procedurally generated)
    ├── textures/           # Horror-themed textures
    └── sounds/             # Audio samples
```

## Data Models

### Dungeon Blueprint JSON Structure

```json
{
  "request_id": "string (uuid-v4)",
  "audit_timestamp": "string (ISO 8601)",
  "target_url": "string",
  "partial_data": "boolean (optional)",
  "rooms": [
    {
      "room_name": "security-headers" | "broken-links" | "wcag-accessibility" | "performance",
      "room_label": "Security Headers",
      "pass_status": "passed" | "failed",
      "severity_score": "integer (0-100)",
      "monster_count": "integer",
      "error_details": [
        {
          "type": "error" | "warning" | "info",
          "severity": "critical" | "high" | "medium" | "low",
          "message": "string",
          "element_path": "string (optional)",
          "recommendation": "string"
        }
      ],
      "code_fixes": [
        {
          "file_type": "http-header" | "html" | "css" | "javascript" | "server-config",
          "description": "string",
          "code_snippet": "string"
        }
      ]
    }
  ],
  "overall_statistics": {
    "total_rooms": 4,
    "passed_rooms": "integer",
    "failed_rooms": "integer",
    "total_severity_score": "integer",
    "total_issues_found": "integer"
  }
}
```

### Room Object

```python
# Python Pydantic model
from pydantic import BaseModel
from typing import List, Literal

class ErrorDetail(BaseModel):
    type: Literal["error", "warning", "info"]
    severity: Literal["critical", "high", "medium", "low"]
    message: str
    element_path: str | None = None
    recommendation: str

class CodeFix(BaseModel):
    file_type: Literal["http-header", "html", "css", "javascript", "server-config"]
    description: str
    code_snippet: str

class Room(BaseModel):
    room_name: Literal["security-headers", "broken-links", "wcag-accessibility", "performance"]
    room_label: str
    pass_status: Literal["passed", "failed"]
    severity_score: int
    monster_count: int
    error_details: List[ErrorDetail]
    code_fixes: List[CodeFix]
```

### Monster Definitions

```python
# Procedural monster generation
MONSTER_APPEARANCES = {
    "security": {
        "body_type": "shadowy",
        "features": ["glowing_red_eyes", "tendril_arms", "dark_aura"],
        "movement": "slow_slither",
        "sound": "distant_whispers"
    },
    "broken-links": {
        "body_type": "fragmented",
        "features": ["cracked_body", "missing_parts", "frayed_edges"],
        "movement": "jerky_teleport",
        "sound": "static_crackle"
    },
    "wcag-accessibility": {
        "body_type": "multi-eyed",
        "features": ["wrong_positioned_eyes", "speech_defect", "confused"],
        "movement": "erratic_bouncing",
        "sound": "distorted_voices"
    },
    "performance": {
        "body_type": "glitchy",
        "features": ["pixelation", "lag_effects", "freeze_frames"],
        "movement": "slow_lagging",
        "sound": " stuttering_audio"
    }
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Dungeon Blueprint Room Count

*For any* valid audit request, the generated dungeon blueprint shall contain exactly four room objects, one for each audit category (security-headers, broken-links, wcag-accessibility, performance).

**Validates: Requirements 6.2**

### Property 2: Pass/Fail Status Consistency

*For any* audit room, if the severity score is below 30, the pass_status shall be "passed"; if the severity score is 30 or above, the pass_status shall be "failed".

**Validates: Requirements 6.6, 6.7**

### Property 3: Monster Count Consistency

*For any* audit room, if the pass_status is "passed", the monster_count shall be 0; if the pass_status is "failed", the monster_count shall be greater than or equal to 1.

**Validates: Requirements 6.8, 6.9**

### Property 4: Error Detail Severity Categorization

*For any* security header audit failure, the error details shall be categorized with appropriate severity levels (critical for exposed config files, high for missing security headers, medium for warnings, low for informational).

**Validates: Requirements 2.7, 2.9**

### Property 5: Broken Links Concurrency Limit

*For any* broken links audit, the number of concurrent HTTP requests shall not exceed 20, and additional requests shall be queued until slots become available.

**Validates: Requirements 3.3, 13.2**

### Property 6: Accessibility Violation Path Generation

*For any* accessibility violation detected, the error_details shall include a unique element_path that accurately identifies the position of the violating element in the HTML document.

**Validates: Requirements 4.7**

### Property 7: Performance Metrics Accuracy

*For any* performance audit, the measured metrics (TTFB, HTML size, total assets) shall accurately reflect the response characteristics of the target URL.

**Validates: Requirements 5.1, 5.2, 5.3**

### Property 8: Concurrent Audit Completion

*For any* audit request, all four audit categories shall execute concurrently using async operations, and errors in one category shall not prevent completion of other categories.

**Validates: Requirements 13.1, 13.4**

### Property 9: Error Response Classification

*For any* error condition (timeout, DNS error, unreachable URL), the audit server shall return the appropriate HTTP status code (504, 502, or 500) with meaningful error details.

**Validates: Requirements 14.1, 14.2, 14.4**

### Property 10: URL Validation Consistency

*For any* URL input, the audit server shall validate format and scheme, accepting only http or https schemes, and returning 400 for invalid URLs.

**Validates: Requirements 1.2, 1.3, 1.4**

### Property 11: Partial Results Handling

*For any* audit scenario where partial results are available (due to timeout or partial failures), the dungeon blueprint shall include the partial_data flag set to true.

**Validates: Requirements 13.7, 14.6**

### Property 12: Code Fix Completeness

*For any* room with failures, the code_fixes array shall include at least one fix recommendation for each failure type detected in that room.

**Validates: Requirements 2.8, 4.8, 5.9**

## Error Handling

### Backend Error Handling

```python
# Pattern 1: URL Validation
class URLValidationError(Exception):
    def __init__(self, message: str):
        self.message = message
        super().__init__(self.message)

# Pattern 2: Audit Timeout
class AuditTimeoutError(Exception):
    def __init__(self, audit_type: str, timeout_seconds: int):
        self.audit_type = audit_type
        self.timeout_seconds = timeout_seconds
        super().__init__(f"Audit {audit_type} timed out after {timeout_seconds}s")

# Pattern 3: Concurrent Limit Exceeded
class ConcurrencyLimitExceeded(Exception):
    def __init__(self, audit_type: str, limit: int):
        self.audit_type = audit_type
        self.limit = limit
        super().__init__(f"Concurrency limit {limit} exceeded for {audit_type}")
```

### Error Response Structure

```json
{
  "error": {
    "code": "URL_VALIDATION_FAILED" | "AUDIT_TIMEOUT" | "CONCURRENCY_LIMIT" | "DNS_ERROR" | "GATEWAY_TIMEOUT" | "INTERNAL_ERROR",
    "message": "Human-readable error description",
    "details": {
      "audit_type": "string (optional)",
      "timeout_seconds": 60,
      "limit": 20,
      "dns_error": "NXDOMAIN",
      "original_error": "string (optional, for logging)"
    },
    "partial_results_available": "boolean"
  }
}
```

### Audit Module Error Isolation

```python
async def run_audit_safely(audit_func, *args):
    """Execute audit function with error isolation."""
    try:
        return await audit_func(*args)
    except (TimeoutError, asyncio.TimeoutError) as e:
        logger.warning(f"Audit timed out: {e}")
        return AuditResult(status="timeout", errors=[str(e)])
    except DNSLookupError as e:
        logger.error(f"DNS lookup failed: {e}")
        return AuditResult(status="dns_error", errors=[str(e)])
    except Exception as e:
        logger.exception(f"Unexpected audit error: {e}")
        return AuditResult(status="error", errors=[str(e)])
```

### Frontend Error Handling

```javascript
// Pattern: Graceful degradation
class AuditClient {
  async runAudit(url) {
    try {
      const response = await fetch('/api/audit', {
        method: 'POST',
        body: JSON.stringify({ url })
      });
      
      if (response.ok) {
        return await response.json();
      }
      
      const error = await response.json();
      this.handleAuditError(error);
      return null;
    } catch (networkError) {
      this.handleNetworkError(networkError);
      return null;
    }
  }
  
  handleAuditError(error) {
    // Display user-friendly error message
    // Log technical details
    // Provide retry option
  }
}
```

## Performance Considerations

### Backend Optimization

1. **Async Concurrency**: Use `asyncio.gather()` for concurrent audit execution with semaphore-limited HTTP requests

2. **Connection Pooling**: Share HTTP client sessions across audit modules to reuse connections

3. **Memory Management**: Stream large responses instead of loading entire pages into memory

4. **Timeout Management**: Set per-audit timeouts (30s per category) and overall timeout (60s total)

5. **Caching**: Cache DNS lookups and connection pooling results for repeated audits

### Frontend Optimization

1. **Procedural Generation**: Generate monsters procedurally instead of loading pre-made assets

2. **Lazy Loading**: Load assets only when entering rooms

3. **Object Pooling**: Pool monster and key objects for efficient reuse

4. **Render Optimization**: Use instanced rendering for multiple similar objects

### Performance Targets

| Metric | Target | Failure Threshold |
|--------|--------|-------------------|
| Total audit time | < 60s | > 60s |
| Security headers audit | < 15s | > 15s |
| Broken links audit | < 25s | > 25s |
| WCAG audit | < 15s | > 15s |
| Performance audit | < 10s | > 10s |
| Dungeon render time | < 2s | > 2s |
| Key collection FPS | > 30 | < 30 |

## Integration Points

### Backend to Frontend Communication

```javascript
// Frontend API client
class AuditClient {
  constructor() {
    this.baseUrl = '';
  }
  
  async submitAudit(url, preset = null) {
    const payload = { url };
    if (preset) payload.preset = preset;
    
    return fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  }
  
  async initializeDungeon(blueprint) {
    // Parse blueprint and initialize 3D scene
    sceneManager.loadBlueprint(blueprint);
    audioManager.configureFromBlueprint(blueprint);
    keyManager.reset();
  }
}
```

### Frontend to Backend State Sync

```javascript
// Event-driven communication
eventBus.on('keyCollected', (keyData) => {
  // Update UI
  uiManager.updateKeyCounter(keyData.collected);
  
  // Track for final report
  reportManager.recordKey(keyData);
  
  // Check progression
  if (keyData.collected === 4) {
    gateManager.unlockFinalGate();
  }
});

eventBus.on('roomEntered', (roomData) => {
  // Apply room effects
  lightManager.applyRoomLighting(roomData.pass_status);
  audioManager.playRoomAmbience(roomData.room_name, roomData.pass_status);
});
```

### Web Audio API Integration

```javascript
// Spatial audio configuration
class SpatialAudioManager {
  constructor() {
    this.audioContext = new AudioContext();
    this.listener = this.audioContext.listener;
  }
  
  createMonsterSound(monsterType, position) {
    const source = this.audioContext.createBufferSource();
    const panner = this.audioContext.createStereoPanner();
    
    // Position in 3D space
    panner.pan.value = position.x;
    
    // Configure based on monster type
    source.buffer = monsterSounds[monsterType];
    source.connect(panner);
    panner.connect(this.audioContext.destination);
    
    return { source, panner };
  }
}
```

## Testing Strategy

### Backend Testing Strategy

**Unit Tests (Example-based):**
- URL validation with valid/invalid inputs
- Severity score calculation for various failure combinations
- Monster name generation for different failure types

**Property Tests (Property-based):**
- Property 1: Room count consistency (generate random blueprints, verify exactly 4 rooms)
- Property 2: Pass/fail consistency (generate random scores, verify pass_status matches threshold)
- Property 3: Error detail categorization (generate random audit results, verify severity levels)

**Integration Tests:**
- Complete audit workflow end-to-end
- Concurrent audit execution under load
- Error recovery scenarios (timeout, DNS failure)

### Frontend Testing Strategy

**Component Tests:**
- Landing screen URL input validation
- Key collection detection and UI updates
- Room rendering with different pass/fail states

**Property Tests:**
- WASD movement produces expected position changes
- Monster appearance matches audit failure type
- Audio spatial positioning follows player position

**Integration Tests:**
- Complete audit workflow from URL entry to final report
- Key collection and gate unlocking flow
- Report generation and print functionality

### Test Configuration

```python
# pytest-asyncio configuration
@pytest.fixture
def event_loop():
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()

@pytest.mark.asyncio
async def test_blueprint_room_count():
    for _ in range(100):
        blueprint = await generate_random_blueprint()
        assert len(blueprint.rooms) == 4
```

```javascript
// fast-check property tests
const propRoomCount = fc.property(
  fc.anything(), // generate random audit results
  (results) => {
    const blueprint = generateDungeonBlueprint(results);
    expect(blueprint.rooms).toHaveLength(4);
  }
);
```

## Configuration

### Backend Configuration (config/settings.py)

```python
from pydantic import BaseSettings

class Settings(BaseSettings):
    # Audit timeouts (seconds)
    security_audit_timeout: int = 15
    broken_links_audit_timeout: int = 25
    wcag_audit_timeout: int = 15
    performance_audit_timeout: int = 10
    total_audit_timeout: int = 60
    
    # Concurrency limits
    max_concurrent_requests: int = 20
    max_links_per_audit: int = 20
    max_images_per_audit: int = 20
    
    # Preset URLs
    clean_sanctuary_url: str = "https://example.com/clean"
    cursed_mansion_url: str = "https://example.com/problematic"
    
    # Logging
    log_level: str = "INFO"
    
    class Config:
        env_prefix = "AUDITROOMS_"

settings = Settings()
```

### Frontend Configuration

```javascript
// Configuration constants
export const CONFIG = {
  // Performance thresholds
  TTFB_THRESHOLD_MS: 500,
  HTML_SIZE_THRESHOLD_BYTES: 100_000,
  TOTAL_ASSETS_THRESHOLD_BYTES: 2_000_000,
  
  // Severity thresholds
  PASS_SEVERITY_THRESHOLD: 30,
  
  // Audio settings
  AUDIO_DISTANCE_MODEL: 'inverse',
  AUDIO_ROLLOFF_FACTOR: 1.0,
  AUDIO_MAX_DISTANCE: 100,
  
  // Rendering settings
  MAX_MONSTERS_PER_ROOM: 5,
  KEY_RETRIEVAL_DISTANCE: 2.0,
  
  // Movement settings
  BASE_MOVEMENT_SPEED: 5.0,
  SLOW_MOVEMENT_SPEED: 2.0,
  MONSTER_SPEED_MULTIPLIER: 0.5
};
```

## Deployment Considerations

### Backend

- **Hosting**: Python ASGI server (Uvicorn, Hypercorn) behind reverse proxy (Nginx)
- **Dependencies**: FastAPI, aiohttp, BeautifulSoup4, pydantic, pytest
- **Scaling**: Horizontal scaling with load balancer for high traffic
- **Monitoring**: Structured logging with request tracing

### Frontend

- **Hosting**: Static file server or CDN
- **Dependencies**: Three.js, fast-check (for testing), Web Audio API
- **Optimization**: Code splitting, asset compression, lazy loading
- **Browser Support**: Chrome, Firefox, Safari, Edge (latest 2 versions)

## Next Steps

After this design document is approved, the next phase will be:

1. **Backend Implementation**: Create FastAPI application with audit modules
2. **Frontend Implementation**: Create Three.js 3D dungeon with horror effects
3. **Integration Testing**: End-to-end testing of complete audit workflow
4. **Performance Testing**: Load testing and optimization
5. **Documentation**: API documentation and user guides
