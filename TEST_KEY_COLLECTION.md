# Test Guide: Verify Key Collection Fix

## Expected Behavior (Correct)

When you approach a key and press C:
1. ✅ Counter increments from N to N+1 (e.g., 0 → 1)
2. ✅ Key mesh disappears immediately
3. ✅ Golden glow (PointLight) disappears immediately
4. ✅ "Press C to collect key" prompt disappears immediately
5. ✅ If you press C again while standing in the same spot, **nothing happens** (no second increment)

## Console Logs to Watch For

Open browser DevTools (F12) → Console tab and watch for these logs:

### ✅ Correct Flow (1 key = 1 count):
```
🔑 Collecting key 0 : Security Headers , pass_status: passed
📊 Keys collected: 0 → 1
[walk away and come back to same spot]
🚫 Skipping already-collected key 0 (distance: 1.23)
```

### ❌ Bug Still Exists (1 key = 2 counts):
```
🔑 Collecting key 0 : Security Headers , pass_status: passed
📊 Keys collected: 0 → 1
[still standing at same key, press C again]
🔑 Collecting key 0 : Security Headers , pass_status: passed
📊 Keys collected: 1 → 2
```

If you see the second pattern (bug still exists), the ref update is not working.

---

## Step-by-Step Test Procedure

### Test 1: Normal Collection (All 4 Keys)

1. Start game → Enter graveyard
2. Walk to **Northwest quadrant** (Shrine 0: Security Headers behind stone wall)
3. Press **C** once
4. **Verify:**
   - [ ] Counter shows "1 / 4"
   - [ ] Key mesh disappears
   - [ ] Golden glow disappears
   - [ ] Prompt "Press C to collect key" disappears
   - [ ] Console shows: `🔑 Collecting key 0` and `📊 Keys collected: 0 → 1`

5. Walk to **Northeast quadrant** (Shrine 1: Broken Links in bush cluster)
6. Press **C** once
7. **Verify:**
   - [ ] Counter shows "2 / 4"
   - [ ] Key disappears
   - [ ] Console shows: `📊 Keys collected: 1 → 2`

8. Walk to **Southwest quadrant** (Shrine 2: Accessibility in crypt)
9. Press **C** once
10. **Verify:**
    - [ ] Counter shows "3 / 4"
    - [ ] Key disappears
    - [ ] Console shows: `📊 Keys collected: 2 → 3`

11. Walk to **Southeast quadrant** (Shrine 3: Performance behind fence)
12. Press **C** once
13. **Verify:**
    - [ ] Counter shows "4 / 4"
    - [ ] Banner appears: "All 4 Keys Collected — Head to the North Exit Gate"

---

### Test 2: Spam Prevention (The Critical Bug Test)

