# Tether

Our own project, no upstream clone. A particle orb on the Mac is joined by a thread of particles to each phone and to AirPods. Each phone shows its own orb with a thread pointing back at the Mac.

## Run

```
./setup.sh   # once: npm packages, vision models, AirPods helper
./start.sh   # then open http://localhost:8770
```

1. Scan the QR code with the phone, on the same Wi-Fi. Get past the certificate warning (Show Details, visit this website).
2. Face the Mac, tap Connect to the Mac, and allow motion.
3. On the Mac, press Track with webcam for real position and distance.
4. For AirPods, choose them as the Mac's sound output, press Connect AirPods, and allow the motion prompt.

**Mirror my body** turns the orb into a faceless metal figure that copies you, standing in a space landscape. Sit at the desk for head, arms and fingers, or stand about 2.5 metres back for the whole body. It replaces Track with webcam while it is on.

**Space** turns the landscape on and off. It is on by default. While mirroring:

| Do this | What happens |
| --- | --- |
| Swing an arm or leg at a moon | It is knocked away, then drifts home |
| Open your hand, then make a fist near a moon | The moon flies to your fist and stays there |
| Open your hand while moving it | You throw the moon |
| Step or jump | A wave of light runs through the ground |
| Hold both hands above your head | The mountains rise; lower them to send out a wave |

Hand movements give the figure powers. The **Powers** button hides or shows the list on screen; the powers work either way.

| Hand movement | Power | What it does |
| --- | --- | --- |
| Point with one finger | Laser | Locks on to a moon near the line and shatters it after about half a second |
| Hold an open palm up | Fire | A flame burns over your palm; it lights the figure but does not affect moons |
| Cup both hands, hold, then pull them apart | Energy ball | Charges for up to 1.3 seconds, then flies at a moon and explodes |
| Push an open palm at the screen | Force push | Blasts the moons away |
| Cross your arms | Shield | A dome that moons bounce off |
| Raise one fist above your head, then strike down | Lightning | Shatters the two nearest moons |
| Show two fingers | Slow time | Everything but you slows down |

Shattered moons grow back. With Space off the powers still show, but there is nothing to hit.

The mouse works without the webcam: drag a moon and let go to throw it, or click empty space to push everything away.

Tap either screen to send a pulse. Double-tap the phone to re-centre. Drag a phone's outline on the Mac to place it by hand, and scroll to change its distance.

## How each signal works

| Signal | Source | Limits |
| --- | --- | --- |
| Tilt and turn | Phone gyroscope | Drifts slowly; double-tap fixes it |
| Left, right, up, down, distance | Mac webcam finding the hand or phone | Only in view of the webcam; distance is an estimate and shifts if Center Stage zooms |
| Out of view | Last exit side plus tilt | A guess, not a measurement |
| Whole body, fingers, face | Mac webcam through MediaPipe's holistic model (33 body, 42 hand, 478 face points) | One person at a time; depth toward and away from the webcam is the model's guess; body shape is a standard mannequin scaled to your shoulders and hips |
| Head turn | AirPods through Core Motion (macOS 14 or later) | Rotation only; position comes from the webcam finding the face |

A phone cannot measure its own position from motion sensors, and Apple's ultra-wideband ranging does not run on macOS, so the webcam does it. With several phones, each is matched to the hand that moves when its own sensors move.

## How the figure works

- `public/body-worker.js` runs the model in a worker, so the drawing never waits for it. If the worker cannot start, the page runs the model itself.
- `public/steady.js` smooths the tracked points. It now follows about 10 to 20 ms sooner than on 2026-12-14, for a little more jitter.
- `public/figure.js` turns the points into bone positions. Your face only steers which way the head turns; a face reading that has drifted off the neck is ignored. When your hips are out of view, the back is kept straight instead of trusting the model's guess. Every part is always drawn: an arm, leg or hand the webcam cannot see hangs or stands in a natural pose, and blends to what the webcam sees as it comes into view. Limbs, the neck and fingers keep their natural length; a limb that looks short on screen is leaned toward or away from you instead of being squashed. If the webcam loses you, the figure holds for 1.5 seconds before dissolving.
- `public/figure-view.js` bends one continuous skin (92,567 triangles, head and neck melted into one surface) over those bones on the graphics chip, and shades it as metal with lines of light. Particles only show while the figure forms or dissolves. When tracking gets fewer than 18 updates a second, the page draws at a lower resolution, because drawing and tracking share the graphics chip.
- `public/body.json` and `public/body.bin` hold the skin. `tools/make-body.mjs` made them.
- A connected phone is drawn in the hand that holds it, and AirPods appear in the ears.

