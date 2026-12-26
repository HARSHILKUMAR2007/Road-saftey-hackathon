# Ek Second

**See danger one second earlier, on a bike or on foot.**

Road Safety Hackathon 2027, CoERS, IIT Madras. Theme 02. Team Second Sight: Harshil Patel, Vinay Vaja, Parth Parmar.

![A street drawn by Ek Second. A child runs after a ball, and a motorbike is coming](docs/cover.jpg)

Ek Second is a road simulator that runs in the browser of a laptop or phone. You ride a motorbike through Indian streets and practise seeing danger early. Then you get off the bike, cross on foot, and see yourself from the rider's seat.

**To watch:** the [demo video](https://github.com/HARSHILKUMAR2007/Road-saftey-hackathon/blob/main/submission/3-Demo-Video.mp4) shows everything in two minutes.

**To start:** unpack the ZIP and double-click `start.bat`. The browser opens by itself. (On GitHub, get the ZIP with *Code*, then *Download ZIP*.) For Mac, Linux and phones see [Setup and run](#4-setup-and-run).

## 1. Theme and problem

Theme 02, Protecting Two-Wheeler Riders and Pedestrians. This is who we mean:

![Of every 100 people killed on India's roads in 2024, 46 were on two-wheelers, 21 were on foot, and 33 were everyone else](docs/hundred.jpg)

In 2024, 81,780 people on two-wheelers and 36,526 people on foot were killed on India's roads. Of those on foot, 10,378 were hit by a two-wheeler, more than by any other kind of vehicle. (Ministry of Road Transport and Highways, *Road Accidents in India 2024*)

A rider has no airbag, only time. Below, two riders do 40 km/h on the same bike with the same brakes. Someone steps out 24 metres ahead.

![The rider who brakes after one second stops 54 cm short. The rider who brakes after two seconds hits at 37 km/h](docs/one-second.jpg)

Seeing danger early is a skill, and it can be tested. The UK has tested new drivers on it since 2002. In September 2026 Kerala announced India's first test of this kind, and later put the start back by three months. But most Indian riders and walkers still have no safe place to practise it. So we built one.

## 2. Solution overview

In Ek Second you ride, you walk, and you can build a road from a crash report. It is made for driving schools before the licence test, for schools and colleges, for delivery companies and their riders, and for state road safety cells with their own crash reports. One laptop is enough for a class. It works in English and Hindi, and without internet.

### Ride

First a test: eight roads from the rider's seat. Press Brake when you see danger coming, and you get your time to spare on every road. Then practice, where the brake really works.

![Practice in three steps: a passenger steps out in front of the bus, you hit at 18 km/h, and a ring marks the clue you missed](docs/ride.jpg)

### Walk

Six crossings on foot. Look both ways and press Walk. Then swap places, and see the same seconds from the seat of the rider who hit you, or nearly did.

![Walking in three steps: at the kerb behind a bus, the same second from above, and what the rider could see](docs/walk.jpg)

### Make a road

Type what happened in a crash, in English or Hindi. The app picks out the words it needs, builds that road, checks it, and lets you ride it. If someone on foot was hit, you can walk it too.

![Two sentences about crashes become two roads: a parked truck on a highway at night, and an overtaking car on a hill road in rain](docs/make.jpg)

### Twelve dangers

The ring marks what you have to see in time.

![The twelve dangers: child after a ball, person steps off the kerb, passenger in front of a bus, car door opens, auto turns across you, car from a side road, bike on the wrong side, car overtakes towards you, vehicle ahead brakes hard, bike ahead cuts across, parked truck with no lights, cow walks on to the road](docs/dangers.jpg)

### Six crossings

Here the ring is you.

![The six crossings: in front of a stopped bus, a fast bike far away, a car that stops while the bike behind it doesn't, a bike on the wrong side, a headlight at night, and the far half of the road](docs/crossings.jpg)

The app has three more pages: *Study*, for people aged 18 or over, *Results*, and *How it works*, where you can make and check 160 new roads yourself.

## 3. How it works

![From a number to a report in five steps: recipe, fairness check, street, you, report. All of it runs in the browser. One laptop runs server.py, and trial.py looks after the study](docs/parts.jpg)

### No road is filmed

Each danger is a recipe in `web/scenes.js`. A number fills in the rest: the street, the light, the speed, the parked car and the timing. A new number gives a new road, so there are no answers to learn by heart.

![One recipe, child after a ball, and the three roads it gives for the numbers 6, 8 and 16](docs/seeds.jpg)

### Every road is checked first

Before you see a road, `web/physics.js` rides it. If you do nothing, it must end in a crash. If you brake in time, it must not. There must be at least 0.85 seconds to react, and the first clue must be in plain view and big enough to see. A road that fails is thrown away.

### Your score is your time to spare

![A road from the side. A ball rolls out, then the child. You brake 0.9 seconds later and have 0.9 seconds to spare before it is too late](docs/time.jpg)

A danger you miss counts as braking at the moment of the crash. Only your first three presses on a road count, and two of the eight roads are safe, so braking for everything doesn't help. The bike brakes at 5.0 m/s² on a dry road and 3.5 m/s² on a wet one, and you can't steer. Those are our assumptions.

### On foot

You walk at 1.2 m/s, so the 9.8 metres from kerb to kerb take about 8 seconds. The rider can see you when nothing is in the way, at night only within 25 metres. An alert rider needs one second to react and then brakes. A crossing counts as safe when your view was clear and you had at least one second to spare, the limit that Schwebel and others (2014) used for a close call. The walking speed, the 25 metres and the one second are our assumptions.

Crossings are checked too (`web/crossings.js`). The wrong moment must end badly, and a safe gap of three seconds or more must come soon. The danger must be in view, or hidden by the bus where that is the lesson. Waiting at the kerb must be safe, and no vehicles may drive through each other.

### The crash reader

`readCrash` in `web/scenes.js` uses plain word rules in English and Hindi. It looks for the kind of crash, the time, the weather, the place and the speed, and shows which words it used. If it finds no kind of crash, it says so and builds nothing. It uses no internet and no AI service.

### The study

Does practice really help? The *Study* page is there to find out. `trial.py` puts people into two groups at random, in blocks of four.

![Everyone rides eight roads. Then half practise on six roads where the brake works, and half take a road-sign quiz. Then everyone rides eight new roads](docs/study.jpg)

We fixed the main result before anyone took part: the change in time to spare, practice group minus quiz group. It is tested with a two-sided permutation test and a bootstrap 95% range. Two dangers, the cow and the bike on the wrong side, are never practised, to see whether the skill carries over.

<!-- FILES -->
### Where things are

```
start.bat            double-click to start on Windows (start-for-phones.bat lets phones join)
server.py            starts the app and stores the study answers
trial.py             puts people into groups and compares them
web/scenes.js        recipes for the roads, and the crash reader
web/physics.js       braking, scoring and the fairness check
web/crossings.js     crossings on foot: who sees whom, and who stops in time
web/walk.js          the walker's side, and the view from the rider's seat
web/ride.js          plays a road, reads the brake button and the keys
web/world.js         draws the road, the weather and the light
web/models.js        vehicles, people and animals
web/app.js           the screens
web/text.js          all words, in English and Hindi
web/second.js        what one second changes, seen from the side of the road
web/look.html        shows a single road, e.g. look.html?type=ball&seed=4&t=clue
tests/               all the tests in this file
```
<!-- /FILES -->

## 4. Setup and run

You need a laptop or pc  with **Python 3.8 or newer** and a current browser. We used Microsoft Edge and Google Chrome, on a laptop and on a phone. There is nothing else to install.

| On | Do this |
|---|---|
| Windows | Double-click `start.bat` |
| Mac or Linux | Open a terminal in this folder and type `python3 server.py` |
| Phones too | Double-click `start-for-phones.bat`, or run `python server.py --share` |

If the browser doesn't open by itself, open the address shown in the window. Ctrl+C stops the app.

### Controls

![On a laptop: Space brakes or walks, the left and right arrow keys look, Enter goes to the next step, Esc stops. On a phone: a big Brake button, and Look left, Look right and Walk](docs/controls.jpg)

You can also click the buttons, and drag to look around. In the test the bike keeps going when you press Brake. In practice it really slows down.

### With a whole class

![One laptop runs the app, and the class joins on their phones](docs/class.jpg)

Everyone on the same Wi-Fi scans the QR code on the *Study* page. If Windows asks about the firewall, allow access. If phones can't open the page, the Wi-Fi is keeping devices apart, as many hotels do. Use a phone hotspot instead.

### A tour in four minutes

1. *Test*: ride the eight roads and press Brake when you see danger coming.
2. *Practise these*: crash once on purpose, then press *Show me the clue*.
3. *Walk*: the first crossing is a stopped bus. Count to four, press Walk, then *See it from the rider's seat*.
4. *Make a road*: press *Try an example*, then *Ride it*.
5. *How it works*: press *Make and check 160 new roads now*.

Please use it sitting down, never while riding.

### To repeat our tests

All but the second need Node.js 22.

```
npm test                                          roads, crossings and scoring
python -m unittest discover -s tests              server and statistics
node tests/headlines.mjs tests/headlines-2.txt    crash reader on real headlines
node tests/one-second.mjs                         what braking earlier changes, on 1,200 new roads
```

## 5. Data and components

Everything below is free. There is nothing to buy.

| What | Where from |
|---|---|
| Death figures | Ministry of Road Transport and Highways, [Road Accidents in India 2024](https://indiairf.com/wp-content/uploads/2026/08/Road-Accidents-in-India-2024.pdf) |
| How fast motorcyclists react | 0.71 s when they expect an object, 1.25 s when they don't. Davoodi and others, 2012, [Motorcyclist perception response time in stopping sight distance situations](https://www.sciencedirect.com/science/article/abs/pii/S0925753511002414), *Safety Science* |
| The limit for a close call | One second to spare. Schwebel, McClure and Severson, 2014, [Teaching children to cross streets safely](https://pmc.ncbi.nlm.nih.gov/articles/PMC4101996/), *Health Psychology* |
| Kerala's hazard perception test | [Onmanorama](https://www.onmanorama.com/news/kerala/2026/09/14/kerala-adds-hazard-perception-test-for-driving-licences-from-dec-1-first-in-india.html), 14 September 2026. [The South First](https://thesouthfirst.com/keralam/how-fast-can-you-spot-danger-keralams-new-licence-test-faces-driving-school-block/), 15 September 2026. Put back: [MediaOne](https://www.mediaoneonline.com/kerala/hazard-perception-test-postponed-kerala-345259), 27 November 2026 |
| Swapping places with the driver | Not a new idea. London's police let cyclists sit in a lorry to see its blind spots, see [Cycling UK](https://www.cyclinguk.org/blog/samjones/exchanging-places-0) |
| 212 news headlines | To test the crash reader. Found by web search on 25 December 2026. Each one is listed with its news site in `tests/headlines-1.txt`, `-2.txt` and `-3.txt` |
| 3D drawing | [three.js](https://threejs.org) r165, MIT licence, in `web/vendor` |
| Fonts | Overpass and Mukta, SIL Open Font Licence, in `web/fonts` |
| Roads, vehicles, people, signs, sounds, QR code | Drawn by our own code. No downloaded models, photos or recordings |
| Demo video | Filmed from this app by a script, one frame at a time. The effects, the music and all sounds are made by our own code, with no recordings. The voice is a computer voice, [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), Apache 2.0 licence |
| Licence | Our own code is open source, MIT licence, see `LICENSE` |
| Help | The code, drawings, documents and video were made with Claude Code, an AI coding assistant |

Study answers stay on the laptop that runs the app, in the `data` folder. The app asks for an age group and riding experience, never for a name.

## 6. Results, and where it fails

![Left: on 1,200 new roads, braking within one second never ends in a crash, after 1.25 seconds 18% do, after 1.5 seconds 87%, after 2 seconds all of them. Right: of 81 headlines that say what happened, 71 got the right road, 8 got no answer and 2 a wrong road. Of 68 vague ones, 62 were turned away and 6 got a road anyway](docs/results.jpg)

On the left, a pretend rider brakes a little later each time, on 1,200 new roads. Our roads leave about a second to react, so this is a calculation, not a result with people. On the right, the crash reader meets headlines it has never seen, in English and Hindi. This was the first run (`tests/headlines-first-run.txt`). We then fixed its mistakes, so it does better today, but that is no longer a fair test.

| We also checked | Result |
|---|---|
| Are the roads fair? | All 1,284 roads in the test passed every rule: 720 with dangers, 240 safe ones, and 324 more for weather, speed, time and place |
| Are the crossings fair? | All 540 crossings in the test passed every rule: 60 of each kind, and 180 more for weather, time and place |
| Is a press of the brake timed right? | Within 10 milliseconds of the picture on the screen, at real speed on a laptop with Intel UHD graphics |
| Can a class use it at once? | 60 connections at the same moment, all answered |
| Does it fit every screen? | 17 screens at 13 phone, tablet and laptop sizes in two languages, 442 in all. Nothing was cut off or covered. On a very small phone held sideways, one button needs a scroll |

<!-- STUDY -->
**Does practice help people? Not known yet.** The study is ready, but nobody had finished it by 26 December.
<!-- /STUDY -->

### Where it falls short

- A better score here does not prove fewer crashes on real roads. That takes a much larger study.
- You can only brake. Real riders also swerve, and real brakes and roads differ from our assumption.
- The roads are drawings with twelve kinds of danger. Real traffic is messier.
- On foot we assume an alert rider. A real one may not be looking, so leave a bigger gap on a real road.
- The walker's side was checked by code and by us, not yet by other people. The study is for riders only.
- The crash reader knows words, not meaning: "car door open on wrong side" became a wrong-side crash.
- The picture is smaller on a phone than on a laptop. We have not tested whether that changes the scores.
- We have not tried Firefox or Safari, and the Hindi has not been checked by a professional translator.

### What we aim for

We want riders to brake half a second earlier after practice, and still do so a month later. That is the gap between riders who expect danger and riders who don't. First comes a study with 200 riders and 100 people on foot, then a pilot in one state, on roads made from its own crash reports. Only crash records can show in the end whether lives were saved.

## 7. Demo video and pitch

![Five pictures from the demo video and five slides from the pitch deck](docs/film.jpg)

Both are in the same Google Drive folder as this ZIP, and on GitHub: [demo video](https://github.com/HARSHILKUMAR2007/Road-saftey-hackathon/blob/main/submission/3-Demo-Video.mp4), [pitch deck](https://github.com/HARSHILKUMAR2007/Road-saftey-hackathon/blob/main/submission/4-Pitch-Deck.pdf).

What the video shows of the app runs from this folder: the site, the two riders who brake after one and two seconds (page *How it works*), the test, practice, walking, and roads made from a sentence. The slow motion, the music and the labels were added in the film.

## 8. Team

Team Second Sight. We split the work into three equal parts.

<!-- TEAM -->
| ![The rider's side](docs/team-rider.jpg) | ![The walker's side](docs/team-walker.jpg) | ![The proof](docs/team-proof.jpg) |
|---|---|---|
| **Harshil Patel**<br>The rider's side: test, practice, roads and braking physics | **Vinay Vaja**<br>The walker's side: crossings, swapping places, crash reports in English and Hindi | **Parth Parmar**<br>The proof: study, results page, testing, documents and film |
<!-- /TEAM -->
