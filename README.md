# SKY DOMINANCE v1.11.0 — Archipelago

**Build 23** contains the complete game. All 11 aircraft, the airport hangar and taxi route, all six carriers, the flight deck, missions and Endless Combat are included. Your existing saves use the same storage key on the same website and browser profile.

## A quick sightseeing flight

Choose **Missions → Coastal patrol** to start in the air near Falcon, or choose **Free Flight** for the usual hangar and carrier starts. From Falcon, look northeast for the lower city and southwest for the upper city. The two street grids on the minimap mark their centres. The ground map still switches to taxi or deck guidance during departure.

- Each island has two cities using the supplied City V2 buildings, sidewalks and residential streets. A city has four rotated neighbourhoods, tree-lined roads and night lights. The ground rises from a coastal shelf to mountain ridges around the airfield.
- Six terrain layouts repeat in different orientations. Each one has its own coastline, graded roads, erosion patterns and roughly 90,000 to 103,000 woodland trees. Original 3D trees appear close to the camera. Distant trees use views rendered from those models. On slower hardware, lower Graphics or Terrain radius in Settings.
- The flight model, terrain mesh, ocean depth and relief chart use the same elevation data. Surf, reflections, ship foam and wave crests are visual effects. Water contact stays at mean sea level. Buildings and individual trees are visual scenery without separate collision volumes.
- Nearby traffic circuits and the formation leader now clear the higher terrain. The existing jet models, saved aircraft and takeoff controls are unchanged.

## Updating an existing copy

Extract into a fresh folder and keep the directory structure intact. For a static website, upload the contents of that folder to the published directory with `index.html` at its root. Include `assets`, `vendor`, the JavaScript modules and `sw.js`. After the first online load, reload once if the previous service worker is still in control. Look for **V1.11.0** beside CURRENT AIRFRAME. The Windows launcher requires Python 3.

## First flight

1. Extract the full ZIP. On Windows with Python 3 installed, run `START-WINDOWS.bat`. Keep the server window open while you play.
2. Open **Play → Free Flight → Choose departure**. Your selected aircraft appears above the two location cards.
3. Click **Airport** or **Aircraft carrier**. You can also use the top-row **1** or **2** keys. Esc backs out of the chooser. Restart Sortie uses your previous choice.

**Airport** starts inside Falcon Airbase's maintenance hangar. Hold Shift to increase power, Ctrl to reduce it and B to brake. Leave the mouse near the centre for assisted steering. Follow the green pavement arrows out of the hangar, left onto A, right onto A1, then right onto the runway. The minimap shows the route, and the HUD counts down to each turn. The taxi speed limiter slows the aircraft at corners. Press T to toggle manual mouse steering if you want to make the turns yourself. Use the taxiway and a connecting exit, then line up on the runway to release the limiter. Use full power and aim up at the speed shown on the HUD.

**Aircraft carrier** starts aboard CV-01 Resolute near the stern, facing the bow. The aircraft moves with the ship while parked. Hold Shift for full power, stay between the green lights and aim up when the HUD calls for lift-off. Assisted launch adds acceleration on the initial roll so even the heavy aircraft can leave the deck. This is a Free Flight gameplay feature. Heavy aircraft still have their original restrictions in carrier landing missions.

## Scenery and controls

- The airport uses the supplied regional GLB, with its runway centred on the existing navigation and mission coordinates. The runway measures 2,400 × 60 m. The maintenance bay has an open front, a deeper interior for Concorde, floor markings, lighting and clearance for the B-2.
- The supplied Type 004 OBJ and its two textures are packaged as a GLB. The simulator follows the shape of the approximately 328 m deck and uses a straight launch path. Visual details such as antennas and service vehicles have no individual collision models.
- The ground HUD shows the actual lift-off speed for the current airframe and flap setting. Press C to cycle views. Use Esc to pause or restart.
- Three.js r160 and its licence are included. Keep the vendor folder with the game. If an earlier installed version appears after updating, reload the page after the browser finishes caching the new build.
- Run `npm test` with a current Node.js installation for the automated checks. The island suite checks 121 airfields, both city sites, every woodland layout, route heights and the Three.js scenery as new islands come into range. The departure tests run the flight loop with rendering disabled, testing both starts and both takeoffs for every aircraft. They also check taxiway and deck boundaries, deck motion, brakes, manual steering and restarts.

