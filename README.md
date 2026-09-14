# Cella — Personal Wine Cellar Manager

[Live demo](https://cella-delta.vercel.app) · [Portfolio](https://github.com/philippewisniewski/portfolio)

<img src="assets/cella-list-view.jpg" alt="Cella wine cellar dashboard showing a searchable wine collection" width="900">

Cella is a responsive personal wine-cellar management app. It lets users browse, search, sort, add, edit and delete wines from a collection, with data saved in the browser so the cellar remains available between visits on the same device.

It is a portfolio project built to demonstrate practical frontend development with React, Next.js, TypeScript and Tailwind CSS.

## Features

- Search across wine name, producer, grape variety, region, appellation, country, type, vintage and price
- Sort the collection by key wine attributes
- View a detailed wine profile in a slide-in panel
- Add, edit and delete wines through controlled forms
- Responsive desktop, tablet and mobile layouts
- Client-side persistence with `localStorage`

## Technical approach

The application uses the Next.js App Router. The initial sample collection is loaded by a Server Component and passed to a client-side dashboard, which owns interactive state for the collection, search, sorting and the detail panel.

The data-access functions are kept separate from the UI. The app currently uses sample data and browser `localStorage`; this boundary could be replaced with an API-backed data source in a future version without changing the components that render the interface.

## Tech stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router) |
| UI | React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Fonts | `next/font` (Outfit and Cinzel) |
| Persistence | Browser `localStorage` |
| Deployment | Vercel |

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available scripts

```bash
npm run build   # create a production build
npm run start   # run the production build
npm run lint    # run ESLint
```

## Project structure

```
app/          # App Router pages and layout
components/   # Dashboard, list, forms, detail panel and UI components
lib/          # Types, sample data, persistence, search and sort functions
public/       # Static assets
```

## Notes

Cella has no backend or user accounts. Wine data is saved locally in the browser, so it is not shared between devices or browsers.
