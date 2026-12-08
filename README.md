# SwachhTrack

Report garbage in Jabalpur, follow the pickup, and decide yourself whether the place is clean.

Built for the PromptWars × ZeroTheory inter-school AI hackathon, Project Swachh (Waste Management & Sustainability).

## The problem

Local reporting describes irregular garbage collection in Jabalpur's markets and colonies, including Badanpur in Shakti Nagar. A resident who sees an overflowing bin has no simple way to report the exact spot or find out what happened next. Sanitation teams need to know where the problems are, which are serious and what to visit first.

## Our solution

One loop that closes only when the citizen agrees:

1. **A citizen reports** a spot with a map pin, type, severity and optional photo.
2. **The team plans a round.** The app compares every possible order of stops on real Jabalpur streets and suggests the shortest.
3. **The crew adds a pickup photo** when the spot is clean.
4. **The citizen checks.** They confirm it and earn EcoPoints, or open the report again.

## Features

| Feature | What it does |
| --- | --- |
| 3D city | A model of Jabalpur on its real street network, with bins, reports and a truck driving the suggested round |
| Citizen reports | Form with checks and helpful messages, status timeline, pickup photo, confirm or reopen |
| Hotspot map | Reports by status and severity, the 3D city, a 14-day heatmap, and bin levels |
| Sanitation dashboard | Statistics, charts, filters by status, type and locality, status changes with pickup photo |
| Collection round | Shortest route for up to 12 stops, with the reasons. Block a road or add an urgent report during the round and it plans again |
| Smart bins | Simulated levels, when each bin will be full, and a button to let time pass |
| Waste sorting | 49 items, searchable in English, Hindi and everyday words, or by photo. Uses the four kinds of waste in India's Solid Waste Management Rules, 2026 |
| EcoPoints | Points for recycling and for checking pickups, levels, leaderboard, and a cleanliness competition between 12 localities |
| Hindi and English | Every screen, with one button |
| Works without internet | If the online map does not load, the app draws its own saved street map |

## What is real and what is simulated

**Real**
- Streets, one-way rules, lakes, railway and the Narmada: 1,906 km of road from OpenStreetMap.
- The route calculation. It runs in your browser each time.
- The photo recognition. It runs on your device and photos are never uploaded.
- Reports you send. They are saved in your own browser only.

**Simulated, and labelled in the app**
- The starting reports, bin levels, truck, depot and the people on the leaderboard.
- The buildings and trees in the 3D model. They are placed along real streets but are not real buildings.
- The position of Shakti Nagar is approximate, because OpenStreetMap does not name it.

Nothing is sent to the Jabalpur Municipal Corporation, and this is not its service. No real vehicle is tracked. The team pages have no login in this prototype.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```
npm install
npm run dev
```

Open the address it prints, usually http://localhost:5173.

- `npm test` runs the 19 automatic checks.
- `npm run build` makes the version to put online, in the `dist` folder.

## Put it online

Import the GitHub repository in Vercel. `vercel.json` already has the right settings. The repository must contain the project files themselves, not a zip file.

## A three-minute demo

1. **Home.** Turn the city and tap a red bin.
2. **Report.** Send a report with a photo.
3. **Sanitation team, Collection round.** Read out the two distances. Start the round, then press "Block the road ahead".
4. **Sanitation team, Reports.** Mark your report as resolved and add a photo.
5. **My reports.** Press "No, open it again". This is the part other complaint apps leave out.
6. **Sort waste.** Photograph a bottle or a battery.

"Reset demo data" at the bottom of every page starts again. Use one device for the demo, because each browser keeps its own data.

## How the clever parts work

**Shortest round** (`src/routing.js`). Dijkstra's algorithm finds the best way between every two stops on a network of 18,549 junctions. Then the Held-Karp method finds the best of all possible orders. For 9 stops that is 362,880 orders. With the demo data the round is about 32 km instead of about 58 km in the order the reports came in. A test compares the method with trying every order one by one.

**Photo recognition** (`src/classifier.js`, `scripts/photo-model`). A general model gave the right answer only about half the time on waste photos, so we trained our own last step on 6,800 photos. On 1,700 photos it had never seen, it names the right kind for 92% and the right bin for 96%. Those photos mostly show one item on a plain background, so expect less in clutter or bad light. Below 50% certainty the app says that it cannot tell.

**Cleanliness score** (`src/city.js`). A simple sum, explained on the EcoPoints page.

## How it is built

React and Vite for the app, Leaflet for the map, Three.js for the 3D model, MediaPipe for photo recognition, and the browser's localStorage for saving. No paid services, accounts or API keys.

```
src/
  data.js         Localities and simulated reports and bins
  complaints.js   Rules for reports
  routing.js      Finds the shortest round
  city.js         Bins, cleanliness scores and statistics
  eco.js          EcoPoints rules
  waste.js        Sorting guide
  round.js        Drives and changes a round
  store.js        Saves and loads everything
  classifier.js   Recognises waste in photos
  i18n.js         All English and Hindi text
  geo/            The street network
  city3d/         The 3D model
  components/     Maps, charts and small parts
  pages/          One file for each screen
scripts/          How the street data and the photo model were made
test/             Automatic checks for the rules
```

## Limits and next steps

- Each browser has its own data. Real use needs a shared database and a staff login.
- Photo storage in a browser is small, about 5 MB in total.
- Travel times assume 20 km/h and 4 minutes at each stop. Live traffic is not included.
- Bin levels would need a sensor in each bin.

## Credits

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Photo model: MobileNetV3 by Google, trained further on the [Garbage Classification dataset](https://huggingface.co/datasets/kdkd1/waste-garbage-management-dataset) (MIT). Icons by Lucide. Typeface: Anek Devanagari by Ek Type. Built with the help of Claude; see [PROMPTS.md](PROMPTS.md).
