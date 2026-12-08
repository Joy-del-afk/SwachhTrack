# Prompts and iterations

How we used AI (Claude) to build SwachhTrack. Add an entry after each significant prompt.

## 1. Project brief

**Prompt (shortened):** "You are my senior full-stack developer, UI/UX designer and technical architect. Build SwachhTrack for Jabalpur: citizen complaints, a hotspot map, a sanitation dashboard, route suggestions and EcoPoints. Clean, premium, deep green. No paid services. Label simulated data. Work in small, testable stages and ask before major decisions."

We attached our colour palette and six reference images.

**Decisions we made when asked:**

| Question | Our choice | Why |
| --- | --- | --- |
| Technology | React + Vite | Quick to build, tidy files, free to host |
| Saving data | Browser storage | No server to set up in six hours |
| Map | Real Jabalpur streets | Judges can recognise their own localities |

**Result:** Designs for four screens, then working citizen reporting and the hotspot map.

**Improvements made while testing:**

1. Moving from the map to the form crashed the app. Newer browsers return a value from `scrollTo`, which React treated as a cleanup function. Fixed in `App.jsx`.
2. On phones, the details card covered the marker it described. The map now moves the marker above the card.
3. Button text sat too high because of the typeface's built-in spacing. Corrected in the font settings.
4. The first font file was 726 KB. A simpler version of the same typeface is 258 KB.
5. Photos are shrunk before saving, because browser storage holds only about 5 MB.

## 2. Complete the website

**Prompt (shortened):** "Using all this, make me the website for SwachhTrack." We attached the project brief, the official problem statements, our four-screen design canvas, and four images: a route dashboard, isometric cities with garbage trucks, and a list of six ideas (bin digital twin, sorting assistant, heatmap, route replanning, neighbourhood competition, pickup verification).

**What the AI did with it:** It found the first version in our project folder and continued from it. It built all five core features and all six ideas from the list.

**Choices made by the AI that we should be able to explain:**

| Choice | Why |
| --- | --- |
| Routes follow real streets, not straight lines | Straight lines ignore the railway, lakes and one-way roads, so the distances would mean little |
| At most 12 stops in a round | Every possible order can still be compared, so the result is the shortest and not just a good guess |
| The citizen can reopen a resolved report | Otherwise "resolved" only means that someone pressed a button |
| Four kinds of waste, not three | India's Solid Waste Management Rules, 2026 require wet, dry, sanitary and special care waste |
| The street network is stored in the app | The map still works if the venue's internet does not |

**Iterations and improvements:**

1. *3D city.* The first version was washed out, with thousands of tiny specks for buildings. Fewer, bigger buildings, stronger shadows and a closer camera made it readable.
2. *Photo recognition.* The first model knew 1,000 everyday objects but was right only about half the time on 300 waste photos, and only 28% sure about a bunch of bananas. We replaced its last step with one trained on 6,800 waste photos. On 1,700 new photos it was right for 92%.
3. *Blocked road.* Blocking one small street changed the route by only 0.1 km, because the truck could use the next lane. The app now closes 800 m of road at once, as roadworks or a procession would, picks the place that matters most, and zooms in on it.
4. *Grammar.* "1 hours" and "1 open reports" showed that the texts needed singular and plural.
5. *Leaving a page too fast.* Opening another page while a map was still zooming caused an error. The browser run found it.
6. *Offline.* We blocked the online map on purpose to test the saved one.

**How it was tested:** 19 automatic checks, and a complete run in a real browser: refuse an empty report, send one, resolve it, reopen it, confirm it, plan a round, block a road, add an urgent stop, finish, sort by search and by photo, and reset. All screens were also looked at on a phone size in both languages.

## Add your own next entry here

Write what you asked for, what you got, and what you changed.
