# SwachhTrack

A web app for reporting garbage in Jabalpur, seeing hotspots on a map and following each report until it is resolved.

Built for the PromptWars × ZeroTheory inter-school AI hackathon, Project Swachh (Waste Management & Sustainability).

## The problem

A resident who sees an overflowing bin often has no simple way to report the exact spot or find out what happened next. Sanitation teams need to know where the problems are, how serious they are and which to visit first.

## Our solution

One shared map. Residents add reports to it, and each report shows its status.

| Feature | State |
| --- | --- |
| Report garbage with category, locality, map pin, description, severity and optional photo | Working |
| Follow a report: Pending, In progress, Resolved | Working display. Changing a status needs the sanitation dashboard |
| Hotspot map of Jabalpur with status filters and details | Working |
| Hindi and English | Working |
| Sanitation team dashboard | Next |
| Collection route suggestion | Planned |
| EcoPoints and leaderboard | Planned |

## What is real and what is simulated

- The street map and locality names are real. They come from OpenStreetMap.
- The starting reports are invented and labelled as simulated in the app.
- Reports are saved only in your own browser. Nothing is sent to the Jabalpur Municipal Corporation, and this is not its service.
- There is no vehicle tracking.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer, and internet access for the street map.

```
npm install
npm run dev
```

Open the address it prints, usually http://localhost:5173.

`npm test` checks the report rules. `npm run build` makes the version to put online, in the `dist` folder.

## How it is built

React and Vite for the app, Leaflet with OpenStreetMap for the map, and the browser's localStorage for saving. No paid services, accounts or API keys.

```
src/
  data.js         Categories, localities and simulated reports
  complaints.js   Rules: validation, numbering, distances
  store.js        Saves and loads reports
  i18n.js         All English and Hindi text
  photo.js        Shrinks photos before saving
  components/     Maps and icons
  pages/          One file for each screen
test/             Automatic checks for the rules
```

## Credits

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Icons by Lucide. Typeface: Anek Devanagari by Ek Type. Built with the help of Claude; see [PROMPTS.md](PROMPTS.md).
