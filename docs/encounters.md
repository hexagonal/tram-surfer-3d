# When the street asks for your attention

**Milestone 2C storyboards and playtest notes.** The three encounters below are playable from **Practice** and in the full run. See the [play guide](../README.md#special-encounters) for the current controls, locations and rewards. The original concepts below include staging ideas and alternative timings to try during playtesting.

**Changes after playtesting.** The updated game puts the full coin trail on the awning. The relay and Hook Turn have no route arrows or directional prompts. The second Hook Turn gate can ask for a roll or jump in any lane. Extra rails can appear outside St Kilda Road. All three encounters can start on either side. These changes supersede the original storyboards below.

## What the three games teach us

| Reference | What makes the player pay attention | What to try in Melbourne |
| --- | --- | --- |
| Jet Set Radio (Dreamcast, 2000) | Linking grinds and jumps makes ordinary street furniture look like a route. Leaving artwork behind gives a run a visible consequence. | Let the player trace a line through the city and see what they made. Keep three lanes and the existing controls. |
| Subway Surfers | An approaching train, a ramp and a string of coins let the player read a route at speed. A tempting pickup can pull them away from an easy path. | Show the prize and the safe path together. Let players decide early, then reward good timing. |
| Tram Surfer 2 | Two bare trams can force a roll, jump or bounce. One marked roof invites boarding. A purple coin sets up a huge leap. A ferry can demand a sideways exit. | Link two familiar moves into a short scene. Give the second move a consequence the player can predict from the first. |

The [existing simulation](https://github.com/hexagonal/tram-surfer-2/blob/cb5f94b15181296bf7b71ea38a48420ec571f0fe/game.js#L42-L132) already has the ingredients for a tense moment. More obstacles alone would leave less time to enjoy a good landing.

## First choice · Art Tram Relay

![Bobby follows a painted stripe from a moving W tram towards a Bourke Street awning.](concepts/art-tram-relay.png)

**Optional reward on Bourke Street.** A painted W approaches beside the shopping arcades. A brushstroke curls up its cab and stops at the roof edge. On the awning ahead, a matching stroke ends in half a dingo.

1. **Choose.** The left lane stays clear at street level. The centre lane has a ramp onto the W. Show the broken mural and the exit arrow before the ramp. Players can take the street, board for coins, or attempt the full line.
2. **Ride.** A single trail leads along the centre roof. Mark the exit before the last few coins so players can see what they’ll give up. The stripe on the right edge lines up with the awning to form a continuous arrow. Step right while the arrow is whole. No jump required.
3. **Finish.** On the awning, the last stroke snaps into place. A giant painted dingo sticks out its tongue above the shopfronts. A two-note musical reply lands on the next beat. Try a one-off **250 points**, with no extra acceleration. Keep the mural beside and ahead of the kid so players see it without a camera cut.

**What’s at stake?** Staying on the tram earns the last few roof coins. Leaving early trades them for a chance at the mural. Missing the connection costs the finish bonus. Keep the run-out beneath both exits clear, with enough space to land and recover. Mark a reachable awning with a broad arrow and matching edges, never colour alone. Keep every roof free of obstructions.

Try the geometry first on Swanston Street with a W2 and a level station walkway. At 48 km/h a 22 m roof takes **1.06 seconds in total** to pass. Boarding, reaching the exit and completing a 0.2-second sidestep all eat into that time. Show the destination before boarding. Measure the actual window from the earliest to the latest successful input. If it feels tight, test carrying a valid step started on the roof through to the landing. Another option is a visibly longer playable roof with a matching receiving platform. Extending the awning alone cannot keep the tram alongside.

## Second choice · Hook Turn

![Bobby rolls beneath a sign in the left lane as two approaching trams fill the other lanes.](concepts/hook-turn.png)

**Mandatory danger near Flinders Street Station.** Borrow the shape of Melbourne’s hook turn. Get left, wait for the trams to pass, then swing back right. The camera keeps looking down the street.

Read this storyboard from top to bottom. Each row shows what reaches the kid next.

| Moment | Left | Centre | Right | Action |
| --- | --- | --- | --- | --- |
| Approach | Down arrow under a sign | Bare W2 approaching | Bare Z1 approaching | Move left while all three lanes are open. |
| First gate | **Roll under sign** | W2 alongside | Z1 alongside | Swipe down. |
| Both tails clear | Painted arrow points right | Open track | Open track | Shift one lane right. |
| Roadworks | Tall fence | **Jump low striped bar** | Tall fence | Swipe up. |
| Exit | Clear | Clear | Clear | Regain balance under the station clocks. |

**The new decision is when to leave the left lane.** Keep the right-pointing arrow covered until the centre tram has passed. Show the low bar in full before asking for a jump. Give the player at least 2.5 seconds from the first clear view of each gate to contact. Start the second interval after both tails clear and the roll finishes. Keep this stretch free of coin trails.

**A mistake changes the scene.** If the first gate causes a stumble, the road crew swings the folding fences aside and lowers the bar. Reveal clear road straight ahead of the recovering kid. Show the crew opening the way and remove the turn arrow. The ordinary 30% slowdown and 20-second pursuit still apply. No invincibility. A fresh mistake while the dingo is close still ends the run. If the dingo was already close on entry, the first stumble is enough.

## Experiment · Slide the tram-stop rail

![Bobby balances on a St Kilda Road tram-stop rail with a souvenir ticket just ahead.](concepts/rail-slide.png)

**Optional trick on St Kilda Road.** A low handrail beside a stop carries a pair of painted sneaker prints. Jump onto its broad, marked top to slide, arms windmilling. Jump again from the striped end through a floating paper tram ticket. On a clean exit, the kid kicks a heel up and the ticket gets a little dingo-shaped punch. Show that illustrated ticket on the results screen.

Allow a sideways escape during the slide. Running past the rail, missing it or riding down its tapered end leaves the ordinary route open. Use two up-swipes or two jumps. Keep the pose interruptible and the camera steady. Try this only if players can distinguish an inviting rail from a barrier without a tutorial. Test the slide on its own before linking it to a transfer.

## Rhythm, fairness and playtests

- **Give each scene space.** Teach a single move first. Try one special sequence per 36–48 second street section, with five seconds of open running afterwards. Let the kid exhale or glance back. Keep the music and dingo clock running. Separate these scenes from mega jumps, river gaps and changes of location.
- **Measure from visibility.** For 2.5 seconds of warning at 16 km/h, allow at least 12 m of street or 18 m to an oncoming tram. At 48 km/h allow 34 m or 52 m. These minimums round up using the existing 1.55× approach rate. Allow extra distance for acceleration. If a cab hides the next action on a phone, move the action farther down the street.
- **Budget for fingers.** The [current movement rules](https://github.com/hexagonal/tram-surfer-2/blob/cb5f94b15181296bf7b71ea38a48420ec571f0fe/game.js#L188-L210) give a roll 0.8 seconds. A lane change takes 0.2 seconds once input arrives. Add time to recognise the cue and make separate swipes. Use silhouettes, arrows and shadows with sound off. Bells and music can celebrate timing without requiring players to keep the beat.

| Trial | What would change the design? |
| --- | --- |
| Show a first-time player the approach on a phone. Ask where they would go and why. | If the mural looks compulsory, widen the visible street route. If the landing is hidden, change the sightline before adjusting controls. |
| Try both sequences at 16, 32 and 48 km/h with keyboard and touch. Include muted runs, late inputs and a dingo already close. | Record the first readable cue, input and result. If players choose correctly but arrive late, extend the window. If one hit causes two penalties, fix the escape path. |
| Compare ordinary runs with runs containing these scenes. | Check voluntary retries of the mural, recovery after a miss and progress towards the [three-to-five-minute speed target](gameplay.md#pace-and-rewards). Reduce frequency if players feel chased from one instruction to the next. |
