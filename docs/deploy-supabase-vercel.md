# QuizMocha'yı yayına alma: Supabase + Render + Vercel + quizmocha.com.tr

Bu kılavuz, projeyi üç parçaya bölerek kurar:

```
quizmocha.com.tr        → Vercel        (Next.js arayüzü + üyelik ekranları)
Go API service URL      → Render        (Go oyun sunucusu, WebSocket, oda durumu)
Supabase                → Üyelik, profil, quiz kütüphanesi ve oyun geçmişi
```

Neden iki ayrı sunucu? Oyun sunucusu (Go) odaları bellekte tutar ve uzun ömürlü
WebSocket bağlantılarına ihtiyaç duyar; Vercel'in sunucusuz fonksiyonları buna
uygun değildir. Bu yüzden arayüz Vercel'de, Go sunucusu Render Web Service'te
durur. Supabase ise üyelik, quiz kütüphanesi ve kayıtlı ilerleme verilerini
tutar.

Hesap açmak isteğe bağlıdır: Supabase anahtarları boş bırakılırsa oyun misafir
olarak eskisi gibi çalışmaya devam eder.

---

## 1) Supabase kurulumu

1. [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**.
   - İsim: `quizmocha`
   - Bölge: Türkiye'ye yakın olması için **Frankfurt (eu-central-1)** iyi bir seçim.
   - Veritabanı şifresini kaydet.
2. Proje açılınca **SQL Editor → New query** bölümüne gel ve projedeki
   [`supabase/migrations/0001_profiles_and_results.sql`](../supabase/migrations/0001_profiles_and_results.sql)
   dosyasının tamamını kopyalayıp **Run** ile çalıştır. Bu komut:
   - `profiles` tablosunu (kullanıcı adı + avatar) ve büyük/küçük harf
     duyarsız benzersizlik kuralını,
   - yeni kullanıcı kaydolunca profili otomatik açan `on_auth_user_created`
     tetikleyicisini,
   - `game_results` tablosunu (biten oyunlar: oda kodu, puan, soru sayısı, tarih),
   - tüm tablolarda satır düzeyi güvenliği (RLS) politikalarını kurar.
   Komut tekrar çalıştırılabilir; yanlışlıkla iki kez çalıştırmak zarar vermez.
   Ardından aynı yöntemle
   [`supabase/migrations/0002_delete_own_account.sql`](../supabase/migrations/0002_delete_own_account.sql)
   dosyasını da çalıştırın. Bu dosya, oyuncunun **Hesabım** sayfasından kendi
   hesabını silebilmesi için `delete_own_account()` fonksiyonunu ekler (silinen
   hesabın profili ve oyun geçmişi de otomatik silinir).
   Ardından sırasıyla
   [`supabase/migrations/0003_top100.sql`](../supabase/migrations/0003_top100.sql),
   [`supabase/migrations/0004_top100_stats_and_reports.sql`](../supabase/migrations/0004_top100_stats_and_reports.sql)
   ve
   [`supabase/migrations/0005_top100_total_points_ranking.sql`](../supabase/migrations/0005_top100_total_points_ranking.sql)
   dosyalarını çalıştırın. Bunlar `/top100` sayfasının okuduğu herkese açık
   `top_scores` görünümünü, oyun istatistiklerini ve kayıtlı destek bildirimlerini
   oluşturur. `0005` sıralamayı oyuncunun tüm kayıtlı oyunlarındaki toplam
   puanına göre yapar (eşitlikte en yüksek tek oyun puanı belirleyicidir; yalnızca
   kullanıcı adı, avatar, puanlar, soru sayısı ve tarih görünür, e-posta veya
   kullanıcı kimliği görünmez).
   Son olarak
   [`0006_public_quiz_library_and_solo.sql`](../supabase/migrations/0006_public_quiz_library_and_solo.sql)
   dosyasını çalıştırın. Bu ek migration herkese açık quizleri, moderasyon
   durumunu, beğeni ve oynanma sayılarını, tek kişilik oyun sonuçlarını ve
   haftalık/aylık liderlik görünümlerini ekler. Migration tekrar çalıştırılabilir;
   mevcut quizleri veya oyun kayıtlarını silmez.
3. **Project Settings → API** (veya **Connect**):
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` / `public` anahtarı → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` anahtarını **asla** web istemcisine koymayın; gerekirse
     yalnızca sunucu tarafında ayrı bir ortam değişkeni olarak tutun.
4. **Authentication → URL Configuration**:
   - **Site URL:** `https://www.quizmocha.com.tr`
   - **Redirect URLs:** aşağıdakileri ekleyin:
     - `https://www.quizmocha.com.tr/auth/callback`
     - `https://www.quizmocha.com.tr/auth/callback` (www kullanacaksanız)
     - `http://localhost:3000/auth/callback` (yerel geliştirme için)
   Kayıt doğrulama, şifre sıfırlama ve sihirli bağlantıların hepsi
   `/auth/callback` adresine döner; ek bir adres eklemeniz gerekmez.
5. **Authentication → Providers → Email**: etkin olduğundan emin olun.
   - Hemen test etmek için **Confirm email** kapatılabilir; o zaman kayıt olan
     kullanıcı direkt giriş yapar.
   - Canlıda açık bırakın. Varsayılan Supabase e-postası saatte birkaç
     gönderimle sınırlıdır; düzgün teslim için **Authentication → SMTP**
     ayarlarından kendi SMTP servisinizi (Resend, Postmark, SES vb.) bağlayın.
6. Yerelde denemek için `web/.env.local` dosyanızı doldurun:

   ```env
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   NEXT_PUBLIC_API_BASE=http://localhost:8080
   NEXT_PUBLIC_SUPABASE_URL=https://<proje-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-anahtari>
   # İsteğe bağlı: Hata Bildir sayfasının gösterdiği adres (varsayılan destek@quizmocha.com.tr)
   NEXT_PUBLIC_SUPPORT_EMAIL=destek@quizmocha.com.tr
   ```

   `web/.env.local.example` dosyası bu değişkenleri hazır içerir. Değişkenleri
   değiştirdikten sonra `npm run dev` / `baslat.cmd` yeniden başlatılmalıdır.
7. SQL'i çalıştırmadan önce açılmış kullanıcılar varsa profilleri tamamlayın:

   ```sql
   insert into public.profiles (id, username, avatar)
   select
     u.id,
     coalesce(nullif(u.raw_user_meta_data ->> 'username', ''), split_part(u.email, '@', 1)),
     coalesce(nullif(u.raw_user_meta_data ->> 'avatar', ''), '🙂|#E9B44C')
   from auth.users u
   left join public.profiles p on p.id = u.id
   where p.id is null;
   ```

### Yerel test
1. `baslat.cmd` ile oyunu açın (veya iki terminal: `go run ./cmd/quizle` ve
   `npm run dev`).
2. `http://localhost:3000/register` → kullanıcı adı, e-posta, şifre ile kayıt.
   - Confirm email kapalıysa doğrudan **Hesabım** sayfasına gider.
   - Açıksa "e-postana bağlantı gönderdik" mesajı görünür; e-postadaki
     bağlantı `http://localhost:3000/auth/callback` üzerinden girişi tamamlar.
3. Ana sayfada sağ üstte kullanıcı adı + avatar çıkar; isim ve avatar oyun
   formuna otomatik dolar.
4. Bir oyunu bitirin → **Hesabım** sayfasında oyun, en yüksek puan ve toplam
   puan istatistikleri ile son oyunlar listelenir.
5. `/top100` sayfasını açın; bitirdiğiniz oyunun kullanıcı adınızla listelendiğini
   görün. Çıkış yaptıktan sonra da liste herkese açık görünmeye devam eder.
6. Girişte **Beni hatırla** işaretini kaldırıp giriş yapın: oturum yalnızca o
   sekmede geçerli olur (sekme kapanınca / yeni tarayıcı oturumunda düşer).
   Kayıt formu, Kullanım Şartları ve Veri Politikası kabul edilmeden gönderilemez.
7. Altbilgideki bağlantıları gezin: `/rules`, `/top100`, `/terms`, `/cookies`,
   `/privacy` (Veri Politikası) ve `/report` (Hata Bildir — formu doldurup
   e-posta uygulamasında açabilir veya panoya kopyalayabilirsiniz).

### Güvenlik notları
- `NEXT_PUBLIC_*` değerleri tarayıcıya gömülür; `anon` anahtarı bunun için
  tasarlanmıştır. Asıl koruma tablolardaki RLS politikalarıdır.
- Profiller (kullanıcı adı + avatar) herkese açık okunabilir; e-posta yalnızca
  giriş yapmış kullanıcının kendisine gösterilir (`auth.users` tablosu istemciye
  kapalıdır).
- Oyun sonuçları v1'de tarayıcıdan yazılır ve RLS yalnızca kullanıcının kendi
  `user_id` satırına yazmasına izin verir. Puan manipülasyonuna karşı tam
  güvenlik gerekiyorsa sonuçların Go sunucusundan `service_role` ile
  yazılması gerekir; bu, sunucuya Supabase bağlantısı eklemeyi gerektirir.

---

## 2) Go oyun sunucusunu Render'da çalıştırma

`server/Dockerfile` Render Web Service için hazırdır. Bu depo zaten bağlı bir
Render servisi kullanıyorsa yeni servis oluşturmayın; mevcut servisin Git
bağlantısını ve ayarlarını koruyun.

1. Render Dashboard'da servisin GitHub deposunu ve deploy dalını (`main`)
   doğrulayın. Monorepo servisi için **Root Directory** `server`, runtime
   **Docker**, **Dockerfile Path** `Dockerfile` olmalı.
2. Servisin **Auto-Deploy** ayarını `On Commit` yapın. Render, bağlı dala gelen
   commit'leri otomatik deploy eder. Web Service WebSocket bağlantılarını
   destekler; Go sunucusu Render'ın `PORT` değişkenini dinler.
3. Render Dashboard'daki servisin verdiği `https://<servis-adı>.onrender.com`
   adresini not edin ve kök yanıtını kontrol edin:

   ```powershell
   Invoke-WebRequest https://<servis-adı>.onrender.com/
   # Çıktı: QuizMocha API
   ```

4. İsterseniz Render servis ayarlarından özel API alan adı ekleyin. DNS hedefini
   Render Dashboard'ın gösterdiği değerden alın; `api.quizmocha.com.tr` gibi
   bir adresi Vercel'de `NEXT_PUBLIC_API_BASE` olarak kullanabilirsiniz.

Render'ın ücretsiz Web Service planı 15 dakika etkinlik olmayınca uykuya geçer.
Oda durumu sunucu belleğinde yaşadığı için canlı oyunlarda hizmet planının uyku
ve yeniden başlatma davranışını kontrol edin.

Not: Sunucudaki CORS ayarı (`Access-Control-Allow-Origin: *`) hem yerelden hem
`https://www.quizmocha.com.tr` üzerinden çağrıya izin verir; ek ayar gerekmez.

---

## 3) Arayüzü Vercel'e koyma

1. Projeyi GitHub'a push edin (özel depo olabilir).
2. [vercel.com/new](https://vercel.com/new) → depoyu içe aktarın.
   - **Root Directory:** `web`
   - **Framework Preset:** Next.js (otomatik algılanır)
   - Build komutu ve çıktı dizini varsayılan kalsın.
3. **Environment Variables** (Production ve Preview için) ekleyin:

   | Değişken | Değer |
   | --- | --- |
   | `NEXT_PUBLIC_SITE_URL` | `https://www.quizmocha.com.tr` |
   | `NEXT_PUBLIC_API_BASE` | Render Dashboard'daki servis URL'si; ör. `https://<servis-adı>.onrender.com` |
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://<proje-ref>.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase `anon` anahtarı |
   | `NEXT_PUBLIC_SUPPORT_EMAIL` | İsteğe bağlı: `/report` sayfasında görünen adres (boşsa `destek@quizmocha.com.tr`) |

   `NEXT_PUBLIC_*` değişkenleri **build sırasında** pakete gömülür; bir değeri
   değiştirdikten sonra mutlaka yeniden deploy edin (Deployments → Redeploy).
4. **Deploy**'a basın. İlk deploy sonunda `xxxx.vercel.app` adresi verilir;
   önce bu adres üzerinden giriş/kayıt ve oda oluşturmayı test edebilirsiniz.
   Bunun için Supabase Redirect URLs listesine geçici olarak
   `https://xxxx.vercel.app/auth/callback` eklemeyi unutmayın.
5. CLI ile alternatif:

   ```powershell
   cd web
   npx vercel link
   npx vercel --prod
   ```

   Ortam değişkenlerini yine Vercel panelinden (veya `npx vercel env add`) ekleyin.

---

## 4) `quizmocha.com.tr` alan adını bağlama

Alan adını herhangi bir kayıt firmasından (Cloudflare, Namecheap, GoDaddy vb.)
alın. En kolay yöntem DNS'i Vercel'e devretmektir.

### A) Vercel DNS kullanmak (önerilen)
1. Vercel → proje → **Settings → Domains** → `quizmocha.com.tr` ve
   `www.quizmocha.com.tr` ekleyin. `www`'yi ana adrese yönlendirme seçeneğini
   işaretleyebilirsiniz.
2. Kayıt firmanızın panelinde nameserver'ları şu ikisiyle değiştirin:
   - `ns1.vercel-dns.com`
   - `ns2.vercel-dns.com`
3. DNS yayılınca Vercel SSL sertifikasını otomatik olarak düzenler.

### B) Kendi DNS'inizi kullanmak
Kayıt firmanızın DNS panelinde şu kayıtları oluşturun:

| Tür | Ad | Değer |
| --- | --- | --- |
| A | `@` (kök alan adı) | `76.76.21.21` |
| CNAME | `www` | `cname.vercel-dns.com` |

Vercel panelindeki **Domains** ekranı, kök alan adı için güncel A kaydı
değerini gösterir. API özel alan adını Render Dashboard'da ekleyip orada
gösterilen DNS kayıtlarını kullanın; özel alan adı kullanmıyorsanız Render'ın
`onrender.com` servis URL'si yeterlidir. DNS yayılımı ve TLS durumunu ilgili
panellerden doğrulayın.

### Son adımlar
1. Supabase → **Authentication → URL Configuration**:
   - Site URL: `https://www.quizmocha.com.tr`
   - Redirect URLs: `https://www.quizmocha.com.tr/auth/callback`,
     `https://www.quizmocha.com.tr/auth/callback`.
2. Vercel'deki `NEXT_PUBLIC_SITE_URL` değeri `https://www.quizmocha.com.tr`,
   `NEXT_PUBLIC_API_BASE` değeri Render servis URL'si olmalı → yeniden deploy
   edin.
3. Vercel → Domains ekranında her iki alan adının da "Valid Configuration"
   ve SSL'in etkin olduğunu doğrulayın.

---

## 5) Yayın sonrası kontrol listesi

- [ ] `https://www.quizmocha.com.tr` açılıyor, ana sayfa ve oda oluşturma çalışıyor.
- [ ] Vercel'deki `NEXT_PUBLIC_API_BASE` kök adresi `QuizMocha API` döndürüyor.
- [ ] Misafir olarak oda kur, iki cihazdan katıl, oyunu başlat, bir tur oyna.
- [ ] Süre dolunca önce doğru/yanlış şık renkleniyor, ardından puan durumu
      geliyor.
- [ ] `/register` ile hesap aç; e-posta doğrulama bağlantısı `quizmocha.com.tr`
      adresine dönüyor.
- [ ] Girişten sonra ana sayfada kullanıcı adı görünüyor; isim/avatar otomatik
      dolu.
- [ ] Bir oyunu bitir; **Hesabım** sayfasında puan ve oyun geçmişi görünüyor.
- [ ] Şifremi unuttum akışı: `/forgot-password` → e-postadaki bağlantı → yeni
      şifre belirleme → yeni şifreyle giriş.
- [ ] Davet linki (`/join/KOD`) telefonda açılıyor; isim/avatar seçilip odaya
      giriliyor. Oda ekranındaki "Davet et" telefonun paylaşım menüsünü açıyor.
- [ ] Oyun ekranındaki hoparlör düğmesi sesi kapatıp açıyor; tercih sayfa
      yenilendikten sonra korunuyor.
- [ ] `/top100` sayfası oyuncuları kayıtlı oyunlardaki toplam puana göre
      sıralıyor (Supabase'de `0003`, `0004` ve `0005` SQL dosyaları çalıştırıldı);
      giriş yapmadan da açılıyor.
- [ ] `/quizzes` ve kategori sayfaları yerleşik quizleri gösteriyor; `0006`
      migration uygulandıktan sonra herkese açık topluluk quizleri listeleniyor,
      sahipleri Test Atölyesi'nden bulut kayıtlarını düzenleyebiliyor.
- [ ] Bir topluluk quizi `/play/{id}` sayfasından başlatılıp tamamlanabiliyor;
      profil ve dönemsel liderlik verileri `0006` tablolarından okunuyor.
- [ ] Kayıt formu Kullanım Şartları + Veri Politikası onayı olmadan gönderilmiyor;
      girişte "Beni hatırla" açıkken oturum tarayıcı yeniden açılınca korunuyor,
      kapalıyken yalnızca o sekmede kalıyor.
- [ ] `/rules`, `/top100`, `/terms`, `/cookies`, `/privacy` (Veri Politikası) ve
      `/report` sayfaları TR/EN açılıyor; ana sayfa ve giriş ekranı altbilgisindeki
      bağlantılar çalışıyor (Yarışmaya Başla → `/#masa-kur`).
- [ ] `/report` formu doldurulup "E-posta uygulamasında aç" ve "Panoya kopyala"
      ile deneniyor; `destek@quizmocha.com.tr` (veya `NEXT_PUBLIC_SUPPORT_EMAIL`)
      adresine posta gerçekten ulaşıyor (alan adı e-posta yönlendirmesi kuruldu).
- [ ] Hesabım → "Hesabımı sil" onayı sonrası hesap, profil ve oyun geçmişi
      siliniyor; aynı e-posta ile tekrar giriş yapılamıyor.
- [ ] Çıkış yapınca misafir moduna dönülüyor.
- [ ] `www.quizmocha.com.tr` ana adrese yönleniyor, kilit simgesi (HTTPS) sağlam.

## Sık sorunlar

| Belirti | Olası neden / çözüm |
| --- | --- |
| Girişte "Bir şeyler ters gitti" | `NEXT_PUBLIC_SUPABASE_URL` yanlış ya da `.env.local` sonrası sunucu yeniden başlatılmadı. |
| Kayıt olunuyor ama profil boş / "Profil bilgisi yüklenemedi" | SQL migration çalıştırılmadı ya da tetikleyici oluşmadı; SQL Editor'de `0001_profiles_and_results.sql` dosyasını çalıştırın. |
| "Hesabımı sil" hata veriyor | `0002_delete_own_account.sql` dosyası çalıştırılmamış olabilir; SQL Editor'de bir kez çalıştırın. |
| `/top100` "yüklenemedi" diyor veya liste boş kalıyor | `0003`–`0005` SQL dosyaları çalıştırılmamış ya da henüz kayıtlı (girişliyken bitirilmiş) bir oyun yok. SQL'i çalıştırıp bir oyunu hesap açıkken bitirin; Supabase'de RLS'in `top_scores` görünümüne izin verdiğinden emin olun. Sıralama hâlâ tek oyun puanına göre çıkıyorsa `0005_top100_total_points_ranking.sql` dosyasını çalıştırın. |
| Topluluk quizleri görünmüyor veya bulut kayıt hatası alıyorum | `0006_public_quiz_library_and_solo.sql` dosyasını Supabase SQL Editor'de çalıştırın. Quizler herkese açılmadan önce moderasyon onayı bekler; sahibinin kendi quizini onaylaması mümkün değildir. |
| Hata Bildir e-postası kimseye ulaşmıyor | `destek@quizmocha.com.tr` adresi için gerçek bir gelen kutusu/yönlendirme kurun veya Vercel'de `NEXT_PUBLIC_SUPPORT_EMAIL` değişkenini kullandığınız adresle değiştirip yeniden deploy edin. |
| Doğrulama e-postası gelmiyor | Supabase'in varsayılan e-posta servisi sınırlı; Authentication → SMTP ile kendi servisinizi bağlayın veya test için Confirm email'i kapatın. |
| E-posta bağlantısı `localhost`'a gidiyor | Supabase Site URL / Redirect URLs hâlâ yerel adresi gösteriyor. Canlı adresleri ekleyin. |
| Vercel'de değişken değişti ama site eski | `NEXT_PUBLIC_*` değerleri build anında gömülür; yeniden deploy edin. |
| Oda oluşturma/katılmada bağlantı hatası | `NEXT_PUBLIC_API_BASE` yanlış, Render servisi uyuyor veya TLS/DNS henüz hazır değil. Render URL'sinin kökünü test edin; `http://` yerine `https://` kullanın, istemci WebSocket adresini `wss://`'ye çevirir. |
| WebSocket hemen kopuyor | Render servisi yeniden başlatılmış/uyumuş olabilir. Render olay ve loglarını, servis planını, deploy durumunu ve WebSocket endpoint'ini kontrol edin; oda durumu sunucu belleğinde tutulur. |
