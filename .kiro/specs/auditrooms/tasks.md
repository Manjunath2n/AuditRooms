# Implementation Plan: AuditRooms

## Overview

AuditRooms is a web security auditing tool with horror-themed 3D visualization. The implementation will use FastAPI for the backend and Three.js for the frontend. The backend performs automated security, accessibility, and performance audits on URLs and generates a dungeon blueprint, which the frontend renders as an interactive 3D horror dungeon where users collect keys to unlock the final exorcism report.

## Tasks

- [ ] 1. Set up project structure and backend foundation
  - [ ] 1.1 Create FastAPI project structure
    - Create directories: config/, api/v1/, audits/, dungeon/, utils/, tests/
    - Create __init__.py files for all packages
    - _Requirements: 13.4_
  
  - [ ] 1.2 Configure FastAPI application entry point
    - Create main.py with FastAPI app initialization
    - Add CORS middleware for frontend integration
    - _Requirements: 13.4_
  
  - [ ] 1.3 Set up configuration management
    - Create config/settings.py with Pydantic BaseSettings
    - Define all configuration parameters (timeouts, concurrency limits, preset URLs)
    - _Requirements: 13.2, 13.4, 13.7_

- [ ] 2. Implement URL validation and API endpoint
  - [ ] 2.1 Create URL validation utilities
    - Implement URL format validation using regex
    - Implement scheme validation (only http/https allowed)
    - _Requirements: 1.2, 1.3, 1.4, 14.10_
  
  - [ ] 2.2 Create Pydantic models for API
    - Define AuditRequest model with url and optional preset fields
    - Define AuditResponse model with dungeon_blueprint
    - _Requirements: 1.1, 6.1_
  
  - [ ] 2.3 Implement POST /api/audit endpoint
    - Create api/v1/endpoints.py with audit endpoint
    - Implement URL validation before audit initiation
    - Return appropriate error responses (400, 429, 502, 504, 500)
    - _Requirements: 1.1, 14.1, 14.2, 14.4, 14.5_

- [ ] 3. Implement base audit infrastructure
  - [ ] 3.1 Create base audit class with async scheduling
    - Implement async scheduler with semaphore-limited concurrency
    - Set concurrency limit to 20 requests
    - Implement queue for additional requests
    - _Requirements: 3.3, 13.2, 13.3_
  
  - [ ] 3.2 Set up HTTP client session management
    - Create shared HTTP client session for all audit modules
    - Implement connection pooling
    - _Requirements: 13.2, 13.5_

- [ ] 4. Implement Security Headers Audit module
  - [ ] 4.1 Create security headers audit implementation
    - Check HTTPS enforcement
    - Check HSTS, CSP, X-Frame-Options, X-Content-Type-Options headers
    - Check for exposed configuration files (/.env, /.git/config)
    - _Requirements: 2.1-2.6_
  
  - [ ] 4.2 Calculate severity scores for security audit
    - Assign severity based on number and type of failures
    - Mark exposed config files as critical severity
    - _Requirements: 2.7, 2.9_
  
  - [ ] 4.3 Generate remediation recommendations
    - Create specific code fix recommendations for each missing header
    - Include copy-paste implementation instructions
    - _Requirements: 2.8, 12.3_

- [ ] 5. Implement Broken Links Audit module
  - [ ] 5.1 Create web crawler implementation
    - Discover up to 20 internal links from target page
    - Discover up to 20 internal images from target page
    - _Requirements: 3.1, 3.2_
  
  - [ ] 5.2 Implement concurrent link checking
    - Check each link concurrently using async operations
    - Limit to 20 concurrent requests with queue
    - _Requirements: 3.3, 13.2_
  
  - [ ] 5.3 Record broken links and errors
    - Record 404 and 500 status codes
    - Record mixed content violations
    - Handle network timeouts and DNS errors
    - _Requirements: 3.4-3.9_
  
  - [ ] 5.4 Generate severity scores for broken links
    - Calculate severity based on number of broken links
    - _Requirements: 3.7_

- [ ] 6. Implement WCAG Accessibility Audit module
  - [ ] 6.1 Create accessibility checker implementation
    - Check for missing html lang attribute
    - Check for img elements without alt text
    - Check for input elements without labels or aria-labels
    - Check for empty button and anchor elements
    - _Requirements: 4.1-4.5_
  
  - [ ] 6.2 Categorize violations by severity
    - Mark violations as critical, serious, or minor
    - Provide exact HTML path to violating elements
    - _Requirements: 4.6, 4.7_
  
  - [ ] 6.3 Generate accessibility code fixes
    - Create specific code fix recommendations for each violation
    - Include exact copy-paste implementation instructions
    - _Requirements: 4.8, 12.3_

