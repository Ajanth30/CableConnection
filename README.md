# Cable Vision - Subscription Management System

A full-stack cable TV subscription management system built with Next.js, Prisma, and PostgreSQL.

## Features

- **Authentication** - Secure login with role-based access (admin/collector)
- **Customer Management** - Add, edit, search customers by name, telephone, agreement #, house #, card #
- **Package Management** - Create and manage cable TV packages with pricing
- **Subscription Management** - Assign packages to customers, suspend/activate/cancel
- **Payment Tracking** - Record payments, track dues, multiple payment methods
- **Reports** - Collection summaries, unpaid customers, area/package breakdowns
- **Responsive** - Works on desktop and mobile

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: PostgreSQL (via Neon)
- **ORM**: Prisma
- **Auth**: NextAuth.js
- **Deployment**: Vercel

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Set up database

Get a free PostgreSQL database at [neon.tech](https://neon.tech), then create `.env`:

```bash
cp .env.example .env
```

Update `DATABASE_URL` with your Neon connection string.

Generate a NextAuth secret:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### 3. Push schema & seed

```bash
npx prisma db push
npm run db:seed
```

### 4. Run development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Demo Credentials

- **Admin**: admin@cablevision.com / admin123
- **Collector**: collector@cablevision.com / collector123

## Deploy to Vercel

1. Push to GitHub
2. Import in [vercel.com](https://vercel.com)
3. Add environment variables:
   - `DATABASE_URL` - Your Neon PostgreSQL URL
   - `NEXTAUTH_SECRET` - A random secret string
   - `NEXTAUTH_URL` - Your Vercel deployment URL
4. Deploy!

After deployment, run the seed from local:
```bash
npx prisma db push
npm run db:seed
```
