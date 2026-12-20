# Gameplay reference

This reference draws on the supplied Tram Surfer 2 brief and [its source](https://github.com/hexagonal/tram-surfer-2/tree/cb5f94b15181296bf7b71ea38a48420ec571f0fe). The [milestones](../DESIGN.md) take precedence. The play guide covers the [six wall drills](../README.md#wall-bounce-practice) and [seven classic encounters](../README.md#special-encounters).

## Meet the cast

Bobby has messy black hair, a red hoodie, navy shorts, white sneakers and a small teal shoulder bag. Show his effort as he accelerates, his balance on a roof and his relief when he finally loses the dingo.

Billie wears a magpie on the back of her wattle-yellow jacket. Her ponytail has a coral tip. Both surfers play identically. Open the title screen with a random pick and let the player swap. Keep the chosen surfer on Retry.

The wild dingo has scruffy golden-orange fur, a cream muzzle and belly, pointed ears, a bushy tail and no collar. He is wide-eyed, hungry and delighted by every stumble. Give him an absurdly large, expressive chomp.

Open on anime artwork of the pair, a Melbourne tram and a local landmark.

> A wild dingo is chasing you.<br>
> Run for your life!

**Opening chase.** Play starts a skippable, nine-second cartoon at a tram stop. Freeze on the chosen surfer’s name. The surfer spots something terrible. Cut to **DINGO / ディンゴ**. The dingo gets two big chomps before the camera cuts to the shoes. Bobby pushes off on foot. Billie deploys her rollerblades. Both take the same escape route. The title lands on the chase and the controls pass to the player. The simulation starts at zero metres whether the player watches or skips. Retry goes straight into play.

## Run and recover

The chase camera follows the kid from behind. He runs automatically along three paths. Lean smoothly into each lane change and allow steering in mid-air.

**Skate Mode** is a permanent ability. Wheels deploy at 24 km/h and retract below 22 km/h or on a hit. After a hit, they redeploy once two seconds have passed and the kid is moving at 24 km/h or faster. The same controls and timing apply on foot and on wheels.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move left or right | A / D or ← / → | Swipe left or right |
| Jump | W, ↑ or Space | Swipe up |
| Roll | S or ↓ | Swipe down |
| Pause | Escape or P | Pause button |

The dingo usually stays out of view. One mistake causes a stumble, cuts speed by 30% and brings him close for 20 seconds. Count a collision and any knockback as one mistake. A second mistake within that window ends the run with a comic, non-graphic chomp. Stay clear and he falls back out of sight. A pothole or open water ends the run immediately, even when the dingo is far behind.

Hitting the side of a tram or ferry below roof height carries the same penalty as hitting the front. Deflect the surfer back onto the side they came from. Keep the vehicle solid until its tail passes, even after the encounter has already cost the player a stumble. A transfer at roof height stays open.

The brief calls for a gradual retreat. The earlier game shows most of that retreat in the final four seconds. In 3D, try using the full countdown to show the growing distance.

## Pace and rewards

Start at **16 km/h** and cap normal speed at **48 km/h**. Aim for a competent player to reach the cap in roughly three to five minutes. Measure this in play. Sparse routes and coin-free stretches matter as much as acceleration.

| Reward | Points | Speed change | Typical trail |
| --- | --- | --- | --- |
| Distance | 1 per metre | None | — |
| Yellow coin | 10 | +0.25 km/h | 4–7 on the street every 5–9 seconds, 10–16 on a marked roof |
| Blue coin | 20 | +0.50 km/h | 3–5 every 45–75 seconds |
| Dingo mural | 250 | None | Once for stepping from the painted W roof to the awning |
| Souvenir ticket | 150 | None | Once for jumping through the ticket from the rail |
| Rail Switch ticket | 350 | None | Once for linking all four to six grinds and jumping through the ticket |
| Roadworks | 200 | None | Clear all three rows without a stumble |
| Airborne mushroom | 1,000 | None | Once on contact during a boosted jump |

After eight seconds without a coin, lose 0.20 km/h each second down to 16 km/h. A stumble can take the kid below 16. The existing simulation restores 1.6 km/h each second until he reaches 16 again.

Use single-file trails with open space between them. Allow a trail to arrive late if its path would lead into a collision. Attach roof coins to their moving vehicle. The original simulation uses straight lines. The brief also suggests arcs to teach jumps and sideways trails for transfers. Try these only where the full path is safe.

## Read the next tram

Favour trams over generic obstacles. Most approach head-on at about 1.55 times the closing speed of stationary scenery. Ring the bell as the cab approaches. Leave some roofs bare and some trams to dodge.

| Boarding method | Player decision |
| --- | --- |
| Direct ramp | Line up with the yellow step between the two metal tracks. Stand on it until it delivers you to the roof. |
| Raised walkway | Ride the yellow step onto the walkway beside the track. Step across when the roof draws level. Too early or too late misses the transfer. |
| Trampoline | Jump from the blue footprints to land on the star. The footprints move farther ahead of the pad as speed rises. Running over it leaves the kid at ground level with a chance to dodge. |

On a roof, collect coins, jump, move sideways, transfer to another surface or jump off. Keep the approach, roof and exit reachable across the speed range.

With two oncoming trams, a single coin trail marks the valuable roof. If both are bare, the remaining path can demand a roll under a sign, a jump over a low barrier or a trampoline launch over a tall stack. Vary these with single trams, construction ramps and walkways. Every encounter needs a visible, achievable route.

## Wall kicks in the chase

On Bourke Street, step from the painted tram onto the awning to complete the mural for 250 points. On longer awnings the coin trail leads to white footprints. Jump towards the wall on skates to tear the dingo poster for another 150 points. In the Dingo Smash drill, a jump from the tram also unlocks the mural.

On Bourke or Collins, Tram Transfer gives the player a chance to board a moving B2 from the wall. Start in the outside lane, jump towards the paint and steer towards the centre on contact. Only a landing from the kick earns the 250 points. Keep the outside lanes clear so the player can pass up the trick.

## Mega jumps and gaps

At **44 km/h or faster**, a rare purple lightning coin can appear. Aim for 45–75 seconds between opportunities. A busy street or a river crossing can delay the next one. The simulation checks speed when placing it and cancels the opportunity if speed drops below the threshold. It leaves 24 m between the coin and the gap.

Collect the coin for **three seconds at 80 km/h**. Show purple trails and a countdown. The violet takeoff zone begins 7 m before the pothole and ends 1 m before it. Put the footprints halfway along the zone, 4 m from the edge. Jumping there puts the top of the arc over the middle of the 13 m gap, where the purple-and-gold mushroom floats. The mushroom awards points only. Restore ordinary speed when the burst expires.

An ordinary jump at 48 km/h falls short. Leave both sides clear for anyone who misses the coin. A boosted jump gets extra lift to make the takeoff forgiving. The mushroom scores on contact. A fall still ends the run.

## Around Melbourne

Begin on Swanston Street for 25 seconds. Shuffle the three other streets. After each group of four streets, spend 25 seconds on the Yarra, then shuffle all four again. Keep at least two intervening streets between visits. Later street sections last 36–48 seconds. During each three-second transition, announce the next location and blend the lighting and music.

| Location | Details to recognise on the move |
| --- | --- |
| Swanston Street | Sunny heritage façades, Flinders Street Station, tram stops, pedestrians and shopfronts. |
| Bourke Street | Gold paving across the mall, arcades, department stores and decorative street furniture. |
| St Kilda Road | Long open views between mature trees, gardens, benches and green parkland. |
| Collins Street | Night towers and warm shop lights reflected in wet blue and purple pavement. |
| Yarra River | Sunset on blue-green water, Princes Bridge, the Arts Centre spire, skyline, reflections, ripples and wakes. |

Allow Melbourne’s geography to bend around a good route. Aim for a flowering cherry among every 30 kerbside trees and a pedestrian in a yukata among every 20 people. Space them unevenly on both sides of the street. A wide sleeve and contrasting obi should make the outfit easy to spot from a moving tram.

Preload the next area where practical. The earlier game announces the location and blends scenery for about three seconds. Preserve speed, momentum, jumps, score, coins, danger time and the uninterrupted beat through every change.

**On the river**, ten gold coins lead along the centre ferry. A second gangway arrives on one side with six blue coins on the roof. Take the later boat directly or step across from the first roof. The opposite pontoon offers five gold coins. The side ferry drops the surfer back onto timber, while staying on the centre ferry past its stern ends the run. Jump or sidestep the wooden crates beyond the crossing. Practice isolates the first ferry with two clear exits.

## Music and sound

Synthesise the instrumental soundtrack entirely in the browser, including drums and vinyl crackle. Use original melodies without samples or vocals. Give each run, retry and browser session fresh choices of motifs, voicings, bass, rhythm and instrumentation.

| Style | Tempo | Character |
| --- | --- | --- |
| Dusty boom-bap | 72–88 BPM | Warm Rhodes-style minor ninths, soft pads, minor pentatonic phrases, round bass, swung kick, backbeat, lazy hats, vinyl crackle and light reverb. |
| 1980s Japanese city pop | 90–104 BPM | Bright major sevenths, IV–V–iii–vi and the Just the Two of Us progression. Glassy FM keys, bells, syncopated bass, steady kick, claps and shakers. |

Three changes run independently. Tempo follows speed smoothly, including the slowdown after a hit. Each visit to a location brings a new arrangement that blends in on the same beat. The style alternates about every 90 seconds, on a bar boundary, even across location changes.

Keep Melbourne tram bells distinct from music. Differentiate yellow, blue and purple pickups and the mushroom reward. Give the jump, trampoline, collision, panting, chomps, fall, splash and game over their own sounds. The brief also calls for a landing cue, which the earlier game lacks. Pause and mute apply to music and effects.

## What stays on screen

Keep score, coins, metres and km/h readable without covering the route. Show the current or incoming location around transitions, display danger and boost countdowns only while active, and keep pause and sound within reach. Store the personal best locally. Distinguish a dingo catch, pothole fall and river splash on the results screen. Offer a quick retry.
