# AuditRooms — 4 Automated Website Tests

AuditRooms runs **4 comprehensive automated tests** on any public website URL. Each test corresponds to one room/shrine in the 3D graveyard environment.

---

## Test 1: Security Headers
**Room Name:** Security Headers  
**Location in Graveyard:** Southwest Quadrant (-12, 10)  
**What it tests:**

1. **HTTPS Protocol** - Checks if the site is served over HTTPS (not HTTP)
2. **HSTS Header** - Verifies `Strict-Transport-Security` header is present
3. **Content Security Policy (CSP)** - Checks for CSP header to prevent XSS attacks
4. **X-Frame-Options** - Verifies clickjacking protection is enabled
5. **X-Content-Type-Options** - Checks MIME-type sniffing protection
6. **Exposed Configuration Files** - Tests if sensitive files like `.env`, `.git/config`, `config.php`, or `.htaccess` are publicly accessible

**Pass Criteria:** All security headers present, HTTPS enabled, no exposed config files  
**Fail Criteria:** Missing critical headers or exposed sensitive files  

**Key Appearance:**
- 🟡 **All keys appear golden yellow** (no visual hint!)
- Jumpscare only triggers AFTER collection if the test failed

---

## Test 2: Broken Links
**Room Name:** Broken Links  
**Location in Graveyard:** Southeast Quadrant (12, 10)  
**What it tests:**

1. **Internal Link Crawling** - Extracts up to 20 internal links from the target page
2. **HTTP Status Codes** - Tests each link to verify it returns a valid response
3. **404 Errors** - Detects broken "Page Not Found" links
4. **500+ Server Errors** - Identifies links that return server errors
5. **Timeout Errors** - Flags links that fail to respond within 10 seconds
6. **Redirect Chains** - Tracks excessive redirects that slow down navigation

**Pass Criteria:** All internal links return 200 OK status codes  
**Fail Criteria:** 3+ broken links, 404s, timeouts, or server errors (severity score ≥ 30)

**Key Appearance:**
- 🟡 **All keys appear golden yellow** (no visual hint!)
- Jumpscare only triggers AFTER collection if the test failed

---

## Test 3: Accessibility (WCAG Compliance)
**Room Name:** Accessibility  
**Location in Graveyard:** Northwest Quadrant (-12, -8)  
**What it tests:**

1. **HTML `lang` Attribute** - Checks if `<html lang="en">` is present for screen readers
2. **Image Alt Text** - Scans up to 20 images to verify all have descriptive `alt` attributes
3. **Form Input Labels** - Checks that all `<input>`, `<select>`, and `<textarea>` elements have proper `<label>` tags or `aria-label` attributes
4. **Empty Buttons** - Detects `<button>` elements without accessible text content
5. **Empty Anchors** - Finds `<a>` tags with no text or `aria-label` (invisible to screen readers)

**Pass Criteria:** All accessibility checks passed (WCAG 2.1 Level A basics)  
**Fail Criteria:** Missing `lang` attribute, 5+ images without alt text, or unlabeled form inputs (severity score ≥ 30)

**Key Appearance:**
- 🟡 **All keys appear golden yellow** (no visual hint!)
- Jumpscare only triggers AFTER collection if the test failed

---

## Test 4: Performance
**Room Name:** Performance  
**Location in Graveyard:** Northeast Quadrant (12, -8)  
**What it tests:**

1. **Time To First Byte (TTFB)** - Measures server response time (threshold: 500ms)
2. **HTML Payload Size** - Checks if the HTML document size is under 100KB (warning) or 2MB (critical)
3. **Content Compression** - Verifies that gzip or Brotli compression is enabled (`Content-Encoding` header)
4. **Response Timing** - Flags slow responses (>1000ms = high severity, >500ms = medium)

**Pass Criteria:** TTFB < 500ms, HTML < 100KB, compression enabled  
**Fail Criteria:** Slow TTFB, large payloads, or no compression (severity score ≥ 30)

**Key Appearance:**
- 🟡 **All keys appear golden yellow** (no visual hint!)
- Jumpscare only triggers AFTER collection if the test failed

---

## Scoring System

Each test calculates a **Severity Score** based on detected issues:

| Issue Type | Severity Score |
|------------|---------------|
| Missing HTTPS | +40 |
| Missing HSTS | +20 |
| Missing CSP | +20 |
| Exposed config files | +30 |
| Broken link (404) | +10 |
| Server error (500+) | +20 |
| Missing HTML `lang` | +25 |
| Missing image alt text | +5 each |
| Unlabeled form input | +8 each |
| TTFB > 1000ms | +30 |
| HTML > 2MB | +30 |