## Earlier release notes

# V1.9.2 — Flight Deck

- Replaced the placeholder cockpit with a procedural 2.5D cockpit with aircraft-family layouts, live instrument displays, analog gauges and a transparent HUD combiner. These are stylized, not exact real aircraft cockpits.
- Existing map feeds the cockpit navigation display. Existing combat, flight controls and mouse wheel zoom remain. Press C to cycle views.
- Build 21; service worker updated.

# V1.9.1 — Endless Combat

Choose **COMBAT MODE** in the main menu and deploy an owned combat aircraft. All eight smaller jets and the B-2 arcade bonus aircraft are eligible. Concorde and SR-71 remain available in free flight and their usual missions, but cannot enter combat.

- Move the existing green cursor onto a marked red enemy contact. A green bracket and LOCKED label confirm acquisition; the aim cursor remains your flight control.
- Top-row **1** selects missiles; **2** selects rounds; **3** selects flares. Numpad keys are not used. **LMB** activates the selected item; hold LMB for repeated gun rounds. Flares can be released without a target.
- Unlimited ammunition, countermeasures and fuel. Short cooldowns keep effects and combat state bounded. Flare countermeasures cancel incoming arcade missile tokens, not incoming gun rounds.
- Four computer-controlled aircraft continually respawn. Enemy attacks and player hits are fictional arcade tokens, not a real-world weapon or tactical simulation. Red radar contacts, lock brackets, health, kill/loss counts, incoming warnings and visible projectile trails are included.
- Defeated opponents award 350 CR when the player is active. Player losses automatically redeploy after the normal crash animation; kills and losses carry across automatic redeploys. Esc pauses, restarts or returns to the hangar. Manual restart or hangar exit resets the combat score, not saved credits.
- Previous aircraft files and their control animations, thrust vectoring, free flight, missions and save key are preserved. Build 20 updates the service worker cache, including combat.js.
- Regression tests: `npm test` includes simulated Three.js combat scene tests, acquisition, weapon selection, damage, flare protection, respawns, menu gating and cleanup, plus prior aircraft/TVC/mission checks. The full WebGL browser game was not run because the Three.js CDN is unavailable in the test environment.

# V1.8.0 — SR-71 Blackbird

- Eleventh aircraft: Lockheed SR-71, imported from the supplied FBX. 150,000 CR; game-tuned 960 m/s top speed, 26,000 m ceiling, 32.74 m length and 16.53 m model wingspan.
- Four source elevons and two canted rudders respond to pilot input. F selects approach trim (the real aircraft has no conventional flaps). G toggles extended/retracted gear; the supplied extended gear is preserved, closed door panels are approximations.
- Original seven base-color and normal maps, metallic/roughness maps packed for glTF (one missing roughness map uses a default). Two afterburner exhausts use v1.7.1 fire shader.
- Blackbird Mach 3 cruise mission: 15,000 CR for 30 seconds at or above Mach 3 and 23,000 m. Visible in Exclusive Operations.
- The flight model is game-tuned, not an engineering simulation. No intake-spike or detailed gear-fold animation.
- All ten existing aircraft assets are unchanged. Cache version updated; saves retained. Check source model redistribution license before publishing.

# V1.7.1 — Afterburner and flight-control animation update

