export interface BlogSection {
  heading: { tr: string; en: string };
  paragraphs: { tr: string[]; en: string[] };
}

export interface BlogArticle {
  slug: string;
  date: string;
  readingMinutes: number;
  title: { tr: string; en: string };
  excerpt: { tr: string; en: string };
  sections: BlogSection[];
}

export const BLOG_ARTICLES: BlogArticle[] = [
  {
    slug: "quiz-gecesi-nasil-planlanir",
    date: "2026-11-18",
    readingMinutes: 5,
    title: {
      tr: "Evde Quiz Gecesi Nasıl Planlanır?",
      en: "How to Plan a Quiz Night at Home",
    },
    excerpt: {
      tr: "Kalabalığı hazırlamaktan tur düzenine, puan takibinden mola vermeye kadar keyifli bir bilgi yarışması akşamı için pratik bir plan.",
      en: "A practical plan for a fun trivia evening, from preparing the crowd and structuring rounds to keeping score and taking breaks.",
    },
    sections: [
      {
        heading: {
          tr: "Kalabalığı ve takımları önceden netleştir",
          en: "Sort out the crowd and teams in advance",
        },
        paragraphs: {
          tr: [
            "İyi bir quiz gecesi, son dakika organizasyonuyla değil, kaç kişinin geleceğini ve kimin kiminle aynı masada oturacağını önceden bilmekle başlar. 2 ile 20 oyuncuyu tek bir odada buluşturabiliyorsan kalabalığı 2–5 kişilik takımlara bölmek hem rekabeti artırır hem de herkesin konuşmasına alan açar.",
            "Takım isimlerini baştan belirlemek, oyun sırasında isim tartışmalarıyla vakit kaybetmeni önler. Ayrıca bir kişiyi puanları ve tur düzenini takip etmesi için görevlendir; böylece sen de oyunun akışına odaklanabilirsin.",
          ],
          en: [
            "A good quiz night starts with knowing how many people are coming and who will sit together, not with last-minute organising. If your game room supports 2 to 20 players, splitting the group into teams of 2–5 raises the competition and gives everyone room to talk.",
            "Decide team names ahead of time so you are not losing minutes to naming debates mid-game. Also assign one person to track scores and round order so you can focus on keeping the flow moving.",
          ],
        },
      },
      {
        heading: {
          tr: "Tur yapısını çeşitlendir",
          en: "Vary the round structure",
        },
        paragraphs: {
          tr: [
            "Tek tip sorudan oluşan uzun bir liste çabuk yorar. Genel kültür, film, müzik, tarih ve coğrafya gibi farklı kategorileri bir araya getirmek herkesin güçlü olduğu bir tura sahip olmasını sağlar. QuizMocha'nın kategori seçimi ve karışık modu tam olarak bunun için tasarlandı.",
            "Her turun başında kaç soru olduğunu ve süreyi hatırlatmak, oyuncuların ritmini ayarlamasına yardımcı olur. Ara turlarda kısa bir mola vermek de enerjiyi yüksek tutar.",
          ],
          en: [
            "A long list of identical questions gets tiring quickly. Mixing categories such as general knowledge, film, music, history and geography makes sure everyone has a round where they shine. QuizMocha's category picker and mixed mode are built for exactly that.",
            "Announce how many questions are in each round and how much time players have so they can pace themselves. A short break between rounds also keeps the energy high.",
          ],
        },
      },
      {
        heading: {
          tr: "Puanlamayı adil ve görünür tut",
          en: "Keep scoring fair and visible",
        },
        paragraphs: {
          tr: [
            "Hızlı ve doğru cevap vermek ekstra puan kazandırırken yanlış cevap seriyi sıfırlar. Bu yüzden oyunculara puanın nasıl hesaplandığını oyun başında kısaca anlatmak, itirazların önüne geçer. QuizMocha'da puanlama sunucu tarafından hesaplanır; ekranda gördüğünüz skor, sonradan değiştirilemeyen gerçek tur sonucudur.",
            "Sonuçları kaydetmek ve isteyen herkese paylaşmak da akşamın en keyifli kısmıdır. Kazanan takımı tebrik etmek, bir sonraki buluşma için doğal bir davet yaratır.",
          ],
          en: [
            "Answering quickly and correctly earns extra points while a wrong answer resets the streak, so explaining the scoring in one sentence at the start prevents arguments later. QuizMocha calculates scores on the server; the number on screen is the real round result and cannot be edited afterwards.",
            "Saving the results and sharing them with anyone who wants a copy is often the best part of the night. Congratulating the winning team naturally sets up the next get-together.",
          ],
        },
      },
    ],
  },
  {
    slug: "iyi-bilgi-yarismasi-sorusu-nasil-yazilir",
    date: "2026-11-04",
    readingMinutes: 6,
    title: {
      tr: "İyi Bir Bilgi Yarışması Sorusu Nasıl Yazılır?",
      en: "How to Write a Great Trivia Question",
    },
    excerpt: {
      tr: "Tek doğru cevaplı, açık ve adil sorular hazırlamak için ipuçları: çeldiricileri dengelemek, belirsizliği kaldırmak ve doğru zorluk seviyesini seçmek.",
      en: "Tips for writing clear, fair questions with one correct answer: balancing distractors, removing ambiguity and choosing the right difficulty.",
    },
    sections: [
      {
        heading: {
          tr: "Bir soruda tek bir doğru cevap olmalı",
          en: "One question, one correct answer",
        },
        paragraphs: {
          tr: [
            "En sık yapılan hata, aslında birden fazla geçerli cevabı olan bir soru yazmaktır. Örneğin 'En büyük ülke hangisidir?' sorusu yüzölçümüne mi yoksa nüfusa mı baktığınıza göre değişir. Soruyu yazarken hangi ölçütü kastettiğini açıkça belirtmek, tartışmayı daha ilk saniyede bitirir.",
            "Doğru cevabı seçtikten sonra diğer üç seçeneği gerçekten yanlış olduklarından emin olmak için bir kez daha kontrol et. 'Hepsi' veya 'Hiçbiri' gibi seçenekler kısa yoldan yazılmış soruları ele verir; bunları yalnızca gerçekten anlamlıysa kullan.",
          ],
          en: [
            "The most common mistake is writing a question that actually has more than one valid answer. 'Which is the largest country?' depends on whether you mean area or population. State the criterion explicitly and the argument is over before it starts.",
            "After choosing the correct answer, double-check that the other three options are genuinely wrong. Options like 'All of the above' or 'None of the above' give away a rushed question; only use them when they add something real.",
          ],
        },
      },
      {
        heading: {
          tr: "Çeldiricileri makul ama yanlış yap",
          en: "Make distractors plausible but wrong",
        },
        paragraphs: {
          tr: [
            "İyi çeldiriciler, aynı döneme, aynı kategoriye veya benzer bir isme ait olur. Bir film sorusunda yönetmen seçenekleri arasına o dönemin başka bir ünlü yönetmenini koymak, soruyu tahmin edilebilir olmaktan çıkarır. Buna karşılık tamamen alakasız bir seçenek eklemek soruyu kolaylaştırır.",
            "Seçeneklerin uzunluğunu birbirine yakın tutmak da önemlidir. Doğru cevabın diğerlerinden daha uzun veya daha ayrıntılı olması, dikkatli oyunculara ipucu verir.",
          ],
          en: [
            "Good distractors share a period, category or similar style with the right answer. For a film question, putting another well-known director from the same era among the options makes guessing much harder. Adding a completely unrelated option does the opposite and makes the question too easy.",
            "Keep option lengths similar as well. If the correct answer is noticeably longer or more detailed than the rest, observant players get a free hint.",
          ],
        },
      },
      {
        heading: {
          tr: "Zorluk seviyesini test et",
          en: "Test the difficulty",
        },
        paragraphs: {
          tr: [
            "Bir soru size kolay geliyorsa muhtemelen yazarken yanlışlıkla ipucu vermiş olabilirsiniz. Soruyu bir arkadaşınıza okumak ya da iki farklı zorlukta soru yazıp karıştırmak iyi bir denemedir. QuizMocha Studio'da her test için kategori, zorluk ve etiket ekleyebilir, soruları JSON olarak yedekleyip paylaşabilirsiniz.",
            "Herkese açık yayınlamak istediğiniz testler moderasyon incelemesinden geçer. Bu, kütüphanedeki topluluk testlerinin kalitesini korur ve oyuncuların neyle karşılaşacağını bilmesini sağlar.",
          ],
          en: [
            "If a question feels easy to you, you may have accidentally dropped a hint while writing it. Reading it aloud to a friend, or writing two versions at different difficulty levels and mixing them, is a good test. In QuizMocha Studio you can add a category, difficulty and tags to each quiz, and back up or share questions as JSON.",
            "Quizzes you want to publish publicly go through moderation review, which keeps the quality of community quizzes in the library consistent and tells players what to expect.",
          ],
        },
      },
    ],
  },
  {
    slug: "hizli-cevap-ve-seri-puanlama-stratejileri",
    date: "2026-10-21",
    readingMinutes: 4,
    title: {
      tr: "Hız, Seri ve Puan: Oyun Stratejileri",
      en: "Speed, Streaks and Points: Game Strategies",
    },
    excerpt: {
      tr: "Her modda daha yüksek skor için zamanı nasıl kullanacağını, seriyi nasıl koruyacağını ve ne zaman tahmin etmekten kaçınacağını anlatıyoruz.",
      en: "How to use your time, protect your streak and know when not to guess for a higher score in every mode.",
    },
    sections: [
      {
        heading: {
          tr: "Önce soruyu sonuna kadar oku",
          en: "Read the whole question first",
        },
        paragraphs: {
          tr: [
            "Hız bonusu cazip görünse de yanlış cevabın maliyeti çok daha yüksektir: sıfır puan ve sıfırlanan seri. Soruyu sonuna kadar okumak genellikle yarım saniyeden kısa sürer ve 'değildir' gibi olumsuz ifadeleri kaçırmamanızı sağlar.",
            "Emin olduğunuz sorularda hızlı davranın; tereddüt ettiğiniz sorularda önce seçenekleri eleyerek gidin. İki seçenek arasında kaldıysanız yine de cevap vermek genellikle mantıklıdır çünkü boş bırakmak da seriyi bozar.",
          ],
          en: [
            "The speed bonus is tempting, but a wrong answer costs much more: zero points and a reset streak. Reading a question to the end usually takes under half a second and keeps you from missing words like 'not'.",
            "Move quickly on questions you know and eliminate options on the ones you hesitate over. If you are down to two choices, answering is usually still worth it because skipping also breaks your streak.",
          ],
        },
      },
      {
        heading: {
          tr: "Moduna göre ritmini değiştir",
          en: "Change your pace for each mode",
        },
        paragraphs: {
          tr: [
            "Standart turda 10 sorunun her biri için 15 saniyeniz var; bu da rahat düşünmek için yeterli bir süredir. Hızlı turda ise toplam 60 saniye içinde mümkün olduğunca çok soruya doğru cevap vermek gerekir. Burada takılıp kalmak yerine bildiğiniz sorulardan hızlı puan toplamak daha iyi sonuç verir.",
            "Hayatta kalma modunda yanlış cevap turu bitirir. Bu yüzden erken sorularda temkinli, ilerleyen sorularda ise seri çarpanını korumaya odaklı oynayın. Günlük testte herkes aynı soruları gördüğü için kendi rekorunuzu kırmanın en iyi yolu tekrar denemek yerine ilk seferde dikkatli olmaktır.",
          ],
          en: [
            "Standard rounds give you 15 seconds for each of 10 questions, which is enough time to think comfortably. In the speed round you need as many correct answers as possible within 60 seconds in total, so bank quick points on questions you know instead of getting stuck.",
            "In survival mode a single wrong answer ends the run, so play carefully early and focus on protecting the streak multiplier as you go. The daily challenge shows everyone the same questions, so the best way to beat your own record is to be careful on your first attempt rather than retrying.",
          ],
        },
      },
      {
        heading: {
          tr: "XP ve seviye için düzenli oyna",
          en: "Play regularly for XP and levels",
        },
        paragraphs: {
          tr: [
            "Tek kişilik turlar doğru cevap başına XP kazandırır; günlük testi tamamlamak ekstra bonus verir. Çok oyunculu oyunlarda topladığınız puanlar da hesabınızdaki ilerlemeye katkı sağlar. Hesabınıza giriş yaptığınızda sonuçlar buluta kaydedilir ve farklı cihazlarda aynı ilerlemeyi görürsünüz.",
            "Günlük seriyi sürdürmek için her gün bir kez günlük testi çözmek yeterlidir. Seri, en iyi seri ve favori kategori bilgileriniz hesap sayfanızda gerçek sonuçlarınızdan hesaplanır.",
          ],
          en: [
            "Solo rounds award XP per correct answer and completing the daily challenge gives an extra bonus. Points you collect in multiplayer games also contribute to your account progress. When you sign in, results are saved to the cloud so you see the same progress across devices.",
            "To keep a daily streak alive you only need to complete the daily challenge once a day. Your current streak, best streak and favourite category are derived on your account page from your real results.",
          ],
        },
      },
    ],
  },
  {
    slug: "online-bilgi-yarismasi-teknik-kontrol-listesi",
    date: "2026-10-07",
    readingMinutes: 4,
    title: {
      tr: "Online Bilgi Yarışması İçin Teknik Kontrol Listesi",
      en: "A Tech Checklist for Online Trivia Night",
    },
    excerpt: {
      tr: "Oyun gecesinden önce bağlantı, ses, ekran paylaşımı ve davet bağlantıları için hızlı bir kontrol listesi.",
      en: "A quick pre-game checklist for connection, sound, screen sharing and invite links.",
    },
    sections: [
      {
        heading: {
          tr: "Oyun öncesi beş dakikalık kontrol",
          en: "A five-minute pre-game check",
        },
        paragraphs: {
          tr: [
            "Oyun gecesine başlamadan önce bağlantınızı test edin, tarayıcı sekmesini yenileyin ve sesin açık olduğundan emin olun. QuizMocha'da oda koduyla katılım çok hızlıdır; yine de davet bağlantısını arkadaşlarınızla oyun başlamadan paylaşmak herkesin zamanında gelmesini kolaylaştırır.",
            "Telefonla katılan oyuncular için ekranı yatay tutmak ve bildirimleri sessize almak daha rahat bir deneyim sağlar. Oda kodu büyük harflerle gösterilir; katılırken harfleri karıştırmamaya dikkat edin.",
          ],
          en: [
            "Before starting quiz night, test your connection, refresh the browser tab and make sure sound is on. Joining with a room code on QuizMocha is quick, but sharing the invite link with friends before the game makes it easier for everyone to arrive on time.",
            "Players joining on a phone will have a smoother experience in landscape with notifications silenced. Room codes are shown in capitals; be careful not to mix up similar letters when joining.",
          ],
        },
      },
      {
        heading: {
          tr: "Bağlantı koptuğunda ne olur?",
          en: "What happens if the connection drops?",
        },
        paragraphs: {
          tr: [
            "Sayfa yenilense veya bağlantı kısa süreliğine kopsa bile oda durumu korunur ve oyuncu kaldığı yerden devam edebilir. Soruların süresi ve puanlama sunucu tarafından yönetildiği için oyuncuların ekranındaki saat farklı olsa bile sonuçlar adil kalır.",
            "Eğer bir oyuncu oyun sırasında tamamen ayrılırsa, oda sahibi oyunu kalan oyuncularla sürdürebilir. Oyun sonunda tüm skorlar ve sıralama herkesin ekranında aynı şekilde görünür.",
          ],
          en: [
            "Even if a page is refreshed or the connection drops briefly, the room state is preserved and the player can pick up where they left off. Question timing and scoring are handled by the server, so results stay fair even if players' clocks differ.",
            "If a player leaves completely during the game, the host can continue with the remaining players. At the end, scores and rankings appear the same on everyone's screen.",
          ],
        },
      },
      {
        heading: {
          tr: "Kendi testinizi getirin",
          en: "Bring your own quiz",
        },
        paragraphs: {
          tr: [
            "QuizMocha'daki hazır kategori testlerine ek olarak kendi sorularınızı da oluşturabilirsiniz. Test Atölyesi'nde sorularınızı yazın, doğru cevabı işaretleyin ve isterseniz açıklama ekleyin. Hazır testi JSON dosyası olarak indirip başka bir cihaza taşıyabilirsiniz.",
            "Giriş yaptığınızda testlerinizi buluta kaydedebilir, özel tutabilir ya da moderasyon onayına göndererek topluluk kütüphanesinde paylaşabilirsiniz. Böylece hazırladığınız özel quiz gecesi içeriği kaybolmaz.",
          ],
          en: [
            "Alongside the ready-made category quizzes on QuizMocha, you can create your own. Write your questions in Quiz Studio, mark the correct answer and add an explanation if you like. You can download a finished quiz as a JSON file and move it to another device.",
            "When signed in you can save quizzes to the cloud, keep them private, or submit them for moderation review to share in the community library. That way the custom content you prepared for quiz night is never lost.",
          ],
        },
      },
    ],
  },
];

export function getBlogArticle(slug: string): BlogArticle | undefined {
  return BLOG_ARTICLES.find((article) => article.slug === slug);
}
