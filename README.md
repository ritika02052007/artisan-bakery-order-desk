# Bakery Order Desk (ENG-18641)

A static, responsive "Static HTML Shell" for Artisan Bakery floor staff. Staff can view today's orders, search them, and add a new order. It uses semantic HTML5, vanilla CSS and vanilla JavaScript (ES modules), with no runtime libraries.

## Run it
Open `index.html` through any static server, for example:

    npx serve .

Add `?fail=1` to the URL to simulate a failed connection on first load, then press Retry.

## Test and lint
    npm install
    npm test
    npm run lint

## Deploy
- **Vercel:** import the GitHub repo, framework preset "Other", no build command, output directory `.`
- **Netlify:** import the GitHub repo, leave the build command empty, publish directory `.`

## Edge cases handled
- Empty state: "No data found" for empty lists and empty searches
- Slow connection: loading spinner with `aria-busy`, and an error with Retry on failure
- Invalid input: submit is blocked, fields get a red border, `aria-invalid` and an inline error message
- Security: text is sanitized before it is stored and rendered with `textContent` only
- Telemetry: `[Analytics] User interacted with Static HTML Shell` is logged to the console after a primary action
