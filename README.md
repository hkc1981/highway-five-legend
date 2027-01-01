# 雪隧傳說 / Xueshan Tunnel Legend
Alpha 1.9.7 — an original playable browser driving experience, created independently of the reference game.

## Experience goal
Experience familiar stop-and-go traffic on a condensed northbound Snow Mountain Tunnel journey, without encouraging risky driving.

## Run
Serve the dist directory using any static HTTP server. No dependencies/build step. Run the full suite with `node --test` (Node.js 22+ recommended). See [AGENTS.md](AGENTS.md) for the current architecture, controls, handoff and verification checklist.

## Design
- Pure simulation: dist/engine.mjs (deterministic random seed, simplified IDM car following, selected lead vehicles' speed changes as disturbance, safety scoring).
- Original Canvas 2D perspective rendering: dist/render.mjs. No third-party models, road geometry, music, or proprietary assets.
- UI/game orchestrator: dist/game.mjs. Fixed 60 Hz simulation; renders at browser frame rate. Desktop keyboard + mobile pointer controls.
- Data-driven vehicles and scenarios. 2.6 km compressed conceptual route; NOT a geographic reconstruction, actual rules/limits, or exact vehicle specifications.
- Sound is optional synthesized non-musical engine ambience. Local records only.

## Evolutionary design experiment
A/B/C/D compared four parameter sets against an early baseline, using deterministic ACC drivers.
Selected A: more credible stop-and-go behavior while still completing in under four minutes on ACC.
Holiday baseline: 148s, minimum visible traffic mean 57 km/h. A: 226s, minimum 8 km/h; approx. 46% of the measured middle-route sample below 36 km/h, zero collisions.
The initial disturbance is scripted; following vehicles respond dynamically. This is not a validated traffic-engineering model.
Human playtesting is required before judging whether congestion is actually fun.

## Next
Human experience review; more natural variation and lane changes, improved models and audio; road data and true geometry; additional segments; multiplayer.

## Alpha 0.2
Two additional drivable vehicles: fictional highway coach and tracked tank. Vehicle length/width are used for clearance, collisions, and car following; each has different speed, steering, braking, and viewing height. Added coach NPCs, separate per-vehicle records, and original projected models. Tank turret is decorative (no combat).

## Alpha 0.3
Live minimap: northbound route, tunnel entry/exit or endpoints, current player arrow, nearby NPC lane positions and braking, selectable 600 m / full-route view.

## Alpha 0.4
Tank-only fictional arcade firing (Space or on-screen button). Visible projectile and stylized explosion, destroyed NPC removed, hit counter, cooldown, optional synthesized sound. Other vehicles cannot fire. Original simplified game effects; no combat on ordinary vehicles.

## Alpha 0.5 – traffic realism
- Original projected passenger, SUV, hatchback, coach, truck and tank geometry: bevelled bodies, separate bonnet/cabin, tyre/wheel detail, glazing, layered light lenses, material shading, low-cost grain.
- Traffic in front and behind; occupancy clearance makes a stopped vehicle straddling the centre block both lanes. NPC-to-NPC and NPC-to-player following, honks, animated non-interactive driver complaints after extended stops. NPCs resume when unblocked.
- Rear view (R / 後視) uses reverse camera projection and front-facing traffic models. V / 視角 still toggles forward cockpit/chase.
- Tunnel road uses 3.5 m lanes, 7.6 m paved width, 1.255% northbound grade cue, raised walkways, double solid white marking; entering centre line within tunnel is penalized but allowed in this fictional sandbox. The 2.6 km route and spline remain illustrative, not surveyed geography.
- Fictional world-space projectile trajectory, no homing or lane-following; air/ground debris, smoke, original generated game effects compressed to MP3. Audio opt-in. No music.
- Verification: deterministic scenarios for two-lane obstruction, queued traffic, honks, driver exits/resumption, side impact, straight projectiles, no retargeting and debris, plus all 15 scenario/vehicle combinations.

## Alpha 0.6 – reverse gear, brand/paint diversity, detailed vehicles and driver assets
- Stop and shift D/R using G or the gear button. Gas moves in the selected direction, brake stops the vehicle; ACC is disabled in R, auto rear view, rear distance and warning signal, collision checks in both directions. Reverse is bounded at the entry approach. Minimap reflects reverse direction. R remains rear camera.
- Eight drivable classes (including wagon, van, coupe), 11 NPC body profiles, brand/model selection and 18 representative paint colors. Twenty real brand names, plus fictional tank prototype; 54 profile/brand/model catalog entries. Names use small ordinary text badges; geometry, lights and color palettes are original approximations, not licensed replicas or manufacturer paint codes.
- Cached projected 3D meshes with near/mid/far detail, rounded cross-sections, sculpted bonnet/boot/cabin, wheel arches, tread, spokes, mirrors, door seams, rails, different fascia and lighting, brand plates, distinct cargo and coach bodies. No exact original-brand logos reproduced. There is no claim of a measured perceptual percentage increase.
- Eight original generated, photorealistic transparent driver cutouts (209 KB atlas, optimized WebP) with different proportions, occupations, expressions and gestures, plus distinct patience/honk/exit timings and a step/weight-shift animation. They are non-interactive, not rigged 3D people.
- Sources for brand/model inspiration include https://www.toyota.com.tw/model_car.aspx, https://new.nissan.com.tw/nissan/cars/lineup, https://www.tesla.com/zh_TW/model3, https://www.lexus.com.tw/showroom/NX, https://www.volkswagen.com.tw/zh/models/tiguan.html, https://www.hino.com.tw/300series. In-game models represent contemporary and historic road vehicles, not a live sales inventory.
- 24 scenario/vehicle ACC regression cases and reverse, brand/color, two-lane blockage, collisions, reactions, mesh detail/cache and effects tests.

## Alpha 0.8
- Persistent traffic stream per lane; queue-aware rear replenishment.
- Independent 360° turret (Q/E or hold arrows); original articulated 3D tank geometry.
- Original coach sky-blue/navy livery referencing Kamalan, with fleet wordmark.
- Three new original generated horn samples; alternate driver sprite poses with exit, walking, gesture, and return states.
- Large D/R shift button, with automatic rear camera on reverse.
- Heading-based steering and drivable raised shoulder; oriented vehicle collision checks, speed-dependent damage/debris, crash momentum, rotation and rollover. Heavily damaged NPC vehicles remain wrecked; no pedestrian harm simulation. Physics and vehicle art remain stylized arcade approximations.

### Alpha 0.8.1
Vehicle-body collisions use three original generated Foley samples (light bumper, heavy body crunch, and side scrape). Each contact emits an independent spatial audio event, with gain, pitch and stereo position based on closing speed and distance; artillery impact retains its separate explosion track.

## Alpha 0.9 — Original road and vehicle visual upgrade
- World-anchored asphalt aggregate, concrete surfaces, tire marks, raised tiled walkways, drainage grates, cast lining joints, cable trays, LED luminaires, signage, fan meshes, dual solid tunnel markings and a layered portal.
- Original generated Taiwanese mountain panorama, procedural foliage and galvanized roadside guardrails. Terrain and the tunnel are artistic approximations of a compressed route.
- Higher-resolution wheels and tire grooves, additional light lenses, bumper inserts, panel details, interior glazing and environment-aware paint shading; existing physics and vehicle selection remain intact.

## Alpha 1.0 — WebGL 2 / PBR and geographic data
- Optional full GPU world and vehicle rendering, depth buffering, smoothed/subdivided paint meshes, 32-segment tyres, metallic/roughness-based GGX lighting, reflected tunnel lighting and rasterized 3D terrain. Browser without WebGL 2 safely falls back to the enhanced Canvas renderer.
- Road alignment uses approximate portal anchors and the Freeway Bureau northern maintenance branch Bluetooth traffic data v2 chainage/coordinate table (p. 14), with a compressed 2.6 km play distance. This is a geographic approximation, not an engineering survey or a complete OSM road network.
- Mini map modes: nearby, whole route, interactive OSM raster base layer (loaded on explicit selection only, displayed attribution © OpenStreetMap contributors · ODbL; https://www.openstreetmap.org/copyright and https://operations.osmfoundation.org/policies/tiles/). OSM does not supply our game geometry.
- Terrain source reference: Ministry of the Interior, 2024 20 m DTM, https://data.gov.tw/dataset/169807 (Government Open Data License v1.0). The published baseline does **not** bundle actual MOI grid files. Import extracted TWD97 TM2 zone 121 ESRI ASCII grid / 20 m XYZ / JSON in the main menu. Interpolation uses only covered cells and applies to outdoor terrain, not to the underground road. No data is uploaded; current session only.
- JSON import fields: ncols, nrows, cellsize, xllcenter/yllcenter (or xllcorner/yllcorner), nodata_value and values (flattened north-to-south rows). The input may also be whitespace-separated N E H or E N H. The user must obtain actual tiles from the official dataset.
- Original AI-generated tree sprite atlas and mountain environment photo, used as alpha-cutout crossed world-space vegetation geometry and material in the 2D fallback. No assets from other games.
- Test environment cloud browser exposes no WebGL 2. Native EGL / OpenGL ES 3 software rendering verifies shader compilation, linking and frame rendering; actual end-user GPU performance remains unverified. Browser fallback and live OSM map were checked interactively.

## Alpha 1.1 — Mobile-first controls and rendering
- Responsive portrait and landscape menus, fixed start button, safe-area spacing, compact HUD, collapsible minimap and larger touch targets.
- Separate steering and accelerator/brake clusters, concurrently held pointer sources, slide between controls within a cluster, and release/reset on cancellation, pause, focus loss or rotation. Tank turret and fire controls are assigned to independent thumb areas.
- Touch defaults to chase camera; landscape framing pulls the player vehicle clear of the instrument panel. Camera toggle, rear view, D/R and ACC remain available.
- Auto quality uses a mobile frame cap and adaptive resolution, lower distant-detail budget and fixed physics ticks. High, smooth and fallback modes are available in the pause menu. Desktop keyboard controls stay intact.
- The 390×844 and 844×390 viewports were visually inspected in a cloud-browser Canvas fallback, including start, standard driving, tank controls, map expansion, held accelerator and pause. Actual iPhone/WebGL performance and physical multi-finger input were not tested on hardware; independent inputs are covered by automated unit tests.

### Alpha 1.2 — Direct forward/reverse touch pedals
- Right-hand pedals are forward (accelerator) and reverse (brake/then reverse). Either opposite-direction pedal decelerates to zero before changing gear, and pressing both brakes only. Reverse disables ACC; release never initiates a gear change. Automatic direction shifts retain the existing rear/forward camera behavior.
- The mobile HUD shows drive direction or braking rather than requiring a manual shift. Desktop keyboard/manual gear controls remain unchanged.
- Deterministic tests cover all 24 combinations, directional transitions at zero speed, ACC cancellation, dual-pedal braking, release, and the reverse boundary.

### Alpha 1.3 — Featured vehicles and traffic variety
- Direct main-menu selectors for the existing drivable articulated tank and a distinct Suzuki Swift five-door compact profile. Both remain in the normal car selector; choosing Swift under the hatchback brand catalog also uses the Swift-inspired geometry.
- Swift has a shorter original body shape, contrasting cabin trim, distinct front/rear lights, responsive handling, and eight approximate paint colors. Brand/model names are ordinary reference text, not official manufacturer artwork.
- Each scenario initially includes a Swift and a tank on the highway, with occasional additional examples from continuous traffic generation. NPC tanks are traffic vehicles only, not autonomous weapons, and use heavier impact resistance. Player tank retains cannon, turret, controls and reverse/forward behavior.
- Verified both quick-selection buttons, tank turret rotation and firing, and Swift chase view in responsive browser fallback. Real device GPU rendering remains unverified.

### Alpha 1.4 — autonomous incident simulation
- Dynamic mode uses independent per-driver attention, patience, caution and assertiveness. Choose classic, dynamic, or dense-event mode before departure. Each trip shuffles a seeded incident deck.
- Ghost congestion, driver conflicts, sudden braking, tire failure, breakdowns, local tunnel lighting outages; delayed NPC responses can generate physical multi-car collisions, damage and debris. The response state machine spawns police, ambulance and fire vehicles with original fictional markings, roof flashers and proximity sirens; other drivers can yield or attempt to bypass an obstruction only when space permits. Incident markers, live alerts and the pause-screen log show local state.
- This is local procedural game AI, not live traffic or a connected language model. Recovery times are accelerated and bounded; if access remains blocked, the simulated incident clears via fallback. Route remains the 2.6 km compressed experience. Original WebGL and compatibility rendering paths are preserved.
- Regression: `node tests/traffic-events.test.mjs` alongside the existing test suite.

### Alpha 1.5 — spatial pedestrian collisions, turret camera and panic
- Drivers exit only into free space beside actual rotated vehicle collision bounds, plan short avoidance detours, and return without walking through the car. Moving vehicles stop for pedestrians; recovery separates pedestrians if a displaced wreck closes their space.
- Tank view tracks the independent turret through a complete 360° turn. Chase/first-person cameras share the projectile direction and perspective; the rear-look override is temporary. A clipped perspective road renderer preserves arbitrary headings in Canvas compatibility mode.
- Vehicle blasts create a shockwave, flying debris, flame, dark smoke and persistent burnt collision bodies, not graphic human injury effects. Dynamic incidents dispatch response vehicles. Direct witnesses brake or yield, allow extra space, return to their cars and spread fear to other nearby drivers; fear decays over time and influences safe avoidance.
- Regression: `node tests/turret-pedestrian-panic.test.mjs`.

### Alpha 1.6 — simplified mobile driving pedals
- The right-hand controls are 倒退 (left) and 油門 (right); an opposite pedal brakes in the current direction until velocity is zero, then starts movement in the requested direction. Holding both is brake-only, cancels ACC, and does not change direction.
- Manual D/R controls are hidden and disabled on the mobile layout. The HUD shows 前進/倒退/煞車/停車 and the pedals describe the active action. The camera follows actual direction while using the pedals, even after a manual rear-view override; a deliberate tank turret rotation can temporarily aim independently.
- Desktop full-size keyboard/manual gear behavior is preserved. Independent pointer sources allow both pedals or steering and pedals to be held. Mobile keyboard accelerator/brake keys also behave as directional pedals.

### Alpha 1.7 — model-specific vehicle reconstruction
- 50 road vehicle designs use individual manufacturer-reference-inspired dimensional envelopes, axle positions, body contours and separate headlight, tail light and grille meshes instead of shared hashed category shapes. Taxi and Swift duplicates share the matching underlying model; Mazda3 sedan and hatchback are separate. The fictional tank is retained.
- Physical collision length/width use the chosen vehicle dimensions. Canvas and WebGL share model identity in their LOD caches. Representative model years/markets, approximated commercial bodywork and original procedural mesh limitations remain; see [VEHICLE_REFERENCES.md](VEHICLE_REFERENCES.md).
- Expand the 3D 車款預覽 section in the selector to view the same model from front and rear and see its representative dimensions. The preview renders only on demand.
- Regression: node tests/model-designs.test.mjs verifies all 50 independent road designs, dimensions, meshes, LODs and collision envelopes.

### Alpha 1.8 — six individually sculpted passenger cars
- Reduced the branded traffic and drivable passenger catalogue to Toyota Corolla Cross, Honda CR-V, Mercedes-Benz GLC, BMW X1, Tesla Model Y and Mazda CX-5, selected as representative common Taiwan-market models, not a definitive registration ranking. Coaches, trucks, taxi (Toyota), emergency vehicles and the fictional tank are retained; commercial support vehicles have no additional manufacturer brand.
- Each active car has its own authored body and glasshouse stations, dimensions, axle layout, curved loft, wheel openings, lights, grille, door seams, mirrors and wheel designs in `dist/models/`. The shared surface tessellator in `dist/precision-vehicle.mjs` creates the actual geometry rather than stamping brand details onto a generic shell. Near mesh approximately 11–12k triangles, distant mesh approximately 2.3k; shared caching and mobile distance thresholds.
- Menu now previews front, side and rear of the actual game mesh. Physical collision dimensions match the selected model; drivetrain values are balanced for play. Original stylized approximations based on publicly visible factory references, not manufacturer CAD or exact licensed assets. See [VEHICLE_REFERENCES.md](VEHICLE_REFERENCES.md). Real-device GPU and mobile performance remain to be tested.

### Alpha 1.9 — diversified, sculpted road cars and ultra LOD
- Seven passenger cars: Toyota Corolla Cross, Honda CR-V, Mercedes-Benz C-Class (W206), BMW 3 Series (G20), Tesla Model 3 (Highland), Mazda3 5D (BP), Suzuki Swift (2024). Two SUVs, three sedans and two hatchbacks. Added original Suzuki Carry light flatbed and Toyota Town Ace Van, both selectable and present in traffic. Tank, coaches and generic commercial service vehicles remain.
- Individually authored hood, shoulder, roof and rear profiles, wrap-around lamps and body panel details, open flatbed cargo architecture or high-roof van side panels, physical dimensions. Original approximations informed by manufacturer documents, not licensed CAD.
- Shared vertex normals; depth-tested vehicle preview and limited CPU raster fallback for the player's car, refined clearcoat lighting for WebGL. Preview now shows an actual triangle count. Normal traffic uses near ≈ 11–12k and distant ≈ 2.3k. Optional `ultra` tessellation samples the original continuous body/greenhouse curves rather than adding coplanar triangles; seven passenger cars 100,276–106,510 triangles. Opt in via preview button or Pause > Graphics on desktop WebGL: player car only, not NPCs. First generation can take seconds. Mobile live gameplay remains normal LOD; only one ultra CPU/GPU mesh cached. Desktop/mobile GPU performance has not been measured on physical devices.
- Tank visual upgrade: original M1A2T-inspired broad angular turret, long bustle/basket, side skirts, subtle woodland camouflage and track details. Fictional arcade mechanics, collision hull and projectile origin stay unchanged; published photo reference, not a technical replica.

### Alpha 1.9.1 — Carry cab-over rebuild
- Replaced the passenger-car-derived Carry loft with a dedicated original truck body, based on the Taiwan Suzuki dimensional drawing and front/side reference photos: painted cab with framed windscreen and doors, horizontal grille and separate rectangular lamp clusters, shaped wheel openings, steel wheels, ladder frame and axles, shallow pressed-metal 2.565 × 1.660 m tray, drop sides and rear lamps. The independent cab and tray use real geometry in the same renderer in-game and in the preview.
- Normal/low/ultra counts: 13,156 / 3,972 / 100,036 triangles. The shape and structural details survive LOD changes; the former distorted glass-bubble cab is removed. Other vehicle models and gameplay mechanics are unchanged. The preview button now distinguishes selecting ultra from the actual active count.
- Factory reference is public imagery, not licensed CAD, photogrammetry or scanned assets. Dimensions match the published overall measurements; body details are authored visual approximations.

### Alpha 1.9.2 — dedicated fourth-generation Swift
- Rebuilt Suzuki Swift as independent compound body and cabin surfaces using Taiwan 2024 reference: shorter rounded front, clamshell hood shut line, full swept projector lamps with L-shaped DRLs, dark rounded grille, floating-roof pillars, body-colour roof, sculpted door panels, wheel arches, rear combination lamps, and dual-tone alloy wheels. Original visual approximation, not official CAD or a licensed scan.
- Published dimensions 3.860 × 1.735 × 1.480 m, 2.450 m wheelbase and 185/55R16 tires; current simulated physics and fleet retained. Dedicated mesh counts 12,116 near, 3,056 distant, 99,222 ultra triangles. Regression verifies front/rear lamp visibility in software rasterization, not only mesh existence.


### Alpha 1.9.3 — dedicated Honda CR-V sixth-generation facelift
- Replaced only the CR-V with an independent original shell and greenhouse referenced to the Taiwan 2026 e:HEV Prestige facelift. Long hood, slim projector/LED lamps with black six-sided honeycomb grille, painted hybrid bumper and wheel-arch extensions, three side window openings with bright trim, door-mounted mirrors, tall wraparound L-shaped rear lamps, roof spoiler and dark paired-spoke 19-inch-style alloy wheels. Official dimensions 4.690 × 1.865 × 1.680 m, wheelbase 2.700 m. Axle track, panel stations and trim detail are visual approximations; not manufacturer CAD.
- Game/normal LOD ~11.5k triangles; distant ~3.1k. Optional Ultra remains compatible, but fidelity is governed by correct proportions and distinct parts, not polygon density. Visual acceptance belongs to the player; no browser visual approval claimed. Swift and all other vehicles unchanged.

### Alpha 1.9.4 — dedicated Tesla Model 3 Highland
- Replaced only Tesla Model 3 with an original independent low EV body, using official 2024+ standard RWD / Long Range proportions and exterior references: closed, rounded nose, swept slim headlamps, long panoramic glazed roof with painted arch rails, flush dark door handles, C-shaped rear lamps, low rear diffuser and 18-inch-style Photon aero wheels. Original hand-authored curves, not scanned or licensed CAD.
- Overall 4.720 × 1.850 × 1.440 m; wheelbase 2.875 m, 1.584 m tracks, 235/45R18 tires. Mesh counts 11,302 near, 2,814 distant and 101,174 ultra triangles. Same mesh used by preview and game. Other vehicles retained; visual acceptance belongs to the user.

### Alpha 1.9.5 — dedicated Toyota Corolla Cross facelift
- Rebuilt the 2025 Taiwan Hybrid flagship-inspired Corolla Cross as its own compact SUV surfaces: body-colour fading honeycomb apertures, narrow connecting dark bar and swept Bi-Beam lamps, lower trapezoidal intake and silver skid plates, rounded-square black wheel arches, black rocker cladding, pointed rear quarter glass, hatch spoiler, horizontal red/clear tail lamps and machined dual-tone 18-inch-style alloy wheels. Public factory references, not licensed CAD.
- Overall 4.460 × 1.825 × 1.620 m, 2.640 m wheelbase; representative .955 m front and .865 m rear overhangs, 225/50R18 tires. Model counts 11,766 near, 2,994 distant, 102,800 ultra. Same surface and dimensions used by player, NPC and yellow taxi, with taxi roof sign preserved. All other models and controls unchanged; visual acceptance remains with the player.

### Alpha 1.9.6 — vintage Daihatsu Delta truck series
- The truck category now offers Suzuki Carry and Daihatsu Delta (大發). Delta is also included in every seeded traffic scenario. Independent cab-over body with four round sealed-beam lamps, vertical metal grille, rectangular upper signals, aged silver steel bumper, near-upright rubber-framed windscreen, long-stalk mirrors, green farm livery and painted 農-inspired marking, open drop-side cargo bed, leaf spring ladder frame and steel wheels. Multiple paint choices, default farm green.
- User-provided photo and first-generation Delta 1500/2000 period references guide the appearance; exact trim and year unknown. Proportional game estimate 4.680 × 1.720 × 1.985 m, wheelbase 2.460 m, not official specifications. Older truck handling is game-balanced.
- Normal 11,504 / distant 3,424 / ultra 99,488 triangles. Existing Carry remains unchanged; player and NPC share the new model. External appearance acceptance is deferred to the user.

### Alpha 1.9.7 — dedicated Mercedes-AMG C43 W206
- Rebuilt only the C-Class, choosing the AMG C43 4MATIC saloon styling matching the user's white reference image: independent long bonnet with twin power domes, sculpted three-box body, Panamericana-inspired vertical grille bars, separate LED projector assemblies and swept lower bumper air intakes, black panoramic glass roof, horizontal split tail lamps, subtle rear lip, diffuser and four individually modelled round exhaust outlets, multi-spoke 20-inch-style wheels. No official CAD, external asset, or exact logo artwork.
- Original geometry uses the C43 overall measurements 4.791 × 1.824 × 1.450 m, 2.865 m wheelbase, representative front/rear tracks 1.593/1.604 m and 20-inch staggered tires. Normal 12,113 / distant 3,051 / ultra 102,521 triangles. Player and NPC use the same mesh; catalog retains C-Class identity, label now specifies AMG C43. Handling and other car designs unchanged; final visual acceptance remains with the player.