1. Start game → Enter graveyard
2. Walk to **any key** (let's use Northwest Shrine 0)
3. Stand right on top of the key (distance < 1 unit)
4. **Press C rapidly 5 times** (C C C C C)
5. **Verify:**
   - [ ] Counter shows "1 / 4" (NOT 5/4 or 2/4!)
   - [ ] Key disappears after first press
   - [ ] Console shows only ONE `🔑 Collecting key` message
   - [ ] Console shows `⏱️ Key collection on cooldown` for presses 2-5

6. Wait 1 second (cooldown expires)
7. **Press C again** (still standing in same spot)
8. **Verify:**
   - [ ] Counter STILL shows "1 / 4" (no change)
   - [ ] Console shows: `🚫 Skipping already-collected key 0`
   - [ ] NO new collection message

---

### Test 3: Return to Same Location

1. Collect Key 0 (Northwest) → Counter shows "1 / 4"
2. Walk away to center of graveyard (at least 10 units away)
3. Walk back to Key 0's exact location
4. Stand where the key used to be
5. **Verify:**
   - [ ] No "Press C to collect key" prompt appears
   - [ ] Counter still shows "1 / 4"
   - [ ] Console shows: `🚫 Skipping already-collected key 0 (distance: X.XX)`

---

### Test 4: Cooldown Mechanism

1. Walk to Key 0
2. Press C → Key collected, counter shows "1 / 4"
3. **Immediately** walk to Key 1 (within 500ms)
4. Press C while next to Key 1
5. **Verify:**
   - [ ] Console shows: `⏱️ Key collection on cooldown, please wait`
   - [ ] Counter STILL shows "1 / 4" (no change)
   - [ ] Key 1 is still visible

6. Wait 1 second
7. Press C again next to Key 1
8. **Verify:**
   - [ ] Counter shows "2 / 4"
   - [ ] Key 1 disappears
   - [ ] Console shows: `🔑 Collecting key 1` and `📊 Keys collected: 1 → 2`

---

## If Bug Still Exists

If you can still press C twice on the same key and get 2 counts, check the console for these patterns:

### Pattern A: Ref not updating
```
🔑 Collecting key 0 : Security Headers , pass_status: passed
📊 Keys collected: 0 → 1
🔑 Collecting key 0 : Security Headers , pass_status: passed  ← SHOULD NOT HAPPEN
📊 Keys collected: 1 → 2  ← SHOULD NOT HAPPEN
```
**Diagnosis:** `shrine.collected = true` is not being set synchronously.

### Pattern B: Animation loop detecting collected key
```
🔑 Collecting key 0 : Security Headers , pass_status: passed
📊 Keys collected: 0 → 1
[no "Skipping" message in console]
🔑 Collecting key 0 : Security Headers , pass_status: passed  ← SHOULD NOT HAPPEN
```
**Diagnosis:** Animation loop is not checking `shrine.collected` properly.

### Pattern C: Cooldown not working
```
🔑 Collecting key 0 : Security Headers , pass_status: passed
📊 Keys collected: 0 → 1
[immediately press C again]
🔑 Collecting key 0 : Security Headers , pass_status: passed  ← SHOULD SEE COOLDOWN MESSAGE
📊 Keys collected: 1 → 2  ← SHOULD NOT HAPPEN
```
**Diagnosis:** `lastKeyCollectionTime.current` is not being set correctly.

---

## Technical Details of the Fix

### Key Change: Ref-Based nearbyKeyIndex

**Before (broken):**
```typescript
const [nearbyKeyIndex, setNearbyKeyIndex] = useState<number | null>(null);

// In animation loop:
setNearbyKeyIndex(closestKeyIndex); // Async state update

// In keydown handler:
if (nearbyKeyIndex !== null) { // Reading stale state
  // ...
}
```

**After (fixed):**
```typescript
const nearbyKeyIndexRef = useRef<number | null>(null);

// In animation loop:
nearbyKeyIndexRef.current = closestKeyIndex; // Synchronous ref update

// In keydown handler:
const keyIndex = nearbyKeyIndexRef.current; // Reading current ref value
if (keyIndex !== null) {
  // ...
}
```

### Why This Works

1. **Refs update synchronously** (no React render cycle delay)
2. **Animation loop sets `nearbyKeyIndexRef.current` directly**
3. **Key handler reads `nearbyKeyIndexRef.current` directly**
4. **When key is collected:**
   - `shrine.collected = true` (synchronous)
   - `nearbyKeyIndexRef.current = null` (synchronous)
   - Next animation frame sees both changes immediately

5. **Animation loop check:**
   ```typescript
   if (shrine.collected) {
     return; // Skip this key
   }
   ```
   This runs BEFORE calculating `closestKeyIndex`, so collected keys are never considered.

---

## Success Criteria

✅ **Test passes if:**
- Press C once → counter increments once
- Press C twice rapidly → counter increments once (cooldown message shown)
- Return to collected key location → no prompt, no collection possible
- Collect all 4 keys → counter shows "1 → 2 → 3 → 4" accurately

❌ **Test fails if:**
- Press C twice on same key → counter increments twice
- Key remains visible after first press
- Prompt reappears after collecting key

If all tests pass, the bug is **FIXED**! 🎉
