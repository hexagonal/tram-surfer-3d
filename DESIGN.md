# Tram Surfer 3D

The third Tram Surfer is an independent, browser-only endless runner through Melbourne. Pick Bobby in the red hoodie or Billie in the yellow windbreaker and run for your life. A wild dingo thinks this is the best day ever.

The [play guide](README.md) covers the current build. The [gameplay reference](docs/gameplay.md) carries forward the full Tram Surfer 2 brief and its tuning for playtesting.

## User decisions

| Area | Direction |
| --- | --- |
| Graphics | Fresh Three.js renderer |
| Art direction | Low-detail, cel-shaded 3D influenced by Jet Set Radio (Dreamcast, 2000) |
| Game mechanics | Adapt existing simulation |
| Procedural music | Reuse and enhance |
| Melbourne environments | Rebuild in 3D |
| Testing | Adapt existing tests |
| Deployment | Reuse GitHub Pages workflow |

Melbourne comes first. Japanese pop culture informs the characters, typography, animation, music and occasional decorative details. Support desktop and mobile browsers. Publish the self-contained static game under the MIT licence via GitHub Actions and Pages at [hexagonal.zone/tram-surfer-3d](https://hexagonal.zone/tram-surfer-3d/). A downloadable offline browser edition is also desirable.

## Art direction

### Image 1 · Z1 chase

![The kid looks back in terror as the dingo snaps at his teal bag beside an orange Z1 and Flinders Street Station.](docs/concepts/cel-z1-chase.png)

**Primary style reference.** Carry the bold outlines, broad blocks of saturated colour and hard violet shadows into the 3D models. The kid’s windblown hoodie, outstretched hand and flying satchel sell his panic. The dingo looks thrilled. Keep that contrast in the animation. Use the low, tilted camera for dramatic cutaways such as the opening chase.

### Image 2 · Swanston Street

![A rear chase view shows the kid beside a green-and-cream tram, with the dingo low on the left and a trail of roof coins ahead.](docs/concepts/cel-swanston-graphic.png)

**Secondary reference for gameplay framing.** Follow the kid from behind. Keep the coin trail and landing visible, with the dingo low in frame only after a stumble. Hold the camera steady enough to judge a sidestep. In play, distinguish the raised walkway from the ivory W2 roof with contrasting colours and clear edges. The two surfaces should be visibly level. The simulation sets the spacing and count of the 10–16 roof coins.

**Review decision.** The third study (`cel-swanston-depth.png`) was rejected as too realistic. The Z1 chase supersedes the earlier faceted low-poly treatment. Keep the graphic simplicity of the first two studies as the camera moves through the 3D world.

## Melbourne’s tram fleet

The setting is present-day Melbourne. The fleet is a deliberate historical pastiche, so a 1930s W2 can pass a 2020s E2 on the same street. The eras, classes and liveries below are user decisions. The final column proposes how to make each tram recognisable at speed.

| Era | Tram | Livery | Proposed visual cues |
| --- | --- | --- | --- |
| 1930s | W2 | Traditional green and cream | Rounded three-window cab, arched roof and open entrances in the lowered centre section. |
| 1980s | W Class | Artist-painted | Keep the familiar W cab. Carry an original mural around the nose and across the centre doors so the colours appear head-on. |
| 1970s | Z1 | Original orange | One angular body, sloping windscreen and cutaway corners at the front doors. |
| 1990s | B2 | Met green and yellow | Broad, boxy cab and two long sections linked by one concertina joint. Wrap the yellow band around the front. |
| 2000s | City Circle W | Burgundy and gold | Rounded W cab with a prominent City Circle destination board and gold lining around the burgundy nose. |
| 2020s | E2 | Geometric green and white | Curved dark windscreen and sculpted nose. Two joints divide three low-floor sections. |

![Exploratory study of all six Melbourne trams with clear, runnable roofs.](docs/concepts/tram-fleet-clear-roofs.png)

*Fleet reference for silhouettes and liveries. Apply the Z1 chase style to all six trams. Check noses, windows, doors, lights, destination displays and articulation against Melbourne reference photos before modelling.*

**Every roof is a running surface.** Omit pantographs, poles and raised equipment on all six trams. Preserve distinct roof profiles at the edges and keep the way across each joint clear.

**Proposed camera check.** At street level, show enough of the approaching cab to distinguish the W, Z1, B2 and E2 by shape. The three W variants share a family resemblance, so carry their colours up to the roof edge. From the raised walkway, show the articulated roof seams while keeping the running surface clear and continuous. Check both views at 48 km/h on a phone. Players should be able to tell the trams apart and spot the landing without reading small lettering.

<a id="proposed-first-playable-ride"></a>

## Approved first playable ride

The first milestone focused on one repeatable stretch of Swanston Street, two tram classes and the dingo. It established the three-lane controls, scoring, speed changes, pause, sound and instant retry from the [gameplay reference](docs/gameplay.md). The examples below show the opening with the W2 on the right. Since 4B.1 the entire sequence can also run the other way around.

**Swanston Street.** Start at 16 km/h behind the kid in the red hoodie and teal satchel. Six gold coins lead up the centre lane towards a ramp. Through the trees, the clocks and green dome of Flinders Street Station come into view.

**The first transfer.** A bell rings on the right. As the kid climbs, the camera lifts just enough to reveal a single line of coins on a green-and-cream W2. When the cab draws level, press right or swipe right to step onto its roof without jumping. The coins travel with the tram. A bold roof outline and the shadows beneath the coins should make the landing obvious even with sound off.

**The second roof.** Cross to the left lane and jump onto a blue trampoline to clear the nose of an orange Z1. Running across the pad misses the bounce. A stumble brings the scruffy, wide-eyed dingo snapping at the kid’s heels. Stay clear for 20 seconds to lose it. Stumble again before then and the dingo catches up.

**The soundtrack.** Let each coin nudge the tempo up. Keep the synthesised boom-bap and Japanese city pop arrangements. Try a short musical answer to the tram bell on a successful boarding, changing its notes to fit the current chord.

**The chase.** Follow the two boardings with a pair of approaching trams. Both roofs are bare. A sign hangs over the remaining lane. Roll underneath, or stumble and hear the dingo panting just behind you. Keep his silhouette low in frame so his antics never hide the next move.

**How to judge the first ride.** Play with keys and swipes, then mute the audio. Can players see when to step across, learn why the trampoline worked and recognise when the dingo is close? Check that a clean launch clears the cab at both 16 and 48 km/h. A single stumble should allow recovery. A second within 20 seconds should lead to one comic chomp and an immediate retry option.

## Approved Milestone 2A

Milestone 2A kept the chase on Swanston Street, expanded the fleet to all six designs, curved the tracks and added direct ramp boarding. The opening teaches the difference between a bare roof and a roof worth boarding.

| After the W2 transfer and Z1 bounce | What the player reads | Move |
| --- | --- | --- |
| First pair | Met B2 on the left, City Circle W on the right. Both roofs are bare. | Move to the centre and roll under the sign. |
| Artist-painted W | A ramp approaches on the right with the tram. Coins continue along the roof. | Line up early and run straight up the moving ramp. |
| Second pair | An E2 on the left and a Z1 on the right frame a low barrier. | Return to the centre and jump. |

The direct ramp gives the kid a third way onto a roof. Keep its top flush with the cab and carry the coins along with the vehicle. The player should see the whole approach from the street. The painted W is part of the regular fleet. The optional mural challenge remains a separate proposal.

**Curved tracks.** Swanston Street sweeps left and right. The camera automatically faces along the street at the kid’s position. The three lane centres stay 3.4 m apart, so a swipe or key press still moves the kid one lane. Check that the tram, ramp, coins and landing line up through both bends and that the horizon stays steady during jumps.

## Approved Milestone 2B

**Skate Mode.** Bobby starts each run in white sneakers with retractable wheels. This permanent ability changes his stride and sound. At 24 km/h the wheels deploy automatically. They stay out until speed drops below 22 km/h or he takes a hit. After a hit, wait at least two seconds and require 24 km/h or more before redeploying. The gap between thresholds keeps the wheels steady as speed fluctuates. Lane changes, jumps, rolls and boarding still use the same timing and controls.

**Skate sounds.** A quick click and a rising phrase mark deployment. The wheels stay silent while cruising. Let a soft scuff through on landing only if at least four seconds have passed since deployment or the last scuff. That leaves room for the music and approaching tram bells.

**Four Melbourne streets.** Start with 25 seconds of Swanston Street, then visit Bourke Street, St Kilda Road and Collins Street in shuffled order. Gold paving marks Bourke Street Mall. Long avenues of trees line St Kilda Road. Collins Street brings the chase into the night. Each subsequent stretch lasts 36–48 seconds, including later visits to Swanston Street. Shuffle all four streets again and keep at least two other streets between visits.

**A glimpse of Japan.** A single cherry tree blooms among the green canopies on Swanston Street. On the footpath, someone in a patterned yukata waits for a tram. Let players spot these details on their own. Keep them away from the running lanes and leave the soundtrack, score and HUD alone.

**Transitions.** Over the last three seconds of each stretch, show the next street’s name and blend the lighting and music while the beat continues. Carry the player’s movement, Skate Mode, score, coins and dingo countdown through the change. A jump started in daylight should land just as predictably under streetlights.

## Milestone 2C · Special encounters

Keep the five opening lessons. Once the streets start changing, use each setting to teach a short sequence of familiar moves. The [encounter storyboards](docs/encounters.md) show how to stage the choice, the action and the payoff.

- **Art Tram Relay.** Let the 11 gold coins on the shop awning draw the eye. Keep the painted W roof clear. A step from the roof onto the awning completes the dingo mural for another 250 points.
- **Hook Turn.** Use the first visit to Collins Street and later visits to Swanston Street for a two-stage diversion. Stay in the lane under the sign until both tram tails clear. Choose the worksite gap from all three lanes and independently choose a high sign or a low bar. The player reads the fences and obstacle height. A stumble at the first gate opens the second so a single mistake costs one hit.
- **Rail Slide.** On St Kilda Road, landing on a handrail sets up a second jump through a souvenir ticket. A clean catch adds 150 points and leaves a punched ticket on the results screen. Offer one extra slide per four-street rotation when another street has enough clear space.

When the kid leaves the opening stretch below 22 km/h, give the next street the full 48 seconds so the five lessons and first encounter have room to finish. The two optional bonuses leave speed alone.

In **Practice**, start four seconds from the chosen sequence at 24 km/h with the wheels already out. Rail Switch and Roadworks start at 32 km/h, Mega Jump at 48 km/h. Use the same controls and collision rules as the full run. Let the player retry or choose another encounter. Keep the high score for full runs.

## Playable architecture

- **Simulation.** The adapted `src/game.js` owns movement, contacts, score, speed, Skate Mode, the street sequence and the dingo timer. It also provides prompts for the opening moves. A small browser controller creates the run with `createGame`, maps keys and swipes to `input`, and advances `update` while playing.
- **Presentation.** Three.js reads the run state to position the camera, characters, six tram designs and street. The HUD reads the same state and sends pause, sound and retry commands to the controller. Keep collision decisions in the simulation.
- **Sound.** The first ride reuses Tram Surfer 2’s `audio.js`. The controller starts audio on Play, passes the run state to `tickAudio` and coordinates effects, pause and mute. The musical boarding reply is a possible refinement.

## Milestone 2D · Choose a surfer

Randomly show either surfer when the Play screen first opens. Tap the name or press a horizontal arrow key to swap before Play or Practice. Retain the selection on Retry. Both models use the same movement, collisions, trick timing and scoring.

Billie wears a wattle-yellow windbreaker with a magpie across the back. A coral-tipped ponytail makes her easy to recognise from the chase camera. Each sneaker deploys four equal-size wheels in a single line, with a wider centre gap for the grind block.

[Character sheet](docs/concepts/billie.png) · [Play screen mock-up](docs/concepts/billie-play.png)

## Milestone 3 · Mega Jump

At 44 km/h or faster, look for a purple lightning coin in the centre lane. The coin gives the surfer three seconds at 80 km/h. Jump from the violet takeoff zone to clear a 13 m pothole and catch the mushroom for 1,000 points. The reward registers in mid-air. The player still has to land safely.

Both side lanes stay open. Let players decide whether to take the risk, even after collecting the bolt. Keep the boost clear of traffic and give the player time to read the next obstacle when normal speed returns.

## Milestone 4 · Yarra River

After each group of four streets, the chase moves onto timber pontoons for 25 seconds. The sun sets behind Princes Bridge and the Arts Centre spire. The music changes arrangement on the same beat.

Run up the moving gangway onto the ferry. Ten roof coins end early so the player can spot five more on one of the pontoons. Both sides offer a landing. Staying in the middle past the stern sends the surfer into the river. A full run adds crates to jump or dodge and another crossing when there’s room. Practice isolates the ferry transfer.

## Milestone 4A · Gameplay experiments

**Rail Switch.** The first experiment used a teal handrail and a pink handrail in neighbouring lanes. It established the move used throughout 4B. Jump at the yellow stripes, then steer sideways in the air. A burst of sparks and a short musical response mark the transfer.

**Roadworks.** Read three rows of worksite fences. Each row requires a lane change from the previous opening. A split offers a choice between a roll and a jump. The other two rows still require both skills. Clear all three for 200 points. One stumble folds away the remaining gates and the normal dingo rules apply.

**Ordinary traffic.** Keep the first five lessons familiar. After that, either a jump or a roll can be waiting between two trams. A single tram can leave two openings with a different move in each. A bar in one lane can be followed by a high sign in a neighbouring lane, or vice versa.

## Milestone 4B · Gameplay refinement

**[Rail Switch](docs/concepts/rail-switch.png).** Link four, five or six rails. Choose a neighbouring lane at each transfer so the route can double back or continue across the street. Count each successful landing. The pink final rail reveals a 350-point ticket only when the player has landed every grind in order. Jump through the ticket to collect it. A miss leaves a safe route on the ground. Keep the short Rail Slide as a way to learn the move.

**[Twin ramps](docs/concepts/twin-ramps.png).** Two metal tracks frame the cab or bow. Leave the middle open so players can recognise the vehicle while deciding whether to board. Both tracks share a lane and take one steering input to reach from the next lane.

**[Trampoline](docs/concepts/trampoline.png).** White footprints mark the place to jump. The star on the sprung pad marks the landing. Leave a strip of road between the two and adjust the blue takeoff patch to the approach speed.

**[Mega Jump](docs/concepts/mega-jump.png).** Repeat the footprints on purple paint. At 80 km/h the player crosses the six-metre patch in 270 milliseconds. A pulse and a short musical accent mark entry. Jumping from the footprints four metres before the lip puts the mushroom at the peak of the arc. Keep the side lanes clear.

The [playtest notes](docs/gameplay-enhancements.md) cover what to try with the sound on and off.

## Milestone 4B.1 · Riding the lift

**Bobby and Billie** are both tram surfers. Keep the name on the selector when the player swaps characters. Their controls and collision rules are identical.

**[The yellow step](docs/concepts/lift-step.png).** A short row of lights travels up each guide rail. When the surfer reaches the yellow step, the skates stop pushing, both feet settle on the platform and the arms spread for balance. The moving assembly carries the rider up until the roof or walkway meets the step. Save the painted jump markings for the trampoline and Mega Jump.

**Reading the route.** Choose one side for the opening W2 and mirror all five lessons together. Draw a fresh side for each shop awning, single rail, Hook Turn sign and ferry bonus trail. Keep the crate on the same side as the bonus trail. Both pontoons remain valid exits.

**Missing a transfer.** Show “Chain broken” near the rider once. Dim the remaining rails and leave them rideable. A broken chain costs the ticket, while hitting a tram or ferry costs speed. A hit on the side pushes the surfer back into a clear lane. The hull or tram body stays solid until it passes.

## Milestone 4C · Wall Bounce

**[Dingo Smash](docs/concepts/wall-bounce.png)** takes the mural off the end of the awning and puts it along the shop wall. The painted W still brings the surfer up to roof height. Stepping across earns the mural. The grin invites a second move. Let the wheels tear the paper, leave marks on the face and send the surfer back over the awning.

**Three lanes and two walls.** Stay in the outside lane, jump, then steer out towards the wall. A single wheel plant sends the rider back towards the same lane. Steering inwards adds enough reach to land in the middle. Keep the camera looking down the street through contact so the player can judge the landing. Only the painted sections accept a kick. The sides of trams and ferries remain solid.

**Practice first.** The [six drills](README.md#wall-bounce-practice) separate the reward for hitting the wall from the skill of choosing a landing. In Wall Escape, the player wants to stay on the same side. Wall to Rail and Tram Transfer reward steering inwards. Double Trouble puts the second takeoff above the street. Laneway tests how quickly the player can read the opposite wall and set up again. Mirror the layouts on replay and let both surfers try the same sequence.

Keep the regular chase and its high score separate while testing these moves. Use [the playtest notes](docs/gameplay-enhancements.md) to decide which encounters to bring into the chase.

### 4C.1 · Dingo Smash steering

Landing on the shop awning completes the mural whether the surfer steps or jumps across. A jump from the bootprints can use a held direction, a mid-air turn towards the wall or one continuous swipe up and out. Keep the steering cue visible through the descent while the mural is still within reach. Jumping straight up leaves the mural intact.

Tram Transfer felt good in the first playtest. Keep its timing and landing as the reference for a kick onto a moving roof.

## Milestone 5 · Opening and polish

**The title.** The [graffiti logo](docs/concepts/logo.png) takes its orange from the Z1. A cream outline separates the lettering from the tram windows in the landscape layout. On a phone, the title sits above the chase art so the character's face stays clear.

**The cartoon.** Use one camera sequence for both surfers. The name, the character model and the escape stride follow the title-screen selection. Show the retractable skates in close-up before Billie pushes off. Give Bobby the same beat to launch into a sprint.

| Time | Shot |
| --- | --- |
| 0–2.2 s | Establish the Swanston Street stop. Move in for the name freeze, then catch the surfer's reaction. |
| 2.2–4.7 s | Meet the dingo. His two bites land at 3.35 and 4.15 seconds. |
| 4.7–5.5 s | Cut down to the shoes for the getaway. |
| 5.5–7.8 s | Track the chase past the tram with Flinders Street Station behind it. |
| 7.8–9 s | Freeze the action under the title. Cut to the first six coins. |

Score, traffic, music for the run and the dingo countdown start with gameplay. Skipping the film leaves the player at the same starting line. Practice and Retry go straight to the chase.

**Routes.** Dingo Smash extends the reward on the Bourke Street awning. Tram Transfer offers a second way up onto a moving tram. Keep the other four wall challenges in Practice. On the river, stagger two ferries so players can choose between a direct boarding, a roof transfer and a clear pontoon.

## Milestone 6 · Local release

Build a single HTML file with all runtime assets included. Verify the opening with both surfers, the handover to play, keyboard and touch controls, Practice, retry and offline operation. Keep the build local for the final playtest. Publishing to GitHub Pages is a separate step.

## Proposed reuse and checks

- Adapt the [Tram Surfer 2](https://github.com/hexagonal/tram-surfer-2/tree/cb5f94b15181296bf7b71ea38a48420ec571f0fe) simulation and music in this repository. Keep the simulation independent of rendering. Build the characters, vehicles, streets and camera in Three.js. Match visible surfaces to collision boundaries, including gaps in the pontoons.
- Adapt the 82 simulation and six audio cases identified in the source. Check transfers at 16 and 48 km/h against the existing 3 m roof height and 1.55× closing speed. Update the tests alongside any agreed rule changes.
- Add desktop and touch browser checks for landing visibility, collision alignment, frame pacing and controls. The existing tests simulate Web Audio. Verify by ear that sound starts on Play and the beat continues through a scenery change.
- Keep the Pages workflow’s Node 24 install, test and deploy steps. Publish only `dist/`. Verify HTTPS and asset loading under the project subdirectory. The build bundles the game into one HTML file. Check it with networking off as well.
- Retain the MIT copyright and permission notices for reused code and the SIL Open Font License notice for Barlow.
