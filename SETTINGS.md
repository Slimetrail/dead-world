# M1-B r7 base test (box only, not the stack pick, grey placeholders): settings

Every open item is a setting. Value = the plan's example value where the plan gives one; "NO PLAN VALUE" = a Game Builder placeholder, not decided. Override in the page with ?set.<name>=<value>. Generated from src/sim.js SETTING_INFO and src/chunks.js GEOM.

**r6 note (EVE-CHECK-M1B-r5 S1/S2):** no setting was added, removed or changed in r6; only the label says r6. r6 adds test guards only: Node APP-CLOCK-1 (src/app.js feeds the ticker from `baseMs()` = base tick x tickRealMs, the base clock, in exactly one place) and a wider browser noTyrannyInBaseView (every scene run; top bar, status and ticker text; /tyrann|benevol|meter/i). Nothing was tuned to pass a check. See README.md "r6 changes".

## Geometry (device pixels; stickers drawn 1:1) - TO CONFIRM
| Setting | Value | Source |
|---|---|---|
| cellPx | 128 | **TO CONFIRM**. Eve's starting proposal (EVE-CHECK-M1B section 8). GTL with Phone Tech Support set the final cell after the screen is measured. |
| floorPx (floor pitch) | 288 | **TO CONFIRM**. 256 inner + 32 slab, Eve's starting proposal. GTL with Phone Tech Support. |
| 2-cell room | 256x288 | **TO CONFIRM** (follows cell and pitch). |
| barracks (3 cells) | 384x288 | **TO CONFIRM**. Width is a Dynamics Lead room-table number. |
| skyPx | 96 | **PLACEHOLDER** (Eve ruling, EVE-CHECK-M1B-r2): kept until GTL sets the surface strip (DW2-T11). Device px, so 32 CSS px at DPR 3. |

Canvas size (r4 note, EVE-CHECK-M1B-r3 (c)): the canvas is the window minus the top bars, in whole device pixels. Its height follows the bars (ticker strip + status bar), so at 1x in a 1280x748 window it is **1280x655**, not a fixed number. On narrow/portrait screens the bars wrap and the canvas is shorter.

## Ticker display (CSS px)
| Setting | Value | Source |
|---|---|---|
| ticker font | 13 | Game Builder; never below the minimum |
| ticker minimum readable size | 12 | Game Builder rule (Q5, Eve: never below about 12 px). Lines that do not fit wrap; the strip is sized to the longest possible line |

## Simulation, chunks and ticker
| Setting | Value | Source |
|---|---|---|
| clockGameMinPerRealSec | 1 | HIS rule C20 (Jeremy, 1:10 PM ET), his exact words: t4378u "Have it on a min to hour cycle for a day" and t4379u "I real min is 1 game hour", meaning 1 real minute = 1 game hour |
| tickRealMs | 100 | engine step, Game Builder (not a design number) |
| shiftsPerDay | 3 | HIS rule Z9 (11:22 AM ET): the day has 3 shifts |
| shiftGameHours | 8 | PLAN 4.1 example: one shift = 8 game hours |
| specialistsForFullDay | 3 | HIS rule Z9: one third idle per missing specialist out of 3 |
| sameShiftOutputPerWorker | 1 | NO PLAN VALUE (Z9 "gets more done"); placeholder: each worker on the shared shift adds 1x output |
| digGameMinutes | 60 | NO PLAN VALUE (bible number later); placeholder |
| buildRoomGameMinutes | 120 | NO PLAN VALUE (bible number later); placeholder |
| buildStairsGameMinutes | 30 | NO PLAN VALUE; placeholder |
| c12WorkStopsDuringWave | true | C12 open (team proposal "yes"); example value yes |
| c1WaveTimeLimitOn | true | C1 open (team proposal); example: on |
| c1WaveTimeLimitRealSec | 180 | C1 example: about 3 minutes, then remaining zombies walk away |
| breakdownOddsPerRoomPerDay | 0.05 | NO PLAN VALUE (feel preset, Dynamics Lead, B2); placeholder. Same odds on and off screen (his t4350u) |
| survivorCellsPerSec | 2 | NO PLAN VALUE; placeholder |
| zombieCellsPerSec | 1 | NO PLAN VALUE; placeholder |
| survivorHp | 5 | NO PLAN VALUE; placeholder |
| zombieHp | 3 | NO PLAN VALUE; placeholder |
| gunRangeCells | 6 | NO PLAN VALUE; placeholder (same floor only) |
| gunHitChance | 0.7 | NO PLAN VALUE; placeholder |
| gunIntervalTicks | 10 | NO PLAN VALUE; placeholder (1 shot per real second) |
| zombieHitChance | 0.5 | NO PLAN VALUE; placeholder (wave hit-or-bite rule MI M-010142, numbers not set) |
| zombieBiteChanceOnHit | 0.3 | NO PLAN VALUE; placeholder; sets the hidden bite flag only |
| zombieAttackIntervalTicks | 10 | NO PLAN VALUE; placeholder |
| zombieSpawnIntervalTicks | 5 | NO PLAN VALUE; placeholder |
| stuckRealSec | 5 | test definition (Game Builder): not at target and no move for this long = stuck |
| chunkWidthCells | 8 | r2 CHUNK-1 option E (CHUNK-PROPOSAL.md): 8 cells wide; TO CONFIRM with Phone Tech Support |
| chunkFloors | 2 | r2 CHUNK-1 option E: one chunk spans 2 floors; TO CONFIRM with Phone Tech Support |
| chunkMarginX | 1 | r2 CHUNK-1 option E: 1 chunk margin left and right only; TO CONFIRM |
| chunkMarginY | 0 | r2 CHUNK-1 option E: no margin up/down (rows load as they scroll in); TO CONFIRM |
| tickerHoldMinRealSec | 6 | Eve ruling (EVE-CHECK-M1B-r2): hold floor 6 s |
| tickerHoldMaxRealSec | 9 | Eve ruling: hold scales with length, capped at 9 s |
| tickerHoldCharsPerSec | 15 | Eve ruling: hold = characters / 15 per second, between the floor and the cap (103 chars = 6.9 s) |
| tickerMaxWaiting | 4 | Eve ruling (Q3): about 4 lines waiting at most |
| tickerMaxWaitRealSec | 60 | Eve ruling (Q3): a waiting line older than about 60 real s is dropped, except deaths (TK-26) |
| tickerTk02MinGapRealSec | 120 | Eve ruling: TK-02 at most once per level every 2 minutes (base clock real seconds) |
| tickerShowPlaceholders | true | Ticker events with no approved line show a line labelled PLACEHOLDER (t4352u flow); false = show nothing |
| surfaceMarginCells | 24 | Game Builder: open surface kept around the base for wave entry; the base itself has no width/depth limit |
| barracksBeds | 10 | HIS rule t4344u: barracks for 10 people |
