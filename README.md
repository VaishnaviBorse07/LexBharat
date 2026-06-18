# LexBharat — Full Stack Setup Guide

## Architecture

```
lexbharat/
├── backend/          # Node.js + Express REST API
│   ├── server.js     # Entry point
│   ├── config/db.js  # MongoDB connection
│   ├── models/       # Mongoose schemas (+ PostgreSQL schema.sql)
│   ├── routes/       # API route handlers
│   ├── middleware/   # Auth (JWT), error handling
│   └── seed/seed.js  # Database seeder
├── frontend/
│   ├── Index.html    # Single-page frontend (existing)
│   └── api.js        # API client — drop into Index.html
└── schema.sql        # PostgreSQL alternative schema
```

---

## Option A: MongoDB (Recommended)

### 1. Prerequisites
- Node.js ≥ 18
- MongoDB 6+ (local) **or** [MongoDB Atlas](https://cloud.mongodb.com) (free tier)

### 2. Install & Configure
```bash
cd backend
npm install

cp .env.example .env
# Edit .env — set MONGODB_URI, JWT_SECRET
```

### 3. Seed the Database
```bash
npm run seed           # seed everything
npm run seed -- --admin   # create admin user only
```

### 4. Start the API
```bash
npm run dev            # development (nodemon)
npm start              # production
```

API runs at: `http://localhost:5000`
Health check: `http://localhost:5000/api/health`

---

## Option B: PostgreSQL

```bash
# Create database
createdb lexbharat

# Run schema
psql -U postgres -d lexbharat -f backend/schema.sql

# Sample data is included in schema.sql
```

---

## API Endpoints

### Judgments
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/judgments` | List with filters: `?court=SC&area=IBC&q=bail&page=1&limit=20` |
| GET | `/api/judgments/featured` | Featured judgments for home page |
| GET | `/api/judgments/acts-index` | Acts citation index `?q=IBC Section 53` |
| GET | `/api/judgments/:id` | Single judgment by ID (e.g. `j101`) |
| POST | `/api/judgments` | Create (editor/admin) |
| PUT | `/api/judgments/:id` | Update (editor/admin) |
| DELETE | `/api/judgments/:id` | Delete (admin) |

### Articles
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/articles` | List `?category=Tax+Law&featured=true&q=PMLA` |
| GET | `/api/articles/:slug` | Single article |
| POST/PUT/DELETE | `/api/articles` | CRUD (editor/admin) |

### Events
| GET | `/api/events` | Upcoming events `?type=webinar&limit=6` |
| GET | `/api/events?past=true` | Past events |

### Deadlines
| GET | `/api/deadlines` | Active deadlines `?category=tax&urgency=urgent` |

### Acts
| GET | `/api/acts` | Act list `?category=Tax&featured=true` |
| GET | `/api/acts/:id` | Single act with sections |

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login → returns JWT |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Current user + bookmarks |
| PUT | `/api/auth/me` | Update profile |
| POST | `/api/auth/newsletter` | Newsletter subscribe |
| POST | `/api/auth/bookmark/judgment/:id` | Toggle bookmark |
| PUT | `/api/auth/watchlist` | Update watch-list |

### Search
| GET | `/api/search?q=PMLA&type=all` | Search all collections |
| GET | `/api/search/autocomplete?q=prop` | Autocomplete suggestions |

---

## Connecting Frontend to Backend

1. Copy `frontend/api.js` into your project alongside `Index.html`
2. Add to `Index.html` before the closing `</body>`:
   ```html
   <script>window.LEXBHARAT_API_URL = 'https://api.lexbharat.com/api';</script>
   <script src="api.js"></script>
   ```
3. Replace calls to `loadSampleData()` with `loadJudgmentsFromAPI()`
4. The existing hardcoded data acts as an automatic fallback if the API is unavailable

---

## Production Deployment

### Backend (Railway / Render / DigitalOcean)
```bash
# Set these environment variables in your hosting dashboard:
NODE_ENV=production
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/lexbharat
JWT_SECRET=your_very_long_random_secret_here
CORS_ORIGIN=https://www.lexbharat.com
PORT=5000
```

### Frontend (any static host — Netlify, Vercel, Cloudflare Pages)
```
Upload Index.html + api.js
Set LEXBHARAT_API_URL to your production API URL
```

### MongoDB Atlas Free Tier Setup
1. Create cluster at cloud.mongodb.com
2. Add database user
3. Whitelist 0.0.0.0/0 (or your server IP)
4. Copy connection string to `MONGODB_URI` in `.env`

---

## Security Notes
- JWT_SECRET must be at least 32 random characters
- Change ADMIN_PASSWORD immediately after seeding
- Enable MongoDB authentication in production
- The API uses Helmet.js, rate limiting, NoSQL injection protection, and input sanitisation out of the box
- All passwords are bcrypt-hashed (salt rounds: 12)

## Data Pipeline

LexBharat uses the IndianKanoon API as the primary data source for judgments to ensure 100% authentic data coverage across the Supreme Court, all 25 High Courts, and major tribunals.

The data pipeline runs automatically via a background cron job scheduled every 6 hours. It fetches the latest 10 judgments per court, checks for duplicates using `ik_docid`, and stores them locally.

**Requirements:**
- Make sure `IK_API_TOKEN` is set in your `.env` file.

**Manual execution:**
You can manually trigger the fetcher from the root directory:
```bash
node -e "require('./services/aggregator').fetchAndSummarizeNews()"
```