- Orange, yellow and white-hot 3D exhaust plumes with animated turbulence, shock patterns and throttle-dependent length. Dry thrust is subtle; the Hawk and B-2 do not gain afterburners. TVC plumes follow the existing nozzle axes.
- Re-rigged the ten imported aircraft. Flight input now directly drives elevators, stabilators, canards, elevons and differential roll surfaces; F cycles the two flap/approach settings. Some baked surfaces were extracted or cut from the original mesh and use approximate hinges. Not every real-world control or mechanical linkage is modeled.
- F-14 wing flap groups follow the variable-sweep wing hierarchy; flap extension is reduced when wings sweep aft. Concorde and B-2 animate elevons for pitch, roll and game approach trim, not conventional flaps.
- Existing flight physics, missions, aircraft scale, prices, saved data and TVC limits retained. Build 17 cache revision. Each GLB is below 25 MB.
- Tests: all ten imported model loader and animation regressions, pitch and roll commands, F stages, neutral position, TVC movement, exhaust/fuel visibility and Concorde missions passed. Original neutral triangle area and embedded texture bytes verified against v1.7.0. Custom shader logic compiled and linked in isolated Mesa OpenGL with Three.js chunks stubbed. Full Three.js/WebGL gameplay was not tested (CDN inaccessible, browser WebGL unavailable).

# SKY DOMINANCE

A standalone single-player jet flight game built with HTML, CSS, ES modules, WebGL and Three.js r160. Eleven imported textured airframes, mouse-aim flight controls, free flight, missions, endless arcade combat, local progression, generated terrain, a 3D hangar and a PWA service worker are included.

## Run locally (Windows / macOS / Linux)

1. Extract the entire ZIP into one folder. Keep `assets/` and `vendor/` next to `index.html`.
2. In that folder, open a terminal. If Python 3 is installed, run `python -m http.server 8000` (on Windows, `py -m http.server 8000` also works).
3. Open `http://localhost:8000` in Chrome, Edge or Firefox. Do not double-click `index.html`: modules, GLB fetching and PWA caching require an HTTP origin.
4. The bundled renderer works locally without an internet connection. Service-worker caching starts after the hangar loads. Browser storage and progress are specific to the address and port you use.

### Development

The game runs without a build step. To restore a missing vendor module, use `npm install` followed by `npm run setup`. The optional `npm start` command starts a development server and may download http-server.

### GitHub Pages

Upload the extracted project files, including `assets/` and `vendor/`. Place `index.html` at the site root. Keep the file names, directories and capitalisation intact. If updating the same site, keep the same address to continue using your browser save.

## Flight quick start

- Select **PLAY** then **Free Flight → Choose departure** to pick the airport or carrier for your selected aircraft.
- Hold **Shift** for full power and keep the cursor near the centre as you accelerate. Aim up at the HUD speed. The Hawk T1 with takeoff flaps needs about 160 km/h.
- Return the mouse close to center for roughly level flight. Move it left/right to bank and turn; above/below center to climb/dive. Avoid full deflections near the ground.
- **Shift / Ctrl:** increase/decrease throttle. **Space:** hold afterburner (not available on the real-world-inspired Hawk T1). **G:** gear. **F:** cycle up/takeoff/landing flaps. **B:** hold airbrake. **C:** cycle chase, cockpit-view, free-look, orbit, wing and flyby. **Esc:** pause. Drag in free-look to orbit the aircraft.
- **Mouse wheel:** scroll up to zoom in, down to zoom out. Chase, free-look and orbit cameras use fixed aircraft-relative distance, independent of speed and afterburner; cockpit, wing and flyby use manual optical zoom. Flyby intentionally watches from a fixed point until the next pass. Zoom carries over between camera modes and sorties during the session. Terrain avoidance may move the camera near the ground.
- **Z:** toggle trick mode while airborne. Move the mouse up/down for continuous local pitch and left/right for continuous local roll. Combine both axes for freestyle maneuvers; return the cursor to the center to stop rotating. There are no preset trick keybinds. Start high above the ground with enough energy. Press Z again for normal assisted flight and smooth attitude recovery. Trick mode uses an arcade approximation of inertia and high-angle-of-attack flight, not validated real-world aerobatics. Turn it off before landing.
- Landing: line up with the long north–south runway (visible on the minimap), extend gear and landing flaps, reduce power, keep wings nearly level, descend gently and aim to touch down below roughly 1.9 × stall speed. The carrier is marked in amber on the map when near it; carrier mode starts on approach.
- Credits: +100 per active airborne minute, +150 takeoff, +350 landing, +250 first Mach 1 crossing per flight, and the rewards listed on each mission. Aircraft purchases are permanent. Activity expires after 45 seconds without input; switching away pauses the flight. Progress is stored locally in the browser, per origin. Settings includes JSON save export and reset. The game is not multiplayer and has no server-side anti-cheat.

