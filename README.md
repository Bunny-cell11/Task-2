# Showing Day Planner

A weather-aware property showing planner for real estate agents. It helps agents compare upcoming weather conditions, choose suitable showing dates and time slots, and monitor weather changes after a showing is booked.

## Features

- Seven-day weather forecast for Brampton, Mississauga, Toronto, Vaughan, Oakville, and Milton.
- Weather-based ranking of dates and showing time slots.
- Plain-English explanations for weather recommendations.
- Save property showings with address, city, date, time slot, and agent name.
- Compare booking-time weather with the latest forecast.
- Flag showings when weather conditions have worsened.
- Server-side Supabase integration and weather caching.
- Responsive dashboard with loading, empty, and error states.

## Tech Stack

- Next.js and React
- TypeScript
- Tailwind CSS
- Supabase
- Open-Meteo Weather API
- Zod
- Vitest

## Local Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/Bunny-cell11/Task-2.git
   cd Task-2
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create `.env.local` in the project root:

   ```env
   SUPABASE_URL=your_supabase_project_url
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
   ```

4. Configure the Supabase database using the SQL schema in the project setup instructions.

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open http://localhost:3000.

## Testing

Run automated tests:

```bash
npm test
```

Run lint:

```bash
npm run lint
```

Check TypeScript:

```bash
npx tsc --noEmit
```

## Weather Recommendation Logic

The planner evaluates each daytime slot using:

- Rain probability and expected rainfall: 45%
- Temperature comfort: 25%
- Wind speed: 20%
- Cloud cover: 10%

The resulting score is between 0 and 100. Higher scores indicate more suitable weather for an outdoor property showing.

### Showing Time Slots

- Morning: 9:00 AM–12:00 PM
- Midday: 12:00 PM–3:00 PM
- Afternoon: 3:00 PM–6:00 PM

The planner ranks available slots and provides explanations based on the weather conditions.

## Weather Cache

Weather forecasts are cached in Supabase for 30 minutes to reduce unnecessary external API requests. The application uses the America/Toronto timezone for forecast dates.

## Weather Change Detection

A saved showing is flagged as **Bad since booked** when one or more of these conditions occur:

- Weather score decreases by at least 15 points.
- Rain probability increases by at least 30 percentage points.
- Rainfall increases by at least 2 mm.
- Wind speed increases by at least 15 km/h.

## Assumptions and Limitations

- Weather recommendations are based on forecast data and are not guarantees of actual weather.
- Showing slots are limited to daytime hours ending at 6:00 PM.
- The application does not require user authentication.
- The Supabase service role key is used only by server-side API routes and must never be exposed in browser code.
- Forecast availability and accuracy depend on the Open-Meteo service.

## Developer

**Name:** Pagidi Kondala Bhavani  
**Email:** bhavanipagidikondala@gmail.com

## Links

- GitHub: https://github.com/Bunny-cell11/Task-2
- Live Demo: To be added after deployment
- Demo Video: To be added

## AI Assistance

AI tools were used to assist with implementation, debugging, and documentation. The application logic, integration, and testing were reviewed during development. Any AI-generated suggestions were checked and corrected where necessary.


This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