### Rebuilding the skin

Only needed to change the body's shape. Put these in one folder, then run `node tools/make-body.mjs <that folder> public`:

- From [MakeHuman](https://github.com/makehumancommunity/makehuman), whose assets are CC0: `base.obj`, `default.mhskel`, `default_weights.mhw`, and the `.target` files named in `MIX` in the script.
- From [MediaPipe](https://github.com/google-ai-edge/mediapipe), Apache 2.0: `mediapipe/modules/face_geometry/data/canonical_face_model.obj`.

## How the powers work

- `public/powers.js` decides which movement you are making and what it does to the moons. Each pose has to hold for a moment, and a hand that is swinging fast is ignored, so waving or jumping does not set powers off.
- `public/powers-view.js` draws them.
- `test-poses.mjs` holds made-up readings of a person doing each movement, for the tests.

## How the space works

- `public/land.js` is the shape of the ground, and works out where your feet are and when they land.
- `public/moons.js` moves the moons. One webcam only guesses depth, so a touch is judged by what lines up on screen.
- `public/cosmos.js` draws the sky, planet, ground and moons, and connects them to the figure and mouse.

Webcam frames stay in the Mac's browser. Phones join with a token in the QR code (`out/token.txt`; delete it and restart to revoke). The certificate is tied to the Mac's IP, so restart after changing networks.

## Results, 2026-12-15: one-piece figure

- `node --test`: 57 tests pass. One power test fails about one run in twenty: with shaky made-up readings, turning the palm up for Fire is sometimes also read as a force push. It did this before this change too.
- Recorded clips, including two of someone sitting close with hands and elbows out of view: no part of the figure is hidden any more (before: up to half of each forearm and hand). Head and neck are one surface, without the dark collar.
- With the Mac otherwise idle: 60 drawn frames and 34 to 36 tracking updates a second. Drawn about 60 to 85 ms behind the webcam frame, of which the model takes 41 to 46 ms.
- All seven powers still work in Chrome with made-up readings; recorded clips set off the same powers as before.
- Not tested: a live webcam.

## Results, 2026-12-14

- `node --test`: 54 spatial, matching, body, space and power tests pass.
- Body mirroring in Chrome, fed recorded clips of a person doing jumping jacks, squats and sign language through a fake webcam: 20 to 30 tracking updates a second and 58 to 60 drawn frames a second at 1512 x 860 Retina, with the space on or off, drawn 80 to 90 ms behind the webcam frame. Leaving and re-entering view, a simulated phone in the hand, simulated AirPods and switching between modes all work.
- Moons: hitting, grabbing and throwing work in the same clips, and dragging and throwing with a simulated mouse. Very fast, blurred hands can still be misread as fists: about 20 grabs in 14 seconds of jumping jacks. The mountains were tested by placing the figure's hands above its head, not with a clip of someone doing it.
- Powers: all seven work in Chrome with made-up hand readings, at 55 to 60 frames a second. Checked on one still photo each of a real person, run through the vision model: pointing gave the laser, two fingers gave slow time and folded arms gave the shield, all steadily. The shield came and went for a man whose folded arms were cut off by the edge of the picture, and did not come for someone small and side-on. In two tight close-ups the model found no body at all. Fire, energy ball, force push and lightning have not been checked on a real person making them on purpose. Sign language sets off the laser and energy ball; jumping jacks flicker lightning for one frame.
- Chrome with a simulated gyroscope and a fake webcam video of a moving hand: the thread follows left, right, near and far.
- Two phones plus simulated AirPods data at once: works.
- iOS Safari 26.5 in the simulator: renders at 53 to 61 fps and connects over both WebSocket and the HTTPS fallback.
- AirPods helper: launches, reports, quits. No live AirPods data seen yet.
- Not tested: body mirroring and powers on a live webcam, a real iPhone, a real Android phone, live AirPods.