## Included and limitations

- Eleven imported, textured GLB aircraft converted from the user-supplied archives. Original procedural airframe meshes are no longer included. See v1.4 notes for animation limitations and asset provenance.
- Flight is a tuned simcade energy/lift approximation, not an engineering-validated simulator. Aircraft vary in max speed, stall speed, thrust response, turn rate, roll and thrust vectoring. The Hawk does not have an afterburner and cannot go supersonic in normal flight.
- The world includes two cities and an airbase on each island, mapped forests, eroded ridges, coastal shallows and six moving carriers. Runways and carrier decks are marked on the minimap.
- PBR materials, ACES tone mapping, real-time shadows, instanced scenery, dynamic terrain chunks, additive exhaust, simple vapor and crash sparks are implemented. True screen-space AO, postprocess bloom, full motion blur, volumetric clouds, high-resolution scanned textures, physical heat distortion, detailed destruction, and a certified 60 FPS guarantee are not included. No claim of commercial AAA fidelity is made.
- The new scenery, taxi route and departure chooser were checked in Chromium with WebGL. Performance depends on browser, GPU, screen resolution and graphics settings.

## Files

- `index.html` and `style.css` provide the interface.
- `game.js` runs the main loop, flight model, HUD, menus and save system.
- `aircraft.js`, `tvc.js`, `cockpit.js`, `combat.js` and `audio.js` handle aircraft animation, thrust vectoring, cockpit, combat and audio.
- `world.js`, `scenery.js` and `departures.js` handle terrain, the fleet, airports, spawn positions, taxi guidance and deck launches.
- `islands.js` reads the terrain atlas, places city sites and trees, and draws the chart. `districts.js` assembles towns and manages tree detail. `surfaces.js` draws land, ocean and sky.
- `assets/` holds the 11 aircraft, scenery models, textures, height data, location previews and icons. `vendor/` contains Three.js.
- `sw.js` and `manifest.json` support installation and offline play.

### Scenery sources

| Supplied archive | In-game use |
| --- | --- |
| `low-poly-city-v2.zip` | `city_merged.gltf` with its texture atlas, converted into `town.glb` and repeated in linked neighbourhoods |
| `tree-low-poly-lowpoly.zip` | Both FBX trees and their texture in `woodland.glb` |
| `maple-tree.zip` | The COLLADA maple, bark and leaf textures in `woodland.glb`, plus the grass and ground cover textures on terrain |

The atlas in `treetops.webp` comes from rendering those three trees. The mountain and coast data in `relief.bin` are original synthetic terrain. `cover.webp` contains ground shading for the matching tree positions.

Three.js is MIT licensed, copyright Three.js authors. The airport and carrier come from the supplied regional-airport-fictional-civil-airport and type-004-aircraft-carrier archives. Original model and texture rights remain with their creators. Check the original model terms and attribution requirements before public distribution.

## v1.2 rendering update

- G-force remains on the HUD and in the flight simulation, but never darkens the screen.
- World-space water waves are filtered by pixel footprint and viewing distance to reduce shimmering and moiré. Water and terrain share logarithmic depth precision and distance fog.
- Terrain tiles use a fixed grid, matching edge normals, smooth biome coloration, a wider streamed horizon, and bounded per-frame tile creation. Shadow positions are stabilized to reduce shimmering.
- The service-worker cache is upgraded to v3. If an older installed build remains visible after updating, reload once after the new worker activates. Existing local saves are preserved on the same origin.
- Manual wheel zoom and Z mouse-controlled trick mode from v1.1 are unchanged.

## v1.3 — Archipelago Operations

