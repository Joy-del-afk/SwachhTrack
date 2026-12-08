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
