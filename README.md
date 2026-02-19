**Frontend README**

````markdown
# R45 Holidays Frontend

Frontend admin dashboard for the R45 Holidays travel management system. Built with React, TypeScript, and Tailwind CSS.

## Tech Stack

- React 18
- TypeScript
- Tailwind CSS
- React Router DOM
- Axios for API calls
- Context API for state management
- Lucide React icons

## Prerequisites

- Node.js (v16+)
- npm or yarn
- Backend API running (see backend README)

## Installation

1. Clone the repository
2. Navigate to the frontend folder: `cd frontend`
3. Install dependencies: `npm install`
4. Create a `.env` file (see example below)
5. Start the development server: `npm run dev`

## Environment Variables

```env
VITE_API_URL=http://localhost:5000/api
```
````

Running
Development: npm run dev

Build: npm run build

Preview build: npm run preview

Features
Admin dashboard with statistics

CRUD for Destinations, Cities, Activities

Itinerary builder with dynamic day planning

Booking management with traveler details

Document upload for travelers

Responsive design with Tailwind CSS

Role-based access (SuperAdmin, Admin, Staff, User)