- Rebuilt all seven original airframes with higher-resolution geometry, differentiated silhouettes, recessed intakes, shaped canopies, revised wing geometry, landing gear detail and open exhaust nozzles. These are procedural aircraft-inspired models, not photogrammetric or licensed manufacturer assets.
- Layered animated exhaust plumes with throttle-dependent length and glow, blue-to-orange afterburner gradients, and shock-diamond modulation. The Hawk retains its non-afterburning engine.
- Every procedural island cell includes an operational 2,600 m runway (Falcon retains its 3,400 m runway), airport lights, taxiway, apron, hangars, terminal and tower. Airport scenery streams as you travel.
- Six named moving carriers (Resolute, Horizon, Vanguard, Sentinel, Pacific, Atlas), with tapered hulls, expanded deck markings, elevators, superstructures, radar masts and deck lights. Landing checks distinguish ships and destination airbases; ground aircraft follow the carrier motion.
- 14 new missions: five easy and nine hard. New altitude holds, checkpoint patrol/survey/slalom, island approaches, storm and night deck recoveries, inverted flight and archipelago expedition. Existing seven paid missions and Free Flight retained. Mission cards show difficulty; navigation displays heading and distance.
- v1.2 manual zoom, unrestricted Z trick mode, G-force HUD without blackout, filtered terrain/water rendering and the save key are preserved. The PWA cache changes to v4; deploy the entire folder, then reload after the new worker activates.
- The Three.js CDN remains unreachable in the authoring environment, so full WebGL visual rendering and frame rate are not verified. First run needs network access or local vendor setup.


## v1.3.1 — Wing geometry repair

All seven aircraft have original, reference-informed tapered airfoil meshes. Each type has its own spanwise leading and trailing edge profile, rounded leading edge, thinner trailing edge, clipped or rounded tips where appropriate, and inset animated control surfaces. The Gripen no longer has incorrect rear horizontal stabilizers. The F-14 has a fixed wing glove and a variable-sweep wing, with the control surfaces attached to the moving wing. The wing surface material matches the aircraft livery. Existing flight controls, save keys, missions, scenery and engine effects are unchanged. The service worker cache has been bumped so the updated GLB files replace old models after deployment.