- [ ] 7. Implement Performance Audit module
  - [ ] 7.1 Create performance measurement implementation
    - Measure Time To First Byte (TTFB)
    - Measure HTML document size
    - Measure total asset payload size
    - _Requirements: 5.1-5.3_
  
  - [ ] 7.2 Identify compression issues
    - Check for assets lacking gzip or brotli compression
    - Flag pages with heavy payloads (>2MB)
    - _Requirements: 5.4, 5.7_
  
  - [ ] 7.3 Generate performance optimization recommendations
    - Flag slow TTFB (>500ms) and large HTML (>100KB)
    - Recommend compression configuration
    - _Requirements: 5.5, 5.6, 5.8, 5.9, 12.3_

- [ ] 8. Implement Dungeon Blueprint Generation
  - [ ] 8.1 Create dungeon blueprint data models
    - Define Room model with all required fields
    - Define ErrorDetail and CodeFix models
    - Define DungeonBlueprint with overall_statistics
    - _Requirements: 6.1-6.5_
  
  - [ ] 8.2 Implement room pass/fail logic
    - Set pass_status to "passed" when severity_score < 30
    - Set pass_status to "failed" when severity_score >= 30
    - _Requirements: 6.6, 6.7_
  
  - [ ] 8.3 Implement monster count generation
    - Set monster_count to 0 when room passes
    - Generate appropriate monster names when room fails
    - _Requirements: 6.8, 6.9_

- [ ] 9. Implement Procedural Monster Generation
  - [ ] 9.1 Create monster appearance definitions
    - Define monster types for each audit category
    - Security: shadowy with glowing red eyes
    - Broken links: fragmented with cracked body
    - WCAG: multi-eyed with wrong-positioned eyes
    - Performance: glitchy with lag effects
    - _Requirements: 9.2-9.6_
  
  - [ ] 9.2 Implement monster name generation
    - Generate unique names based on failure types
    - _Requirements: 9.7_
  
  - [ ] 9.3 Implement monster count logic
    - Create one monster per room with failures
    - Create multiple monsters for multiple failures
    - _Requirements: 9.8, 9.9_

- [ ] 10. Implement Backend Integration
  - [ ] 10.1 Wire all audit modules together
    - Integrate security, broken links, WCAG, and performance audits
    - Execute all four audits concurrently using asyncio.gather()
    - _Requirements: 13.1, 13.4_
  
  - [ ] 10.2 Implement error handling and recovery
    - Isolate errors in individual audit categories
    - Continue executing other audits after failure
    - Report partial results with partial_data flag
    - _Requirements: 13.4, 13.7, 14.3, 14.6_
  
  - [ ] 10.3 Implement overall timeout management
    - Set per-audit timeouts (15s security, 25s broken links, 15s WCAG, 10s performance)
    - Set total timeout of 60 seconds
    - Return partial results on timeout
    - _Requirements: 13.6, 13.7_

- [ ] 11. Set up frontend project structure
  - [ ] 11.1 Create Three.js frontend structure
    - Create index.html with Three.js import
    - Create directories: scenes/, components/, utils/, assets/
    - _Requirements: 8.1_
  
  - [ ] 11.2 Set up event bus for component communication
    - Implement event bus for key events (keyCollected, roomEntered)
    - _Requirements: 8.2, 11.1_
  
  - [ ] 11.3 Configure Three.js scene manager
    - Initialize Three.js scene, camera, renderer
    - Set up basic lighting
    - _Requirements: 8.1_

- [ ] 12. Implement Frontend API Client
  - [ ] 12.1 Create audit API client
    - Implement submitAudit() for POST /api/audit
    - Handle error responses from backend
    - _Requirements: 8.1_
  
  - [ ] 12.2 Initialize dungeon from blueprint
    - Parse dungeon blueprint JSON
    - Pass blueprint to scene manager
    - Configure audio manager from blueprint
    - _Requirements: 8.2_

- [ ] 13. Implement Frontend Controls
  - [ ] 13.1 Implement WASD keyboard movement
    - Map WASD keys to player movement
    - Handle smooth movement with delta time
    - _Requirements: 8.8_
  
  - [ ] 13.2 Implement mouse look for camera
    - Map mouse movement to camera rotation
    - Implement first-person camera controls
    - _Requirements: 8.9_

