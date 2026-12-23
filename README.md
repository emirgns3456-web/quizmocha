# QuizMocha

Real-time multiplayer trivia game. Friends join a room with a code, answer four-choice questions against the clock, and score points for speed and streaks. Turkish and English UI, 2 to 20 players. Guest play needs no account; optional email accounts (Supabase) save your username, avatar and finished-game history.

**Live:** https://www.quizmocha.com.tr (Go API hosted on Render and configured in Vercel through `NEXT_PUBLIC_API_BASE`). The app is branded **QuizMocha**; `/` on the apex domain redirects to `www`.

*Türkçe açıklama aşağıda.*

## Engineering highlights

- **One goroutine per room (actor pattern).** Every state change for a room goes through a single goroutine, so the game state itself needs no locks.
- **Server-authoritative timing.** The server owns the countdown and never sends the correct answer — or even whether your own pick was right — until every player has answered or the timer runs out. Everyone sees the reveal together, and a client cannot cheat by reading network traffic.
- **Host-controlled room.** The room creator gets a secret host token; only that browser can start the game or launch a rematch.
- **Reconnects keep progress.** A reconnect token maps a returning WebSocket back to the same player, so a dropped connection costs neither score nor streak.
- **Answer reveal in two beats.** When everyone has answered or the clock runs out, the question stays up with the correct option (and the player's own pick) coloured in, then the scoreboard slides in — so the result is actually seen before the ranking.
- **Optional accounts.** Sign-up/login runs on Supabase Auth (email + password, cookie-backed sessions via `@supabase/ssr`). A profile row (username + avatar) is created by a Postgres trigger, and finished games are saved to `game_results`. Password reset uses Supabase's recovery link through `/auth/callback`; deleting an account calls a `security definer` RPC so a player can only remove their own auth row (profile and history cascade). Sign-up asks for the Terms of Use and Data Policy to be accepted, and login offers "Beni hatırla" (on by default; turning it off keeps the session tab-only through a small preference marker). Without Supabase env vars the whole app still works in guest mode.
- **Share and play comfortably.** Rooms have a `/join/CODE` invite landing page; the room's "Davet et" button uses the native share sheet where available (clipboard fallback). A speaker toggle in the room header mutes game sounds and remembers the choice. A masthead footer and the auth shell link a full set of public pages in TR/EN: `/rules` (Rules & FAQ), `/top100` (public Top 100 backed by a read-only `top_scores` view), `/terms`, `/cookies`, `/privacy` (Data Policy) and `/report` (Report a Problem, opens a pre-filled e-mail or copies the report to the clipboard — works without any backend).
- **Host-only controls.** Only the room creator's browser (which holds a secret host token) can start the game or a rematch.
- **Pure, deterministic game engine.** `internal/game` knows nothing about networking or storage: the input is a command plus a timestamp, the output is the new state plus the events to broadcast. All game logic is tested with a fake clock.
- **Every question cites a source.** A validator runs in CI over the whole bank (4,933 questions, 567 of them in both languages) and fails the build on a missing source, a duplicate id, or malformed choices.
- **Abuse limits.** Room creation is rate-limited per IP, and WebSocket messages have a size cap.

## Architecture

```
server/   Go: WebSocket hub + pure game engine (internal/game), in-memory state
web/      Next.js 16 (App Router) + TypeScript + Tailwind CSS + Supabase auth
supabase/ SQL migrations for profiles, RLS, game history, account deletion and the public Top 100 view
```

The question bank is stored as JSON files (`server/data/questions`). Rooms and live game state stay in memory on the Go server. Profiles, finished-game history, the Top 100, cloud-published quizzes and signed-in solo results live in Supabase. Guest multiplayer, built-in solo games and local quiz drafts still work without a database connection.

## Development

Copy `web/.env.local.example` to `web/.env.local` and fill in the values you need:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public site URL (`http://localhost:3000` locally, `https://www.quizmocha.com.tr` in production) |
| `NEXT_PUBLIC_API_BASE` | Go game server (`http://localhost:8080` locally; the Render service URL in production) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL (leave empty for guest-only mode) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/public key |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Optional inbox shown on `/report` (default `destek@quizmocha.com.tr`) |

Accounts and cloud features need the SQL in `supabase/migrations/0001_profiles_and_results.sql` (profiles, RLS and game history), `supabase/migrations/0002_delete_own_account.sql` (account deletion), `supabase/migrations/0003_top100.sql` (public `top_scores` view), `supabase/migrations/0004_top100_stats_and_reports.sql` (game stats and support reports), `supabase/migrations/0005_top100_total_points_ranking.sql` (total-points ranking) and `supabase/migrations/0006_public_quiz_library_and_solo.sql` (public quiz library, moderation, likes, play counts, solo results and weekly/monthly leaderboards) run once in the Supabase SQL Editor, in order. Full setup and deployment steps: [`docs/deploy-supabase-vercel.md`](docs/deploy-supabase-vercel.md).

**Windows, one click:** double-click `baslat.cmd` in the project root. It opens two small console windows (API on `:8080`, web on `:3000`), installs web dependencies on first run, and opens `http://localhost:3000` in your browser once it is ready. Close both windows to stop.

**Manual:**

```bash
# Backend
cd server
go test -race ./...
go run ./cmd/quizle

# Frontend (in a second terminal)
cd web
npm install
npm run dev
```

CI (GitHub Actions) runs `go vet`, a `gofmt` check, `go test -race ./...`, and the question-bank validator on every push.

## Deployment

- Backend: Render Web Service using `server/` as the root directory and `Dockerfile` as the Dockerfile; keep WebSocket connections enabled because rooms live in memory
- Frontend: Vercel with root directory `web`; set `NEXT_PUBLIC_API_BASE` to the Render service URL, plus the Supabase URL/key, `NEXT_PUBLIC_SITE_URL=https://www.quizmocha.com.tr` and optionally `NEXT_PUBLIC_SUPPORT_EMAIL` for the `/report` inbox
- Deployment: push to the connected `main` branch to trigger the Render and Vercel Git deployments; confirm auto-deploy is enabled in each service
- Domain: point `quizmocha.com.tr` and `www` at Vercel; use the Render service URL (or a Render custom domain) for `NEXT_PUBLIC_API_BASE`; add `https://www.quizmocha.com.tr/auth/callback` to Supabase Auth redirect URLs; set up a real inbox/forwarder for `destek@quizmocha.com.tr` (or whatever you put in `NEXT_PUBLIC_SUPPORT_EMAIL`)
- Step-by-step Turkish guide: [`docs/deploy-supabase-vercel.md`](docs/deploy-supabase-vercel.md)

---

## Türkçe

Çok oyunculu, gerçek zamanlı bilgi yarışması. Oda kodu ile arkadaşlarınla katıl, 4 şıklı sorulara hızlı ve doğru cevap ver, puan topla. Türkçe ve İngilizce arayüz, 2–20 oyuncu, misafir olarak oynamak için kayıt gerekmez. İsteğe bağlı e-posta hesabı (Supabase) kullanıcı adını, avatarını ve biten oyunların geçmişini kaydeder.

**Canlı:** https://www.quizmocha.com.tr (Go API: Render; Vercel `NEXT_PUBLIC_API_BASE`)

### Bilgisayarında açma (Windows)

1. Proje klasöründeki **`baslat.cmd`** dosyasına çift tıkla.
2. İki küçük siyah pencere açılır: biri oyun sunucusu (`localhost:8080`), biri arayüz (`localhost:3000`). İlk çalıştırmada gerekli paketler otomatik yüklenir.
3. Birkaç saniye içinde tarayıcın `http://localhost:3000` adresinde açılır. Açılmazsa tarayıcıdan bu adrese git.
4. Oyunu kapatmak için açılan iki pencereyi kapat.

Elle çalıştırmak istersen:

```powershell
# 1. terminal — sunucu
cd server
go run ./cmd/quizle

# 2. terminal — arayüz
cd web
npm install
npm run dev
```

Go ve Node.js (npm) kurulu olmalı.

### Üyelik (Supabase) ve yayın (Vercel + quizmocha.com.tr)

- Yerelde üyelik ve bulut testlerini denemek için `web/.env.local` dosyasına Supabase projenizin `NEXT_PUBLIC_SUPABASE_URL` ve `NEXT_PUBLIC_SUPABASE_ANON_KEY` değerlerini yazın; SQL dosyalarını (`supabase/migrations/0001_profiles_and_results.sql`, hesap silme için `0002_delete_own_account.sql`, Top 100 için `0003_top100.sql`, oyun istatistikleri ve destek bildirimleri için `0004_top100_stats_and_reports.sql`, toplam puan sıralaması için `0005_top100_total_points_ranking.sql`, herkese açık test kütüphanesi ve tek kişilik sonuçlar için `0006_public_quiz_library_and_solo.sql`) sırayla Supabase SQL Editor'de çalıştırın.
- Bu değerler boşsa oyun misafir modunda çalışmaya devam eder; altbilgideki sayfalar (`/rules`, `/top100`, `/terms`, `/cookies`, `/privacy`, `/report`) ve Hata Bildir formu yine de açılır. Hata Bildir sayfasının e-posta adresini değiştirmek için `NEXT_PUBLIC_SUPPORT_EMAIL` kullanabilirsiniz (varsayılan `destek@quizmocha.com.tr`).
- Supabase projesi açma, SQL'i çalıştırma, Go sunucusunu Render'a ve arayüzü Vercel'e koyma, `quizmocha.com.tr` alan adını (DNS + SSL + Supabase yönlendirme adresleri) bağlama adımlarının tamamı: [`docs/deploy-supabase-vercel.md`](docs/deploy-supabase-vercel.md).

### Neden bu proje?

Piyasadaki çok oyunculu bilgi yarışması sitelerinin çoğu ya kalitesiz sorular içeriyor ya da bağlantı koptuğunda oyunu öldürüyor. QuizMocha iki amaçla yazıldı:

1. **Doğru bir ürün:** Her sorunun bir kaynağı var, sunucu doğru cevabı (veya cevabının doğru olup olmadığını) herkes bitirince ya da süre dolunca gönderiyor, odayı yalnızca açan kişi başlatabiliyor, bağlantı kopunca oyuncu kaldığı yerden devam edebiliyor.
2. **Gerçek bir mühendislik problemi:** Oda başına durum makinesi, sunucu-otoriteli senkron zamanlayıcı ve eşzamanlılık, Firebase/Supabase gibi bir BaaS'a yaptırmak yerine elle çözüldü.

### Mimari

`internal/game` paketi ağdan ve veritabanından tamamen izole, saf bir Go paketidir: girdi komut + zaman damgası, çıktı yeni durum + yayılacak event listesi. Bu sayede tüm oyun mantığı sahte saatle deterministik olarak test edilir. Tasarım kararlarının gerekçesi: [`docs/superpowers/specs/2026-08-04-quizle-design.md`](docs/superpowers/specs/2026-08-04-quizle-design.md)
"# quizmocha" 
