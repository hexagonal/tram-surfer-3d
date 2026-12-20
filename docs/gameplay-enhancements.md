# Gameplay enhancements · Milestone 4C

These notes record the 4C experiments. The [release play guide](../README.md) covers the two wall moves that made it into the chase and the new ferry routes.

## Wall Bounce playtest

Start in **Practice → Wall Bounce**. On the first pass, watch where you find yourself looking as the skates touch the wall. Can you already see the landing?

1. **Dingo Smash.** Ride the awning once without jumping. On the next pass, aim at the dingo. Check whether the wheel marks and the sound make it clear you hit him, even without reading the score.
2. **Wall to Rail and Wall Escape.** Try steering inwards on one rebound and leaving the controls alone on the other. How easy is it to predict where you'll land?
3. **Tram Transfer and Double Trouble.** Aim for the roof. Look for the opposite awning while still in the air. Check whether the tram leaves enough time to step across.
4. **Laneway.** Try three kicks in a row. If you miss one, keep going. Watch whether you can find the next takeoff without restarting.

Try the opposite side on a replay. On touch, pay particular attention to how much time you have between swiping up and swiping sideways.

### What changed during testing

The first street panels gave players 0.69 seconds from the cue to the last chance to steer out. Two swipes at 350 milliseconds each missed by a fraction. The cue now starts 3.1 metres before the panel and the street panels run for 4.5 metres. That gives players 0.9 seconds at 24 km/h. The footprints end early enough to leave time for the second swipe.

Wall Escape also exposed a problem at the other end of the timing window. An early kick could clip the last barrier on the way down. Moving the final barrier half a metre closer let early and late jumps clear the same stretch.

All six drills passed 288 simulated attempts across both sides at 30, 60 and 120 frames per second. Half followed the cues and half aimed at the wall directly. A further 720 attempts passed with varying frame times. These checks establish that the move works at those timings. A human playtest can tell us if watching the next landing leaves enough time to read the footprints.

## Milestone 4B

Can players tell where to jump, recognise the approaching vehicle and follow a rail sequence at speed? Try the following with both surfers.

## A short playtest

Choose **Practice → Classic**. Use **R** on a keyboard to restart during a drill. On a phone, let the attempt finish and tap **Retry**.

1. **Rail Slide, then Rail Switch.** Learn the takeoff on the single rail. In Rail Switch, jump from the stripes and steer in mid-air. Listen for each landing. Can you see which way the next rail goes before you need to jump? Try skipping one and rejoining. The street should stay safe and the ticket should stay hidden.
2. **Mega Jump.** Collect the bolt, aim for the white footprints and jump. Try again with the sound muted. How easy is it to judge the moment with just the purple patch? Take a side lane on the next run.
3. **Art Tram Relay and Yarra River.** Watch the vehicle through the open ramp as you approach. Check the moment your feet leave the slope for the roof.
4. **A full run.** At the orange Z1, jump from the blue footprints and land on the star. Compare that first bounce with one later at higher speed. Watch whether you can still see the footprints when the surfer is directly in front of them.

## What the 4B checks tell us

The timing checks use the game's movement and collision rules. They answer whether a jump works when the player presses at the painted mark. A playtest still needs to tell us whether people can spot the mark in time.

| Check | Result |
| --- | --- |
| Jump at nine positions across the blue patch, from 11.2 to 48 km/h | All 9,990 simulated launches reached the trampoline. |
| Jump across the purple patch at 80 km/h | All 150 sampled launches cleared the gap and caught the mushroom. |
| Follow the Practice prompts on six rails at 16–48 km/h | All 780 attempts succeeded at 30, 60 and 120 frames per second with simulated reaction times of 150–333 milliseconds. |
| Run 48 five-minute routes per style | The scripted rider cleared 81 chains on roof routes, 105 on street routes and 39 at a fixed 16 km/h. All three rail counts appeared even at the slowest pace. |

In the first Chromium pass, a five-rail keyboard run and a six-rail touch run both revealed the ticket on the last landing. Skipping a middle rail and rejoining on pink kept it hidden. The touch checks used a simulated phone viewport.

## Earlier results · Milestone 4A

Putting Rail Switch and Roadworks into spare sections of the street displaced tram roofs and their coins. The median time to the first new drill was 81 seconds. Giving the first available slot to a new drill brought that down to 45 seconds. A clean exit reveals six gold coins in the finishing lane during a full run. In the original two-rail version, the ticket appeared only after the surfer landed the transfer.

For the timing comparison, a scripted player took roof routes and optional bonuses in 48 runs per build. It read the game state and used normal controls with collisions enabled at 30 frames per second. These figures describe the opportunities a player gets. Personal playtests still decide whether the game feels better.

| Measure | Milestone 4 | 4A trial |
| --- | ---: | ---: |
| Different sequences seen in the first five encounters after the lessons | 20 | 41 |
| Average number of required jump or roll gates after the lessons in the first three minutes | 5.9 | 8.3 |
| Average longest time between inputs in the first three minutes | 12.1 s | 12.2 s |
| Median time to first Mega Jump among runs that reached it within four minutes | 114 s | 136 s |

Two things to listen for in feedback are whether Mega Jump feels too far away and whether players who pass up optional tricks spend too long coasting. The longest quiet patches on the roof route tended to include the river crossing.

The separate timing sweep covered **132 Roadworks layouts**, including both ways through each split, and **four Rail Switch directions**. At 16, 32 and 48 km/h the scripted player could clear each layout. On a real playtest, pay particular attention to a two-lane change on touch and to the pause between jumping off the teal rail and steering towards the pink one.

## What to tune from feedback

| If this happens | Try this next |
| --- | --- |
| The second gate feels like a surprise even when the first move is correct. | Check what obscures it from the previous lane before moving it farther down the street. |
| The player sees a landing and commits to it but slides off unexpectedly. | Compare jump timing with the visible end stripes and check when steering begins. |
| A successful transfer feels automatic. | Ask the player to choose between a longer grind and an earlier exit for a different reward. |
| People skip every ticket after the first one. | Try linking the trick to an existing route they already want to take. |

## Future experiment · Bourke Street to the rail

1. From the painted W, the player sees the familiar gold trail on the awning. Keep every coin there. A rail comes into view beyond the far end as the surfer steps across.
2. The player can step left to return to the street, or stay right and time a jump from the awning onto the rail. A mistimed jump lands on clear pavement. The mural and its 250 points are already theirs.
3. Jump from the striped end of the rail to punch the ticket. For a complete sequence, stamp the ticket with the same dingo the player just painted. Show it on the results screen. Give the landing one short musical flourish that fits the current chord.

Try it in Practice first. Use the existing jump, lane change and rail controls. Leave the camera facing the landing. Keep the ticket out of sight until the awning transfer so it never competes with the first decision. No route arrows, extra buttons or continuous skate noise.

## Next candidates

- **A quicker return to the action.** After a player clears the five opening lessons, try a shorter shuffled opening on Retry. Keep the first ride teachable and compare how soon the player makes a fresh decision. Keep scores comparable by starting at the usual speed with no free points.
- **A choice on the Yarra.** If the linked rail works, try a rail along one pontoon after the ferry. Leave the other side clear. Change the side between visits and use the roof view to reveal the choice before the player commits.

Test one change at a time. Keep the version players choose to replay.