- [ ] 14. Implement Audio System
  - [ ] 14.1 Create Web Audio API wrapper
    - Initialize AudioContext
    - Set up listener for spatial audio
    - _Requirements: 10.4_
  
  - [ ] 14.2 Implement spatial audio positioning
    - Create spatial audio sources for monsters
    - Position audio based on 3D coordinates
    - _Requirements: 10.5_
  
  - [ ] 14.3 Implement room audio effects
    - Play horror sounds in failed rooms
    - Layer sounds for multiple monsters
    - _Requirements: 10.4, 10.5_

- [ ] 15. Implement Flashlight Effects
  - [ ] 15.1 Implement flashlight controller
    - Create point light attached to camera
    - Implement periodic flickering (30-100% intensity)
    - _Requirements: 10.2, 10.3_
  
  - [ ] 15.2 Implement ambient lighting for failed rooms
    - Reduce ambient lighting significantly in failed rooms
    - Implement flickering light effects
    - _Requirements: 10.1_
  
  - [ ] 15.3 Implement movement speed effects
    - Reduce movement speed in rooms with performance issues
    - Add trembling audio effects for slow rooms
    - _Requirements: 10.6, 10.7_

- [ ] 16. Implement Key Collection System
  - [ ] 16.1 Implement key detection
    - Create key objects in each room
    - Detect when player approaches within range
    - _Requirements: 11.1_
  
  - [ ] 16.2 Implement key manager
    - Track collected keys and room mapping
    - Prevent duplicate key collection
    - Update UI when keys collected
    - _Requirements: 11.2-11.6_
  
  - [ ] 16.3 Implement final gate management
    - Create final gate object
    - Enable gate when all 4 keys collected
    - Trigger gate transition to open state
    - _Requirements: 11.3-11.4_

- [ ] 17. Implement Room Rendering
  - [ ] 17.1 Create room renderer component
    - Render four distinct rooms based on blueprint
    - Apply visual style based on pass_status
    - Bright lighting for passed rooms, dim for failed rooms
    - _Requirements: 8.3-8.6_
  
  - [ ] 17.2 Implement monster rendering
    - Render procedural monsters in failed rooms
    - Match monster appearance to audit category
    - _Requirements: 8.7, 9.1_
  
  - [ ] 17.3 Implement key rendering
    - Render key objects in each room
    - Animate keys for visual appeal
    - _Requirements: 8.7_

- [ ] 18. Implement Exorcism Report UI
  - [ ] 18.1 Create report generator component
    - Generate report when final gate opened
    - Organize findings by audit category
    - _Requirements: 12.1, 12.2_
  
  - [ ] 18.2 Implement code snippet display
    - Display exact copy-paste code fixes
    - Support browser print functionality
    - _Requirements: 12.3, 12.7_
  
  - [ ] 18.3 Implement summary metrics
    - Display severity scores for each audit category
    - Show total issues found and overall pass/fail status
    - _Requirements: 12.4, 12.8_
  
  - [ ] 18.4 Implement restart functionality
    - Create "Start New Audit" button
    - Reset all state when clicked
    - _Requirements: 12.9_

- [ ] 19. Implement Landing Screen
  - [ ] 19.1 Create landing page UI
    - URL input field for custom audits
    - Preset buttons: Clean Sanctuary, Cursed Mansion, Custom URL
    - Start Audit button
    - _Requirements: 7.1-7.7_
  
  - [ ] 19.2 Implement preset URL selection
    - Clean Sanctuary: predetermined clean test URL
    - Cursed Mansion: predetermined problematic test URL
    - _Requirements: 7.4, 7.5_
  
  - [ ] 19.3 Implement loading indicator
    - Disable input fields during audit
    - Show loading indicator
    - _Requirements: 7.8_

- [ ] 20. Backend Testing
  - [ ] 20.1 Write unit tests for URL validation
    - Test valid URLs with http/https
    - Test invalid URLs and unsupported schemes
    - _Requirements: 1.2, 1.3, 1.4, 14.10*
  
  - [ ] 20.2 Write unit tests for severity calculation
    - Test security audit severity scores
    - Test broken links severity scores
    - _Requirements: 2.7, 3.7, 4.6, 5.6*
  
  - [ ] 20.3 Write unit tests for monster generation
    - Test monster appearance based on category
    - Test monster name generation
    - _Requirements: 9.1-9.7*
  
  - [ ] 20.4 Write property tests for dungeon blueprint
    - **Property 1: Room count consistency**
    - **Validates: Requirements 6.2**
    - Generate random blueprints and verify exactly 4 rooms
  
  - [ ] 20.5 Write property tests for pass/fail consistency
    - **Property 2: Pass/fail status consistency**
    - **Validates: Requirements 6.6, 6.7**
    - Generate random scores and verify pass_status matches threshold
  
  - [ ] 20.6 Write property tests for error categorization
    - **Property 4: Error detail severity categorization**
    - **Validates: Requirements 2.7, 2.9**
    - Generate random audit results and verify severity levels
  
  - [ ] 20.7 Write integration tests for complete audit workflow
    - Test end-to-end audit from URL submission to blueprint generation
    - Test concurrent execution under load
    - _Requirements: 13.1-13.7*
  
  - [ ] 20.8 Write integration tests for error recovery
    - Test timeout scenarios
    - Test DNS failure scenarios
    - Test partial results handling
    - _Requirements: 14.1-14.6*

