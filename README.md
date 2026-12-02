# RollCall – Student Attendance App

React (Vite) frontend · Node.js/Express backend · MySQL database · separate `.env` for each tier.

```
attendance-app/
├── backend/    Express API, JWT auth, MySQL (mysql2)   → backend/.env
└── frontend/   React app (Vite)                         → frontend/.env
```

**Features:** sign-in (admin / teacher roles) · classes · students · one-tap daily register (Present / Late / Absent) · re-edit any day · per-student attendance % by date range · CSV export · dashboard with students below the threshold.

## 1. Run locally (Ubuntu)

```bash
# MySQL
sudo apt install -y mysql-server
sudo systemctl enable --now mysql

# Backend
cd backend
npm install
nano .env            # set DB_PASSWORD, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm run setup        # creates the database, tables and the first admin
npm run dev          # http://localhost:5000/api/health

# Frontend (new terminal)
cd frontend
npm install
npm run dev          # http://localhost:5173
```

Sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `backend/.env`. Add teachers under **Teachers**.

## 2. Environment files

**backend/.env**

| Key | Meaning |
|---|---|
| `PORT` | API port (5000) |
| `DB_HOST` `DB_PORT` `DB_USER` `DB_PASSWORD` `DB_NAME` | MySQL connection (RDS endpoint on AWS) |
| `JWT_SECRET` | Long random string: `openssl rand -hex 32` |
| `JWT_EXPIRES_IN` | Session length, e.g. `8h` |
| `CORS_ORIGIN` | Frontend URL(s), comma-separated, no trailing slash |
| `LOW_ATTENDANCE_THRESHOLD` | % below which a student is flagged |
| `ADMIN_NAME` `ADMIN_EMAIL` `ADMIN_PASSWORD` | First admin, created by `npm run setup` |

**frontend/.env**

| Key | Meaning |
|---|---|
| `VITE_API_URL` | Public API URL including `/api`. It is baked in at build time, so rebuild after changing it. |

## 3. Deploy on AWS

**Database – RDS MySQL**
1. RDS → Create database → MySQL 8, `db.t4g.micro` (or Free Tier), set a master password.
2. Security group: allow inbound **3306 only from the backend EC2 security group**. Do not make the DB public.
3. Put the RDS endpoint in `backend/.env` as `DB_HOST`, then run `npm run setup` from the EC2 instance.

**Backend – EC2 (Ubuntu)**
```bash
sudo apt update && sudo apt install -y nginx
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt install -y nodejs
sudo npm i -g pm2

git clone <your-repo> && cd <repo>/backend
npm ci --omit=dev
nano .env                      # RDS endpoint, strong JWT_SECRET, CORS_ORIGIN=https://your-frontend-domain
npm run setup
pm2 start src/server.js --name attendance-api
pm2 save && pm2 startup        # run the command it prints
```
Security group: open 80/443 to the world, 22 only to your IP.

Nginx reverse proxy (`/etc/nginx/sites-available/api`, then enable it and reload nginx):
```nginx
server {
  listen 80;
  server_name api.yourschool.com;
  location / {
    proxy_pass http://127.0.0.1:5000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```
Add HTTPS: `sudo apt install certbot python3-certbot-nginx && sudo certbot --nginx -d api.yourschool.com`.

**Frontend – S3 + CloudFront (or nginx on the same EC2)**
```bash
cd frontend
echo "VITE_API_URL=https://api.yourschool.com/api" > .env
npm ci && npm run build        # output in dist/
aws s3 sync dist/ s3://your-bucket --delete
```
- Put CloudFront in front of the bucket (Origin Access Control, HTTPS via ACM).
- Single-page app routing: set CloudFront custom error responses 403 and 404 → `/index.html` with status 200.
- Then set `CORS_ORIGIN` in `backend/.env` to the CloudFront/custom domain and run `pm2 restart attendance-api`.

## 4. Production checklist
- Change the seeded admin password after first sign-in (or remove `ADMIN_PASSWORD` from `.env` once the admin exists).
- Never commit `.env` files (they are in `.gitignore`).
- Enable automated RDS backups.
- RDS runs in UTC. Dates the app saves come from the browser's local date, so attendance days stay correct for the user.

## API
`POST /api/auth/login` · `GET /api/auth/me` · `GET/POST/DELETE /api/auth/users` (admin)
`GET/POST/DELETE /api/classes` · `GET/POST/PUT/DELETE /api/students`
`GET/POST /api/attendance` · `GET /api/reports/summary` · `GET /api/reports/class/:id` · `GET /api/reports/class/:id/csv`
