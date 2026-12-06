# ObserveX — Free-Tier Capacity & Metrics Summary

**Deployment Stack:**
- **Frontend:** Vercel (Hobby Free)
- **Backend + Consumer:** Render (Free Web Service)
- **Raw Logs & Metadata DB:** MongoDB Atlas (M0 Free)
- **Aggregated Metrics DB:** Neon PostgreSQL (Free)
- **Message Queue:** CloudAMQP RabbitMQ (Little Lemur Free)

---

## 1. Overall System Limits

| Metric | Max Capacity (Current Setup) | Primary Bottleneck |
| :--- | :--- | :--- |
| **API Hits / Month** | **~350,000 – 500,000 hits/month** (~12,000 – 16,000/day) | CloudAMQP 1M message ops/month (2 ops per hit) & Atlas 512 MB storage |
| **API Hit Speed (Per Client IP)** | **100 hits/min** (~1.67 req/sec) | `RATE_LIMIT_WINDOW_MS=60000` & `RATE_LIMIT_MAX_REQUESTS=100` in `server/.env.production` |
| **API Hit Speed (Without Rate Limit)** | **~25 hits/sec sustained** | MongoDB Atlas M0 (~100 CRUD ops/sec; each hit runs 4 MongoDB ops) + Render `0.1 vCPU` |
| **Concurrent Dashboard Users** | **~20 – 50 active users** at once | 30s auto-polling (`2–4` Mongo reads + `4` PG queries/poll) on Render `0.1 vCPU` |
| **Concurrent Logins** | **~1 – 3 logins/sec** | `bcryptjs` CPU hashing on Render `0.1 vCPU` |
| **Idle Wake-Up Delay** | **30 – 60 seconds** | Render sleeps after 15 min idle; Neon sleeps after 5 min idle |

---

## 2. Provider-by-Provider Free Tier Limits

| Service | Free Plan Quotas | Impact on ObserveX |
| :--- | :--- | :--- |
| **CloudAMQP (Little Lemur)** | • **1,000,000** messages/month<br>• **20** max connections<br>• **10,000** max queued messages<br>• **100** max queues | Each API hit = 1 publish + 1 consume (**2 message ops**), capping total throughput at **500,000 hits/month**. Throttles/blocks when exceeded. |
| **MongoDB Atlas (M0)** | • **512 MB** storage (data + indexes)<br>• **~100** CRUD ops/sec<br>• **500** max connections | `api_hits` stores raw hit docs + **8 indexes** (~1–1.5 KB/hit). Hits 512 MB at **~350k–500k stored hits** (30-day TTL). Writes fail once full. |
| **Neon PostgreSQL (Free)** | • **1 GB** storage<br>• **100 CU-hours/month** compute<br>• **5 GB/month** egress<br>• Suspends after **5 min** idle | `1 GB` stores millions of hourly summary rows, **but 100 CU-hours/month** can run out in **~8–16 days** if dashboards stay open 24/7 (30s polling prevents auto-sleep). |
| **Render (Free Web Service)** | • **512 MB** RAM, **0.1 vCPU**<br>• **5 GB/month** bandwidth<br>• **750** instance hours/month<br>• Sleeps after **15 min** idle | Runs both Express API & RabbitMQ consumer in one process (`START_CONSUMER` is not `false`). First request after 15 min idle hits a **30–60s cold start**. |
| **Vercel (Hobby)** | • **100 GB/month** bandwidth<br>• **1,000,000** CDN/edge requests/month<br>• Non-commercial use only | Ample headroom for serving the React PWA frontend. |

---

## 3. Per-Request Database Load

| Action | MongoDB Ops | PostgreSQL Ops | Notes |
| :--- | :---: | :---: | :--- |
| **`POST /api/hit` (Ingest + Consumer)** | **4** (3 reads, 1 write) | **1** (upsert) | 2 reads on API key validation + 1 client check + 1 `ApiHit` insert + 1 `endpoint_metrics` upsert |
| **`GET /api/analytics/dashboard`** | **2 – 4** reads | **4** parallel queries | Auto-polls every **30s** per open tab; 5 concurrent polls use all **20** `pg.Pool` connections |
| **`POST /api/auth/login`** | **1** read + **1** write | **0** | Plus `bcryptjs` compare & async login email via SMTP |

---

## 4. Recommended Free Quick Wins (No Paid Upgrades)

1. **Cache API key lookups in memory (60s TTL):** Cuts MongoDB Atlas load in half during ingestion (**~25 -> ~50+ hits/sec**).
2. **Increase dashboard polling interval (`30s` -> `60s–120s`) & pause when tab is hidden:** Saves Neon CU-hours, reduces Render bandwidth/CPU, and supports **2–4x more concurrent dashboard users**.
3. **Adjust `RATE_LIMIT_MAX_REQUESTS` in `server/.env.production`:** Currently limits any single client server IP to **100 hits/min** (~1.67 req/sec).