- [ ] 21. Frontend Testing
  - [ ] 21.1 Write component tests for landing screen
    - Test URL input validation
    - Test preset button functionality
    - _Requirements: 7.1-7.7*
  
  - [ ] 21.2 Write component tests for key collection
    - Test key detection within range
    - Test UI updates when keys collected
    - _Requirements: 11.1-11.6*
  
  - [ ] 21.3 Write component tests for room rendering
    - Test rendering with passed status
    - Test rendering with failed status
    - _Requirements: 8.3-8.6*
  
  - [ ] 21.4 Write property tests for WASD movement
    - Test WASD keys produce expected position changes
    - _Requirements: 8.8*
  
  - [ ] 21.5 Write property tests for monster appearance
    - Test monster appearance matches audit failure type
    - _Requirements: 9.2-9.6*
  
  - [ ] 21.6 Write integration tests for complete workflow
    - Test complete audit workflow from URL entry to final report
    - Test key collection and gate unlocking flow
    - _Requirements: 7.1-12.9*
  
  - [ ] 21.7 Write integration tests for audio system
    - Test spatial audio positioning
    - Test room audio effects in failed rooms
    - _Requirements: 10.4-10.7*

- [ ] 22. Integration Testing
  - [ ] 22.1 Test end-to-end audit workflow
    - Submit URL from frontend
    - Verify backend receives and processes request
    - Verify dungeon blueprint generated correctly
    - Verify frontend renders dungeon correctly
    - _Requirements: 1.1-12.9*
  
  - [ ] 22.2 Test preset scenarios
    - Test Clean Sanctuary preset
    - Test Cursed Mansion preset
    - Verify appropriate audit results
    - _Requirements: 1.6, 1.7*
  
  - [ ] 22.3 Test error scenarios
    - Test invalid URL handling
    - Test unreachable URL handling
    - Test timeout handling
    - _Requirements: 14.1-14.6*
  
  - [ ] 22.4 Test concurrent audit execution
    - Verify all four audits run concurrently
    - Verify concurrency limits enforced
    - _Requirements: 13.1-13.3*

- [ ] 23. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties
- Unit tests validate specific examples and edge cases
- Backend uses Python/FastAPI with asyncio for concurrent operations
- Frontend uses Three.js with Web Audio API for immersive 3D experience

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3"] },
    { "id": 2, "tasks": ["3.1", "3.2"] },
    { "id": 3, "tasks": ["4.1", "4.2", "4.3"] },
    { "id": 4, "tasks": ["5.1", "5.2", "5.3", "5.4"] },
    { "id": 5, "tasks": ["6.1", "6.2", "6.3"] },
    { "id": 6, "tasks": ["7.1", "7.2", "7.3"] },
    { "id": 7, "tasks": ["8.1", "8.2", "8.3", "9.1", "9.2", "9.3"] },
    { "id": 8, "tasks": ["10.1", "10.2", "10.3"] },
    { "id": 9, "tasks": ["11.1", "11.2", "11.3"] },
    { "id": 10, "tasks": ["12.1", "12.2"] },
    { "id": 11, "tasks": ["13.1", "13.2"] },
    { "id": 12, "tasks": ["14.1", "14.2", "14.3"] },
    { "id": 13, "tasks": ["15.1", "15.2", "15.3"] },
    { "id": 14, "tasks": ["16.1", "16.2", "16.3"] },
    { "id": 15, "tasks": ["17.1", "17.2", "17.3"] },
    { "id": 16, "tasks": ["18.1", "18.2", "18.3", "18.4"] },
    { "id": 17, "tasks": ["19.1", "19.2", "19.3"] },
    { "id": 18, "tasks": ["20.1", "20.2", "20.3", "20.8"] },
    { "id": 19, "tasks": ["20.4", "20.5", "20.6", "20.7"] },
    { "id": 20, "tasks": ["21.1", "21.2", "21.3"] },
    { "id": 21, "tasks": ["21.4", "21.5", "21.6", "21.7"] },
    { "id": 22, "tasks": ["22.1", "22.2", "22.3", "22.4"] },
    { "id": 23, "tasks": ["23"] }
  ]
}
```