Visual references: RAF Hawk T1 (https://www.raf.mod.uk/aircraft/hawk-t1/); Su-27 three-view (https://commons.wikimedia.org/wiki/File:Sukhoi_Su-27_3-view_line_drawing.svg); F-22 US Air Force top view (https://www.af.mil/News/Art/igphoto/2000790798/); Gripen overhead photo (https://www.aereo.jor.br/2023/10/21/caca-saab-gripen-e-recebe-elevons-com-maior-area/). These are stylized game models, not exact CAD replicas.


## v1.3.2 — Rounded airframe geometry

- All seven GLBs are regenerated with continuously interpolated wing roots and edges, elliptical wingtip caps, revised taper, and thinner airfoil edges.
- Tailplanes, canards and vertical fins use the same smooth geometry; overlapping vertical rudder slabs are gone.
- Flaps still animate along their swept hinge axes and the Tomcat retains variable sweep. Aircraft still cast shadows, but no longer receive low-resolution self-shadows that can cause striping.
- Versioned model and module requests, a new service-worker cache, and a visible v1.3.2 build label help avoid stale assets. Existing save key and gameplay remain unchanged.
- Aircraft planforms are original game-art approximations, not exact manufacturer drawings; the rounded tips are deliberately softened in response to player feedback.
- Validation: every new airfoil has closed two-manifold edge topology and matching mirrored geometry where applicable; all indices and vertex coordinates validated. Top and oblique software renders were inspected. Full browser gameplay could not be tested because the Three.js CDN is unreachable in the build environment.

## v1.4.0 — Supplied aircraft assets

All previous procedural airframes have been replaced with converted copies of the supplied source files. Geometry, authored UVs, source livery textures, and normals (where provided) are retained. Meshes have been converted to indexed GLB with embedded textures, normalized to the game's aircraft dimensions and -Z forward axis. Texture resolution is capped at 2048 pixels per side for browser memory use. PBR normal/roughness/metallic maps are included where available and identified. The game uses a texture-aware loader without requiring an additional runtime loader dependency.

| Game asset | Supplied archive / source |
| --- | --- |
| hawk.glb | hawkt1.zip / Hawk_T1.obj |
| su27.glb | vietnam-people-air-forces-su-27sk (1).zip / su-27sk.fbx |
| gripen.glb | saab-jas-39-gripen-fighter-jet-free.zip / GripenE.blend |
| f14.glb | f14-tomcat.zip / f14 .fbx |
| su37.glb | sukhoi-su-37-terminator.zip / Su-37 Terminator.fbx |
| f22.glb | f22-raptor.zip / F152.glb |
| su57.glb | sukhoi-su-57-felon-fighter-jet-free.zip / su57.blend |

- Source models differ in available independent parts. F-14 wing sweep and separate flaps on Hawk, Su-27 and F-22 are connected to the game's existing controls. Flaps on the other imported meshes remain visually static; the flight-physics flap function still works. Landing gear uses visibility switching rather than fully rigged retraction animations. The Su-27 archive lacks a dedicated gear mesh; the gear was adapted from the supplied Su-37. Exhaust effects use new model-specific anchors. No old procedural airframe geometry is used.
- Original source liveries are the factory finishes; alternate game liveries tint eligible textured materials rather than replace them with a flat color. Some source materials and cockpit glass are approximated; no original Blender/FBX animation rig is imported. The imported models may be more GPU-intensive than the old meshes.
- No changes to flight physics, missions, scenery, controls, or the save key. The browser cache and asset URLs are versioned for v1.4.0.
- Validation: seven imported models were rendered using an independent software renderer; index ranges, finite vertex data, texture decoding and JavaScript syntax checked. Actual Three.js gameplay was not tested because the CDN and browser navigation are blocked in this environment. No claim is made that every source control surface has a working rig.

To upgrade an existing deployment, replace all game files including `assets/*.glb` and `sw.js`. Reload after the new service worker activates. Existing saved progress on the same origin is preserved. Check that the main menu says V1.4.0.


## v1.4.1 — Su-27 control surface repair
- Neutralized the imported Su-27 flaperon deflections (approximately 40 degrees relative between the two mirrored sides) and aligned the horizontal stabilizers. Original geometry, UVs and materials retained.
- Both material pieces of each control surface share one pivot. Flaperons rotate about the measured swept hinge axes and deploy downward with F.
- Updated browser cache and versioned URLs. All other aircraft, controls and saved progress remain unchanged.


## v1.4.2 — Input and cursor polish
- In-game text is no longer selectable by dragging or Ctrl+A; normal copy/cut and text dragging are blocked within the game UI. This does not prevent reading the public website source.
- The native mouse pointer is hidden only during active flight; the custom aiming reticle remains visible and follows mouse movement immediately. The normal pointer returns when paused, in the hangar, or at debrief. No pointer lock is used.
- All models, flight controls and save data are unchanged. Cache version updated; menu displays V1.4.2.

## v1.4.3 — Thrust vector control
- Su-37, Su-57 and F-22: automatic nozzle actuation from mouse steering, higher authority in Z trick mode. No new maneuver keybinds.
- Su-37 uses differential vertical nozzles; Su-57 uses canted differential nozzles; F-22 uses synchronized vertical rectangular nozzle panels. Angle limits and response rates are game approximations.
- Imported textured nozzle geometry bends at its hinge, and exhaust plumes follow the same angles. Thrust-dependent moments affect pitch/roll/yaw rates and the flight path; no powered TVC force with empty fuel. Normal flight retains assistance.
- HUD reports left/right deflection and power. Use Shift to increase throttle and Space for afterburner; in Z mode move the mouse up/down or left/right to combine maneuvers.
- This is an arcade simulation, not validated real-world aircraft dynamics.

## v1.4.3.1 — Startup hotfix

Fixed the undefined Three.js namespace in `animateAircraft`: nozzle axes are initialized in `prepareAircraft` and reused by the animation. All TVC functionality and assets remain intact. Added a Node regression test exercising aircraft loading, preparation, hangar preview and flight animation for all seven supplied models using a lightweight Three.js test double. This is not a WebGL rendering test. Updated the service-worker cache and module URLs. If an installed PWA still shows the previous build, close its windows, reopen online and refresh after the update. Do not clear site data if you want to keep your save.


## v1.4.3.2 — Visible nozzle articulation
- Mouse steering now drives up to 85% of nozzle travel in normal flight and 100% in Z mode, without speed-based suppression of the visible angles. Thrust and rotation moments still depend on engine power.
- A short flexible hinge transition joins the rigid moving rear nozzle to the imported airframe. Both nozzle lips and F-22 upper/lower panels rotate with the exhaust direction.
- TEST TVC NOZZLES in the hangar gives a close rear-quarter view of the same animated meshes with the engines off; click again to return to the normal view. F-22 is pitch-only, so lateral input alone does not move its nozzles.
- Same save key, controls and aircraft assets. Build 12.


## v1.4.3.3 — Increased TVC travel
- Added 10 degrees to each previous maximum nozzle deflection: Su-37 ±25°, Su-57 and F-22 ±30°. Arcade tuning, not real aircraft limits. Normal mode retains 85% travel; Z mode allows full travel.
- Updated module URLs and service-worker cache; saved progress unchanged. Build 13.

## v1.5.0 — Rafale M

- Added Dassault Rafale M as the eighth aircraft, available for 28,000 CR. Existing progression remains in the same localStorage key.
- Converted the user-provided `dassault-rafale-m-fighter-jet-free.zip` / `source/Dassault-Rafale.blend` directly from its saved mesh blocks, preserving the original airframe, cockpit, canopy, extended/retracted gear, UVs and embedded 4K base-color, normal and metallic/roughness maps. Clean airframe (optional external pods and rails omitted). Glass materials and normals adapted to the game's GLB loader. No procedural substitute.
- Added independently pivoted original canards, dual afterburner plumes, and game-tuned flight parameters. The main wing elevons are baked into the source mesh, so flap input affects flight physics without independent main-wing flap animation. No thrust vectoring for the Rafale. All existing runway and carrier modes can be flown with it.
- Updated catalog and collector goal to use the current aircraft count, startup progress, version and service-worker asset list. The seven existing GLBs and TVC code remain unchanged.
- Validation: source-mesh conversion and GLB structure, embedded image decoding, animation regression with a Three.js API double, JS syntax and ZIP integrity. Full WebGL gameplay not tested in this environment. Verify the source model license before public redistribution.


## v1.6.0 — British Airways Concorde
Added the ninth aircraft using the supplied Concorde Blender mesh, original British Airways 4K base-color texture and optimized embedded GLB. Price 100,000 CR; four engines, afterburner, switchable landing gear, heavy handling, Mach 2 cruise, two Concorde-only missions, extended preview hangar. F selects simulated approach trim (not conventional flaps). Nose/visor remains fixed; carrier landings and carrier missions are unavailable for Concorde. Existing saves and fighter jets retained. Upload the assets into the same assets folder in separate commits if needed. Verify original asset redistribution license before publishing.

## v1.7.0 — Heavy airframes and mission visibility
- Added B-2 Spirit using the supplied Blender airframe and original 4K PBR textures. 52.43 m wingspan, approximately 21.51 m length, 125,000 CR; four non-afterburning engines, heavy subsonic flight and retractable gear. Closed doors are adapted from the supplied open-door geometry. Control surfaces remain baked into the model.
- Concorde and B-2 stay at their real physical dimensions. Reduced oversized hangar scale and moved external cameras closer. Manual zoom remains independent of speed. Concorde geometry and textures are unchanged.
- Exclusive missions are always visible in the Operations menu. If Concorde is owned, launch selects it automatically; otherwise the card links to its shop entry. Cruise mission begins just below Mach 2 at 17,100 m. Rewards and eastern island landing target are unchanged.
- B-2 GLB is below 25 MB. Verify redistribution rights for imported assets before public hosting.