**Pass Status:**
- **Severity Score < 30** → Room PASSED → 🟡 Golden Key (Clean)
- **Severity Score ≥ 30** → Room FAILED → 🔴 Crimson Key (Cursed)

---

## Game Flow

1. **Enter Graveyard** → Spawn at South entrance (0, 22)
2. **Explore 4 Shrines** → Find glowing keys at altar positions
3. **Collect Keys (Press C):**
   - 🟡 **Golden Key** → Play metallic chime, increment counter, continue
   - 🔴 **Crimson Key** → Trigger 5-second 3D Hacker jumpscare, then view **Exorcism Report** (detailed error fixes)
4. **All 4 Keys Collected** → Head to North Exit Gate (0, -24)
5. **Press C at Gate** → Victory sunrise animation → View full audit report

---

## Clean Sanctuary Preset

The **"Clean Sanctuary"** preset (`https://example.com`) is a special test mode that **bypasses real network requests** and returns a perfect 4/4 passed blueprint:

- All 4 rooms return `pass_status: "passed"`
- All 4 keys are **Golden** (no jumpscares)
- Severity scores: 0 across all tests
- No monsters, no errors

This preset is for **testing the game mechanics** without encountering any vulnerabilities.

---

## Technical Implementation

- **Backend:** Python 3.11+, FastAPI, `httpx` (async HTTP), `beautifulsoup4` (HTML parsing)
- **Scanner:** `backend/scanner.py` runs all 4 tests concurrently with `asyncio.gather()`
- **API Endpoint:** `POST /api/audit` with `{"url": "https://example.com", "preset": "clean_sanctuary"}`
- **Frontend:** Next.js App Router + Three.js for 3D graveyard environment
- **Zero LLMs, Zero Paid APIs** — All tests use deterministic rule-based scanning

---

## Example Output

```json
{
  "success": true,
  "url": "https://example.com",
  "dungeon_blueprint": {
    "audit_url": "https://example.com",
    "timestamp": "2025-01-30T12:34:56Z",
    "rooms": [
      {
        "name": "Security Headers",
        "pass_status": "passed",
        "severity_score": 0,
        "monster_count": 0,
        "errors": []
      },
      {
        "name": "Broken Links",
        "pass_status": "passed",
        "severity_score": 0,
        "monster_count": 0,
        "errors": []
      },
      {
        "name": "Accessibility",
        "pass_status": "passed",
        "severity_score": 0,
        "monster_count": 0,
        "errors": []
      },
      {
        "name": "Performance",
        "pass_status": "passed",
        "severity_score": 0,
        "monster_count": 0,
        "errors": []
      }
    ],
    "overall_statistics": {
      "total_rooms": 4,
      "passed_rooms": 4,
      "failed_rooms": 0,
      "total_monsters": 0,
      "total_severity": 0
    }
  }
}
```

---

## Summary

✅ **4 Clear Tests:** Security Headers, Broken Links, Accessibility, Performance  
✅ **Room Names Match Test Names** (updated from generic IDs)  
✅ **ALL Keys Appear Golden Yellow** (no visual hints about pass/fail status!)  
✅ **Key Counting Fixed:** Each key can only be collected once (no double-counting bug)  
✅ **Larger Graveyard:** 80×80 units with keys hidden behind simple structures  
✅ **Ground-Level Keys:** Keys placed at y=0.5 (not floating) for better realism  
✅ **Clean Sanctuary Works:** 4/4 passed rooms, all golden keys, no jumpscares  
✅ **Cursed Keys Trigger Jumpscare THEN Report:** Player sees the horror before getting the fix code  

---

## Game Environment Details

**Size:** 80×80 unit graveyard (expanded from 56×56)  
**Spawn Point:** South entrance at (0, 32)  
**Exit Gate:** North end at (0, -34)  

**Shrine Locations:**
- Northwest (-18, 15) → Security Headers → Key behind stone wall ruins
- Northeast (18, 15) → Broken Links → Key in dense bush cluster
- Southwest (-18, -12) → Accessibility → Key inside crypt entrance
- Southeast (18, -12) → Performance → Key behind broken wooden fence

**Props:**
- 40 dead twisted trees with bare branches
- 30 crooked gravestones
- 6 flickering vintage streetlamps along central path
- Wrought-iron perimeter fence with stone corner pillars

**Key Collection:**
- Press **C** within 3 units of a key to collect it
- Each key can only be collected **once** (immediate flag: `collected = true`)
- Counter increments from 1 → 2 → 3 → 4 accurately
- All keys glow golden yellow with no visual hint about test results

The game now properly tracks all 4 keys and provides a suspenseful exploration experience!
