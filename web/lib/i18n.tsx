"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type Locale = "tr" | "en";

const dict = {
  tr: {
    appTitle: "QuizMocha",
    tagline:
      "Arkadaşlarını masaya çağır; oda kodunu paylaş, sorulara herkesten hızlı cevap ver.",
    eyebrow: "Çok oyunculu bilgi yarışması",
    perkPlayers: "2–20 oyuncu",
    perkCode: "Oda koduyla katıl",
    perkFree: "Ücretsiz, üyelik isteğe bağlı",
    setupTitle: "Masanı kur",
    setupHint: "Birkaç saniyede odanı aç.",
    pickAvatar: "Avatarını seç",
    pickColor: "Renk",
    changeAvatar: "Avatarı değiştir",
    randomAvatar: "Rastgele avatar",
    random: "Rastgele",
    pickCategory: "Kategori",
    categoriesLoading: "Kategoriler yükleniyor...",
    speedBonus: "Hız Bonusu",
    namePlaceholder: "İsmin",
    randomName: "Rastgele takma ad",
    createRoom: "Yeni Oda Kur",
    creatingRoom: "Oda açılıyor...",
    orJoin: "veya kodla katıl",
    roomCodePlaceholder: "ODA KODU",
    join: "Katıl",
    needName: "Önce ismini yaz.",
    needCode: "Bir oda kodu gir.",
    createFailed: "Oda oluşturulamadı. Sunucunun çalıştığından emin ol.",
    roomCode: "Oda kodu",
    connected: "Bağlı",
    connecting: "Bağlanıyor...",
    connectingToRoom: "Odaya bağlanılıyor...",
    shareCode:
      "Bu kodu arkadaşlarınla paylaş; herkes gelince oyunu başlat.",
    copyCode: "Kodu kopyala",
    copyInvite: "Davet linkini kopyala",
    copied: "Kopyalandı!",
    playersAtTable: "Masadakiler",
    startGame: "Oyunu Başlat",
    starting: "Başlatılıyor...",
    hostBadge: "oda sahibi",
    hostOnlyStart: "Oyunu yalnızca odayı açan kişi başlatabilir.",
    hostStartHint: "Herkes geldiğinde oyunu sen başlatabilirsin.",
    waitingForHost: "Oda sahibinin oyunu başlatması bekleniyor...",
    hostOnlyRematch: "Yeni turu yalnızca oda sahibi başlatabilir.",
    waitingForHostRematch: "Oda sahibi yeni turu başlatana kadar bekle.",
    startFailed: "Oyun başlatılamadı. Tekrar dene.",
    rematchFailed: "Yeni tur başlatılamadı. Tekrar dene.",
    you: "sen",
    correctAnswer: "Doğru cevap",
    scoreboard: "Puan durumu",
    answerLocked: "Cevabın kaydedildi.",
    answerLockedHint:
      "Doğru cevap, herkes cevaplayınca veya süre bitince herkese birlikte gösterilir.",
    playersAnswered: "oyuncu cevapladı",
    youGotIt: "Doğru bildin!",
    youMissed: "Bu sefer olmadı.",
    youSkipped: "Bu soruya cevap vermedin.",
    revealNextHint: "Puan durumu birazdan geliyor...",
    nextQuestionSoon: "Sıradaki soru birazdan geliyor...",
    lobbyFactsLabel: "Oyun özeti",
    factQuestions: "{n} soru",
    factSeconds: "15 saniye",
    factSpeed: "Hız bonusu",
    answeredRailLabel: "Cevaplayanlar: {n}/{total}",
    streakChipLabel: "{n} doğru seri",
    streakTitle: "{n} seri!",
    streakNextBonus: "Sonraki doğru x{mult} bonus",
    yourResult: "Senin sonucun",
    yourRank: "Sıralaman",
    correctAnswers: "Doğru cevap",
    pointsGained: "Bu sorudan kazandığın puan",
    rankUpLabel: "{n} sıra yükseldi",
    rankDownLabel: "{n} sıra düştü",
    shareResult: "Sonucu paylaş",
    shareResultTitle: "QuizMocha sonucum",
    shareResultWin: "QuizMocha'da {score} puanla şampiyon oldum! 🏆",
    shareResultRank: "QuizMocha'da {score} puanla {rank}. oldum! 🎉",
    gameOver: "Oyun bitti",
    champion: "Şampiyon",
    question: "Soru",
    playAgain: "Tekrar Oyna",
    backToHome: "Ana Menü",
    points: "puan",
    loading: "Yükleniyor...",
    login: "Giriş Yap",
    register: "Kayıt Ol",
    logout: "Çıkış Yap",
    account: "Hesabım",
    loginTitle: "Tekrar hoş geldin",
    loginSubtitle: "Hesabına giriş yap, kaldığın yerden masaya dön.",
    registerTitle: "Aramıza katıl",
    registerSubtitle:
      "Bir kullanıcı adı seç; oynadığın oyunlar ve puanların hesabında birikir.",
    email: "E-posta",
    emailPlaceholder: "sen@ornek.com",
    password: "Şifre",
    passwordConfirm: "Şifre (tekrar)",
    username: "Kullanıcı adı",
    usernamePlaceholder: "kahvekurdu",
    usernameHint: "3–20 karakter; harf, rakam ve alt çizgi kullanabilirsin.",
    passwordHint: "En az 6 karakter.",
    signIn: "Giriş Yap",
    signingIn: "Giriş yapılıyor...",
    signUp: "Hesap Oluştur",
    signingUp: "Hesap açılıyor...",
    noAccount: "Hesabın yok mu?",
    haveAccount: "Zaten hesabın var mı?",
    goRegister: "Kayıt ol",
    goLogin: "Giriş yap",
    or: "veya",
    continueAsGuest: "Misafir olarak oynamaya devam et",
    authNotConfigured:
      "Üyelik servisi henüz bağlanmadı (Supabase anahtarları eksik). Misafir olarak oynamaya devam edebilirsin.",
    checkEmail:
      "E-postana bir doğrulama bağlantısı gönderdik. Bağlantıya tıklayınca hesabın hazır olacak.",
    invalidEmail: "Geçerli bir e-posta adresi gir.",
    passwordTooShort: "Şifre en az 6 karakter olmalı.",
    passwordMismatch: "Şifreler eşleşmiyor.",
    usernameInvalid:
      "Kullanıcı adı 3–20 karakter olmalı; sadece harf, rakam ve alt çizgi.",
    usernameTaken: "Bu kullanıcı adı alınmış. Başka bir tane dene.",
    invalidCredentials: "E-posta veya şifre hatalı.",
    emailInUse: "Bu e-posta zaten kayıtlı. Giriş yapmayı dene.",
    authGenericError: "Bir şeyler ters gitti. Tekrar dene.",
    accountTitle: "Hesabın",
    accountWelcome: "Hoş geldin",
    memberSince: "Üyelik tarihi",
    gamesPlayed: "Oyun",
    bestScore: "En yüksek puan",
    totalPoints: "Toplam puan",
    recentGames: "Son oyunlar",
    noGamesYet:
      "Henüz kayıtlı oyun yok. Bir oda kurup oyna; biten oyunlar burada görünsün.",
    questions: "soru",
    editProfile: "Profili düzenle",
    save: "Kaydet",
    saving: "Kaydediliyor...",
    saved: "Kaydedildi!",
    profileHint:
      "Giriş yaptığında ismin ve avatarın ana sayfada otomatik dolar.",
    profileSaveFailed: "Profil kaydedilemedi. Tekrar dene.",
    accountGuestNote:
      "Misafir oyuncular için hesap gerekmez; hesap açarsan oyunların kaydedilir.",
    signOutFailed: "Çıkış yapılamadı. Tekrar dene.",
    emailNotConfirmed:
      "Önce e-postana gelen doğrulama bağlantısına tıkla.",
    showPassword: "Göster",
    hidePassword: "Gizle",
    cancel: "Vazgeç",
    profileMissing:
      "Profil bilgisi yüklenemedi. Supabase tabloları kurulu mu?",
    guestCta: "Puanların hesabında saklansın mı?",
    guestCtaButton: "Ücretsiz hesap aç",
    invalidRoomCode: "Oda kodu 6 karakter olmalı.",
    joinTitle: "Masaya katıl",
    joinSubtitle: "İsmini ve avatarını seç, odaya hemen gir.",
    joinChecking: "Oda kontrol ediliyor...",
    joinMissing:
      "Böyle bir oda bulunamadı. Kod yanlış olabilir ya da oda kapanmış olabilir.",
    joinStart: "Odaya gir",
    connectFailed:
      "Odaya bağlanılamadı. Kod yanlış olabilir ya da oda kapanmış olabilir.",
    retry: "Tekrar dene",
    shareInvite: "Davet et",
    shareTitle: "QuizMocha daveti",
    inviteMessage: "QuizMocha'da bana katıl!",
    soundOn: "Ses açık",
    soundOff: "Ses kapalı",
    forgotPassword: "Şifremi unuttum",
    forgotTitle: "Şifreni sıfırla",
    forgotSubtitle: "E-posta adresini yaz; sıfırlama bağlantısı gönderelim.",
    sendResetLink: "Sıfırlama bağlantısı gönder",
    sendingResetLink: "Gönderiliyor...",
    resetLinkSent:
      "Sıfırlama bağlantısını e-postana gönderdik. Gelen kutunu (ve spam klasörünü) kontrol et.",
    resetTitle: "Yeni şifre belirle",
    resetSubtitle: "Hesabın için yeni bir şifre seç.",
    newPassword: "Yeni şifre",
    newPasswordConfirm: "Yeni şifre (tekrar)",
    updatePassword: "Şifreyi güncelle",
    updatingPassword: "Güncelleniyor...",
    passwordUpdated:
      "Şifren güncellendi. Artık yeni şifrenle giriş yapabilirsin.",
    resetLinkInvalid:
      "Sıfırlama bağlantısı geçersiz ya da süresi dolmuş. Yeni bir bağlantı isteyebilirsin.",
    backToLogin: "Girişe dön",
    howTitle: "Nasıl oynanır?",
    howSubtitle: "Üç adımda masa kurulur; gerisi kahve keyfi.",
    how1Title: "Odayı aç",
    how1Text:
      "İsmini, avatarını ve kategoriyi seç; saniyeler içinde bir oda kodun olsun.",
    how2Title: "Kodu paylaş",
    how2Text:
      "Arkadaşların kodu ya da davet linkini kullanarak aynı masaya oturur.",
    how3Title: "Hızlı cevapla, kazan",
    how3Text:
      "Her soruda 15 saniyen var. Hızlı ve doğru cevaplar puanı artırır; en yüksek puan şampiyon olur.",
    footerStart: "Yarışmaya Başla",
    footerTop100: "Top 100",
    footerTerms: "Kullanım Şartları",
    footerCookies: "Çerez Politikası",
    footerPrivacy: "Veri Politikası",
    footerReport: "Hata Bildir",
    footerNavLabel: "Site bağlantıları",
    footerRights:
      "QuizMocha bilgi yarışması sisteminde kullanılan tüm sorular ve bilgi yarışması sisteminin tüm hakları QuizMocha'ya aittir.",
    rulesLink: "Kurallar ve SSS",
    rememberMe: "Beni hatırla",
    termsAgreePrefix: "Okudum, kabul ediyorum: ",
    termsAgreeJoin: " ve ",
    termsRequired:
      "Devam etmek için Kullanım Şartları'nı ve Veri Politikası'nı kabul et.",
    rulesMetaTitle: "Kurallar ve SSS",
    rulesMetaDescription:
      "QuizMocha nasıl oynanır? Puanlama, süre, oda kurma ve hesap hakkında sık sorulan sorular.",
    rulesIntro:
      "QuizMocha, aynı odada 2–20 kişinin aynı anda yarıştığı ücretsiz bir bilgi yarışmasıdır. İşte kurallar ve sık sorulan sorular.",
    rulesFaqTitle: "Sık sorulan sorular",
    rule1Title: "Oda ve katılım",
    rule1Text:
      "Odayı açan kişi (oda sahibi) kodu veya davet linkini paylaşır. Oyun başladıktan sonra yeni oyuncu katılamaz; bağlantısı kopan oyuncu aynı isim ve puanla geri döner.",
    rule2Title: "Sorular ve süre",
    rule2Text:
      "Her oyun 10 sorudan oluşur ve her soru için 15 saniye vardır. Cevap verdiğin an kilitlenir; doğru cevap herkes cevaplayınca ya da süre bitince herkese gösterilir.",
    rule3Title: "Puanlama",
    rule3Text:
      "Doğru cevap ne kadar hızlıysa o kadar çok puan kazandırır. Üst üste doğru cevaplar ek puan getirir; oyun sonunda en hızlı doğru cevaplayan oyuncuya ayrıca bonus verilir.",
    rule4Title: "Beraberlik ve yeni tur",
    rule4Text:
      "Oyun bittiğinde en yüksek puan şampiyon olur. Oda sahibi 'Tekrar Oyna' ile aynı odada yeni bir tur başlatabilir; oda kodu değişmez.",
    faq1Q: "Hesap açmak zorunda mıyım?",
    faq1A:
      "Hayır. Misafir olarak isim ve avatarınla oynayabilirsin. Hesap açarsan oyunların, puanların ve geçmişin hesabında saklanır.",
    faq2Q: "Telefondan oynayabilir miyim?",
    faq2A:
      "Evet. QuizMocha mobil öncelikli tasarlandı; telefon, tablet ve bilgisayarda tarayıcıdan oynanır.",
    faq3Q: "Kaç kişi oynayabilir?",
    faq3A:
      "Bir odada 2–20 oyuncu yarışabilir. Tek başına da oda açıp deneme turu atabilirsin.",
    faq4Q: "Oyun sırasında bağlantım koparsa ne olur?",
    faq4A:
      "Sayfayı yenilemen yeterli; oda kodun ve oturum bilgin sayesinde aynı puanla oyuna geri dönersin.",
    faq5Q: "Sesleri kapatabilir miyim?",
    faq5A:
      "Evet. Oda ekranının üstündeki hoparlör düğmesiyle sesi açıp kapatabilirsin; tercihin tarayıcında saklanır.",
    privacyMetaTitle: "Veri Politikası",
    privacyMetaDescription:
      "QuizMocha hangi verileri saklar, neden saklar ve senin seçimlerin neler?",
    privacyIntro:
      "Bu sayfa, QuizMocha'yı kullanırken hangi bilgilerin işlendiğini sade bir dille anlatır.",
    privacy1Title: "Hesabın olduğunda",
    privacy1Text:
      "E-posta adresin, kullanıcı adın, avatarın ve üyelik tarihin Supabase kimlik doğrulama ve profil tablosunda saklanır. Bitirdiğin oyunların oda kodu, puanı, soru sayısı ve tarihi hesabına kaydedilir.",
    privacy2Title: "Misafir olarak oynarken",
    privacy2Text:
      "Hesap açmadan oynayabilirsin. Misafir oyunları hesabına kaydedilmez. İsmin, avatarın, dil tercihin ve ses ayarın yalnızca kendi tarayıcının yerel depolamasında tutulur.",
    privacy3Title: "Çerezler ve oturum",
    privacy3Text:
      "Giriş yaptığında oturumunu hatırlamak için Supabase çerezleri kullanılır. Reklam ya da izleme çerezi kullanmıyoruz.",
    privacy4Title: "Oyun bağlantısı",
    privacy4Text:
      "Oyun sırasında seçtiğin isim, avatar ve cevaplar gerçek zamanlı oyun sunucusuna iletilir; oda sona erdiğinde oyun durumu sunucu belleğinden silinir.",
    privacy5Title: "Hesabını silmek",
    privacy5Text:
      "Hesabım sayfasından profilini düzenleyebilir veya hesabını silebilirsin. Hesabını sildiğinde profil bilgilerin ve oyun geçmişin de silinir.",
    deleteAccount: "Hesabımı sil",
    deleteConfirmTitle: "Hesabın silinsin mi?",
    deleteConfirmText:
      "Profilin ve tüm oyun geçmişin kalıcı olarak silinir. Bu işlem geri alınamaz.",
    deleteConfirmYes: "Evet, hesabımı sil",
    deletingAccount: "Siliniyor...",
    deleteFailed: "Hesap silinemedi. Tekrar dene.",
    top100Title: "Top 100",
    top100Subtitle:
      "QuizMocha'da kaydedilen en yüksek puanlar. Sen de oyna, adını listeye yazdır.",
    top100NotConfigured:
      "Üyelik sistemi henüz yapılandırılmadı (Supabase anahtarları eksik). Misafir olarak oynamaya devam edebilirsin; kayıtlı oyunlar tutulduğunda en iyiler burada listelenir.",
    top100LoadError:
      "En iyiler listesi şu an yüklenemedi. Lütfen biraz sonra tekrar dene.",
    top100Empty: "Henüz listeye giren bir oyun yok. İlk rekoru sen kır!",
    top100RankNote:
      "Sıralama, her oyuncunun en yüksek tek oyun puanına göre yapılır.",
    termsMetaTitle: "Kullanım Şartları",
    termsIntro:
      "QuizMocha'yı kullanırken geçerli olan kurallar burada sade bir dille özetlenmiştir.",
    terms1Title: "Hizmetin kapsamı",
    terms1Text:
      "QuizMocha, arkadaşlarınla oda kodu üzerinden oynayabileceğin ücretsiz, çok oyunculu bir bilgi yarışmasıdır. Oyunu geliştirebilir, güncelleyebilir veya bakım için geçici olarak durdurabiliriz.",
    terms2Title: "Hesap ve güvenlik",
    terms2Text:
      "Hesap açmak isteğe bağlıdır. Hesap açarken doğru bir e-posta adresi vermen, şifreni gizli tutman ve hesabını kendi adına kullanman beklenir. Kullanıcı adı ve avatarların topluluk kurallarına uygun olmalıdır.",
    terms3Title: "Adil oyun",
    terms3Text:
      "Bot, otomasyon veya hata istismarı gibi adil olmayan yöntemlerle diğer oyuncuların oyun deneyimini bozmak yasaktır. Oda sahibi oyunu başlatma ve yeni tur açma yetkisine sahiptir.",
    terms4Title: "İçerik ve fikri mülkiyet",
    terms4Text:
      "QuizMocha'daki sorular, tasarım, yazılım ve marka QuizMocha'ya aittir ya da ilgili kaynaklara atıfla kullanılır. İçerikleri izinsiz kopyalayamaz, çoğaltamaz veya ticari amaçla kullanamazsın.",
    terms5Title: "Sorumluluk sınırı",
    terms5Text:
      "Hizmet olduğu gibi sunulur; kesintisiz veya hatasız çalışacağına dair garanti verilmez. Bağlantı sorunları, bakım çalışmaları veya üçüncü taraf hizmetlerinden kaynaklanan kesintilerden sorumlu tutulamayız.",
    terms6Title: "Değişiklikler ve iletişim",
    terms6Text:
      "Bu şartlar zaman zaman güncellenebilir; devam eden kullanım güncel şartların kabulü anlamına gelir. Bir sorun ya da soru için Hata Bildir sayfasından bize ulaşabilirsin.",
    cookiesMetaTitle: "Çerez Politikası",
    cookiesIntro:
      "QuizMocha'da hangi çerezleri ve tarayıcı depolamasını neden kullandığımızı burada açıklıyoruz.",
    cookies1Title: "Çerez nedir?",
    cookies1Text:
      "Çerezler, ziyaret ettiğin sitelerin tarayıcında sakladığı küçük metin dosyalarıdır. QuizMocha'da yalnızca sitenin çalışması için gerekli, birinci taraf çerezleri ve tarayıcı yerel depolaması kullanılır.",
    cookies2Title: "Zorunlu oturum çerezleri",
    cookies2Text:
      "Hesabınla giriş yaptığında Supabase oturum çerezleri (sb- ile başlayan çerezler) oturumunu güvenli biçimde hatırlamak için kullanılır. Hesap açmadan oynarken oturum çerezi oluşturulmaz.",
    cookies3Title: "Tarayıcı yerel depolaması",
    cookies3Text:
      "Dil tercihin, ismin, avatarın, ses ayarın ve oda sahipliği bilgileri yalnızca kendi tarayıcının yerel depolamasında tutulur. Tarayıcı verilerini temizlediğinde bu tercihler sıfırlanır.",
    cookies4Title: "Beni hatırla tercihi",
    cookies4Text:
      "Girişte 'Beni hatırla' seçeneğini kapatırsan, oturumunun yalnızca bu sekme açık kaldığı sürece geçerli olması için küçük bir tercih çerezi (qm_tab_only) kullanılır. Bu seçenek açıkken ek bir tercih çerezi yazılmaz.",
    cookies5Title: "Analitik ve reklam çerezleri",
    cookies5Text:
      "Şu anda analitik, izleme veya reklam çerezi kullanmıyoruz. İleride eklenirse bu politika güncellenir. Tarayıcı ayarlarından çerezleri her zaman silebilir veya engelleyebilirsin; zorunlu çerezler engellenirse hesap girişi çalışmayabilir.",
    reportTitle: "Hata Bildir",
    reportSubtitle: "Bir sorunla mı karşılaştın ya da önerin mi var? Bize yaz.",
    reportTopicLabel: "Konu",
    reportTopicBug: "Oyun hatası",
    reportTopicQuestion: "Soru veya cevap hatası",
    reportTopicAccount: "Hesap ve giriş sorunu",
    reportTopicOther: "Öneri / diğer",
    reportRoomLabel: "Oda kodu (varsa)",
    reportMessageLabel: "Mesaj",
    reportMessagePlaceholder:
      "Ne oldu? Hangi adımlarda tekrarlandı? Ekran görüntüsü varsa eklemeyi unutma.",
    reportMessageHint: "En az 10 karakter yaz.",
    reportNeedMessage: "Lütfen sorunu kısaca anlat (en az 10 karakter).",
    reportSend: "E-posta uygulamasında aç",
    reportCopy: "Panoya kopyala",
    reportCopied: "Panoya kopyalandı.",
    reportCopyFailed: "Panoya kopyalanamadı. Metni seçip elle kopyalayabilirsin.",
    reportDirectTitle: "Doğrudan e-posta",
    reportDirectText: "Dilersen doğrudan şu adrese yazabilirsin:",
    reportHint:
      "Oda kodu ve ekran görüntüsü eklemek sorunu daha hızlı bulmamızı sağlar.",
    studioHomeEyebrow: "Test Atölyesi",
    studioHomeTitle: "Kendi testini yaz, düzenle, oynat.",
    studioHomeText:
      "Sorularını bir defter gibi hazırla; istersen tek başına çöz, istersen arkadaşlarınla canlı oda kur.",
    studioHomeStep1Title: "Yaz",
    studioHomeStep1Text: "4 seçenekli sorularını ekle, doğru cevabı işaretle.",
    studioHomeStep2Title: "Düzenle",
    studioHomeStep2Text: "Sırala, kopyala veya sil; her değişiklik anında kaydedilir.",
    studioHomeStep3Title: "Oynat",
    studioHomeStep3Text: "Kendin çöz ya da oda koduyla arkadaşlarını çağır.",
    studioHomeCta: "Test Atölyesini Aç",
    studioHomeNote: "Testler bu cihazda saklanır; JSON olarak yedekleyebilirsin.",
    studioTitle: "Test Atölyesi",
    studioHeading: "Testlerin",
    studioSubtitle:
      "Kendi sorularını hazırla, düzenle; istediğin gibi tek başına ya da arkadaşlarınla oynat.",
    studioNew: "Yeni test oluştur",
    studioImport: "İçe aktar",
    studioImportTitle: "JSON'dan test içe aktar",
    studioImportHint:
      "Daha önce dışa aktardığın QuizMocha dosyasını yapıştır veya bir JSON dosyası seç.",
    studioImportPlaceholder: "JSON içeriğini buraya yapıştır...",
    studioChooseFile: "Dosya seç",
    studioImportAction: "İçe aktar",
    studioImportDone: "{n} test içe aktarıldı.",
    studioImportInvalid: "Geçerli bir QuizMocha test dosyası değil.",
    studioCancel: "Vazgeç",
    studioEmptyTitle: "Henüz testin yok",
    studioEmptyText:
      "İlk testini oluştur; sorularını yaz, doğru cevapları işaretle ve oynamaya hazır ol.",
    studioEmptyCta: "İlk testimi oluştur",
    studioLocalNote: "Testlerin bu cihazın tarayıcısında saklanır.",
    studioQuizCount: "{n} soru",
    studioUpdated: "Güncellendi: {date}",
    studioEdit: "Düzenle",
    studioPlaySolo: "Kendin çöz",
    studioHostLive: "Canlı oda",
    studioDuplicate: "Kopyala",
    studioExport: "JSON indir",
    studioDelete: "Sil",
    studioDeleteConfirm: "Bu test kalıcı olarak silinsin mi?",
    studioUntitled: "Adsız test",
    studioNoDescription: "Açıklama eklenmedi.",
    studioCopySuffix: " (kopya)",
    studioActionError: "İşlem tamamlanamadı. Tarayıcı depolamasını kontrol et.",
    editorBack: "Testlerim",
    editorTitlePlaceholder: "Testinin adı",
    editorDescPlaceholder: "Kısa bir açıklama ekle (isteğe bağlı)",
    editorQuestionLabel: "Soru {n}",
    editorQuestionPlaceholder: "Sorunu yaz...",
    editorChoicePlaceholder: "{letter} seçeneği",
    editorCorrectHint: "Doğru cevabı soldaki kutudan işaretle.",
    editorCorrectLabel: "{letter} doğru cevap",
    editorAddQuestion: "Soru ekle",
    editorMoveUp: "Yukarı taşı",
    editorMoveDown: "Aşağı taşı",
    editorDuplicateQuestion: "Soruyu kopyala",
    editorDeleteQuestion: "Soruyu sil",
    editorDeleteQuestionConfirm: "Bu soru silinsin mi?",
    editorDeleteQuiz: "Testi sil",
    editorDeleteQuizConfirm:
      "Bu test ve tüm soruları kalıcı olarak silinsin mi? Bu işlem geri alınamaz.",
    editorSaved: "Kaydedildi",
    editorSaving: "Kaydediliyor...",
    editorSaveError: "Kaydedilemedi. Tarayıcı depolamasını kontrol et.",
    editorReady: "Test oynanmaya hazır",
    editorNotReady: "Testi oynatmak için eksikleri tamamla",
    editorErrorTitle: "Teste bir ad ver.",
    editorErrorQuestionsEmpty: "En az bir soru ekle.",
    editorErrorTooMany: "En fazla {n} soru ekleyebilirsin.",
    editorErrorQuestionText: "Soru {n}: soru metni boş olamaz.",
    editorErrorChoice: "Soru {n}: {letter} seçeneği boş olamaz.",
    editorExportJson: "JSON indir",
    editorPlaySolo: "Kendin çöz",
    editorHostLive: "Canlı oda kur",
    editorEstTime: "~{n} sn",
    editorNotFoundTitle: "Test bulunamadı",
    editorNotFoundText:
      "Bu test bu cihazda kayıtlı değil. Testlerini Test Atölyesi'nden açabilirsin.",
    hostEyebrow: "Canlı oda",
    hostSubtitle: "Bu testi arkadaşlarınla oynamak için odayı aç.",
    hostOpenRoom: "Odayı Aç",
    hostOpening: "Oda açılıyor...",
    hostFailed: "Oda açılamadı. Sunucunun çalıştığından emin ol.",
    hostInvalid: "Bu test oynanmaya hazır değil. Eksikleri düzenleyip tekrar dene.",
    hostBackEditor: "Testi düzenle",
    hostTipShare:
      "Oda kodunu paylaş; herkes katıldığında oyunu sen başlatırsın.",
    practiceEyebrow: "Tek başına dene",
    practiceMeta: "{n} soru · her soru 15 saniye",
    practiceStart: "Başla",
    practiceScoring:
      "Doğru cevap 100 puan; hızlı ve üst üste doğru cevaplar ekstra bonus kazandırır.",
    practiceCorrect: "Doğru!",
    practiceWrong: "Yanlış",
    practiceTimeout: "Süre doldu",
    practiceNext: "Sonraki soru",
    practiceSeeResult: "Sonucu gör",
    practiceDoneTitle: "Test tamamlandı",
    practiceYourScore: "Puanın",
    practiceCorrectCount: "Doğru",
    practiceWrongCount: "Yanlış",
    practiceRetry: "Tekrar dene",
    practiceTimeNote: "Süre dolduğunda soru otomatik kapanır.",
    practiceChooseHint: "Süre dolmadan bir seçenek işaretle.",
  },
  en: {
    appTitle: "QuizMocha",
    tagline:
      "Call your friends to the table; share the room code and answer faster than everyone.",
    eyebrow: "Multiplayer trivia night",
    perkPlayers: "2–20 players",
    perkCode: "Join with a room code",
    perkFree: "Free, account optional",
    setupTitle: "Set your table",
    setupHint: "Open your room in seconds.",
    pickAvatar: "Pick your avatar",
    pickColor: "Colour",
    changeAvatar: "Change avatar",
    randomAvatar: "Random avatar",
    random: "Random",
    pickCategory: "Category",
    categoriesLoading: "Loading categories...",
    speedBonus: "Speed Bonus",
    namePlaceholder: "Your name",
    randomName: "Random nickname",
    createRoom: "Create New Room",
    creatingRoom: "Opening room...",
    orJoin: "or join with a code",
    roomCodePlaceholder: "ROOM CODE",
    join: "Join",
    needName: "Enter your name first.",
    needCode: "Enter a room code.",
    createFailed: "Couldn't create the room. Make sure the server is running.",
    roomCode: "Room code",
    connected: "Connected",
    connecting: "Connecting...",
    connectingToRoom: "Connecting to the room...",
    shareCode:
      "Share this code with your friends, then start once everyone's in.",
    copyCode: "Copy code",
    copyInvite: "Copy invite link",
    copied: "Copied!",
    playersAtTable: "At the table",
    startGame: "Start Game",
    starting: "Starting...",
    hostBadge: "host",
    hostOnlyStart: "Only the person who opened the room can start the game.",
    hostStartHint: "You opened this room — start whenever everyone's in.",
    waitingForHost: "Waiting for the host to start the game...",
    hostOnlyRematch: "Only the host can start a rematch.",
    waitingForHostRematch: "Wait for the host to start the next round.",
    startFailed: "Couldn't start the game. Try again.",
    rematchFailed: "Couldn't start a rematch. Try again.",
    you: "you",
    correctAnswer: "Correct answer",
    scoreboard: "Scoreboard",
    answerLocked: "Answer locked in.",
    answerLockedHint:
      "The correct answer is revealed to everyone once all players finish or time runs out.",
    playersAnswered: "players answered",
    youGotIt: "You got it right!",
    youMissed: "Not this time.",
    youSkipped: "You didn't answer this one.",
    revealNextHint: "Scoreboard coming up...",
    nextQuestionSoon: "Next question coming up...",
    lobbyFactsLabel: "Round at a glance",
    factQuestions: "{n} questions",
    factSeconds: "15 seconds",
    factSpeed: "Speed bonus",
    answeredRailLabel: "Answered: {n}/{total}",
    streakChipLabel: "{n} answer streak",
    streakTitle: "{n} in a row!",
    streakNextBonus: "Next correct earns x{mult} bonus",
    yourResult: "Your result",
    yourRank: "Your rank",
    correctAnswers: "Correct answers",
    pointsGained: "Points earned this question",
    rankUpLabel: "Up {n}",
    rankDownLabel: "Down {n}",
    shareResult: "Share result",
    shareResultTitle: "My QuizMocha result",
    shareResultWin: "I won QuizMocha with {score} points! 🏆",
    shareResultRank: "I placed {rank} on QuizMocha with {score} points! 🎉",
    gameOver: "Game over",
    champion: "Champion",
    question: "Question",
    playAgain: "Play Again",
    backToHome: "Home",
    points: "points",
    loading: "Loading...",
    login: "Sign In",
    register: "Sign Up",
    logout: "Sign Out",
    account: "My Account",
    loginTitle: "Welcome back",
    loginSubtitle: "Sign in to your account and get back to the table.",
    registerTitle: "Join the table",
    registerSubtitle:
      "Pick a username; the games you play and the points you score collect in your account.",
    email: "Email",
    emailPlaceholder: "you@example.com",
    password: "Password",
    passwordConfirm: "Confirm password",
    username: "Username",
    usernamePlaceholder: "mochamaven",
    usernameHint: "3–20 characters; letters, numbers and underscores.",
    passwordHint: "At least 6 characters.",
    signIn: "Sign In",
    signingIn: "Signing in...",
    signUp: "Create Account",
    signingUp: "Creating account...",
    noAccount: "New to QuizMocha?",
    haveAccount: "Already have an account?",
    goRegister: "Sign up",
    goLogin: "Sign in",
    or: "or",
    continueAsGuest: "Continue playing as a guest",
    authNotConfigured:
      "Accounts aren't connected yet (Supabase keys are missing). You can keep playing as a guest.",
    checkEmail:
      "We sent a confirmation link to your email. Click it to finish setting up your account.",
    invalidEmail: "Enter a valid email address.",
    passwordTooShort: "Password must be at least 6 characters.",
    passwordMismatch: "Passwords don't match.",
    usernameInvalid:
      "Username must be 3–20 characters, using letters, numbers and underscores only.",
    usernameTaken: "That username is taken. Try another one.",
    invalidCredentials: "Incorrect email or password.",
    emailInUse: "That email is already registered. Try signing in.",
    authGenericError: "Something went wrong. Try again.",
    accountTitle: "Your account",
    accountWelcome: "Welcome",
    memberSince: "Member since",
    gamesPlayed: "Games",
    bestScore: "Best score",
    totalPoints: "Total points",
    recentGames: "Recent games",
    noGamesYet:
      "No games recorded yet. Open a room and play; finished games will show up here.",
    questions: "questions",
    editProfile: "Edit profile",
    save: "Save",
    saving: "Saving...",
    saved: "Saved!",
    profileHint:
      "When you're signed in, your name and avatar are filled in automatically on the home page.",
    profileSaveFailed: "Couldn't save the profile. Try again.",
    accountGuestNote:
      "Guests don't need an account; with one, your games are saved.",
    signOutFailed: "Couldn't sign out. Try again.",
    emailNotConfirmed:
      "Confirm your email first by clicking the link we sent you.",
    showPassword: "Show",
    hidePassword: "Hide",
    cancel: "Cancel",
    profileMissing:
      "Your profile couldn't be loaded. Are the Supabase tables set up?",
    guestCta: "Want your scores saved to an account?",
    guestCtaButton: "Create a free account",
    invalidRoomCode: "Room code must be 6 characters.",
    joinTitle: "Join the table",
    joinSubtitle: "Pick your name and avatar to hop straight into the room.",
    joinChecking: "Checking the room...",
    joinMissing:
      "We couldn't find that room. The code may be wrong or the room has closed.",
    joinStart: "Enter room",
    connectFailed:
      "Couldn't connect to the room. The code may be wrong or the room has closed.",
    retry: "Try again",
    shareInvite: "Share invite",
    shareTitle: "QuizMocha invite",
    inviteMessage: "Join me on QuizMocha!",
    soundOn: "Sound on",
    soundOff: "Sound off",
    forgotPassword: "Forgot password?",
    forgotTitle: "Reset your password",
    forgotSubtitle: "Enter your email and we'll send you a reset link.",
    sendResetLink: "Send reset link",
    sendingResetLink: "Sending...",
    resetLinkSent:
      "We sent a reset link to your email. Check your inbox (and spam folder).",
    resetTitle: "Choose a new password",
    resetSubtitle: "Pick a new password for your account.",
    newPassword: "New password",
    newPasswordConfirm: "Confirm new password",
    updatePassword: "Update password",
    updatingPassword: "Updating...",
    passwordUpdated:
      "Your password has been updated. You can now sign in with it.",
    resetLinkInvalid:
      "This reset link is invalid or has expired. You can request a new one.",
    backToLogin: "Back to sign in",
    howTitle: "How do you play?",
    howSubtitle: "Set the table in three steps; the rest is coffee and bragging rights.",
    how1Title: "Open a room",
    how1Text:
      "Pick your name, avatar and category; you'll have a room code in seconds.",
    how2Title: "Share the code",
    how2Text: "Friends join the same table with the code or the invite link.",
    how3Title: "Answer fast, win",
    how3Text:
      "You get 15 seconds per question. Fast correct answers score more; the top score takes the crown.",
    footerStart: "Start Playing",
    footerTop100: "Top 100",
    footerTerms: "Terms of Use",
    footerCookies: "Cookie Policy",
    footerPrivacy: "Data Policy",
    footerReport: "Report a Problem",
    footerNavLabel: "Site links",
    footerRights:
      "All questions used in the QuizMocha trivia system and all rights to the trivia system belong to QuizMocha.",
    rulesLink: "Rules & FAQ",
    rememberMe: "Remember me",
    termsAgreePrefix: "I have read and agree to the ",
    termsAgreeJoin: " and ",
    termsRequired: "Please accept the Terms of Use and Data Policy to continue.",
    rulesMetaTitle: "Rules & FAQ",
    rulesMetaDescription:
      "How does QuizMocha work? Scoring, timing, rooms and accounts — frequently asked questions.",
    rulesIntro:
      "QuizMocha is a free trivia game where 2–20 people race each other in the same room. Here are the rules and answers to common questions.",
    rulesFaqTitle: "Frequently asked questions",
    rule1Title: "Rooms and joining",
    rule1Text:
      "Whoever opens the room (the host) shares the code or invite link. New players can't join once the game has started; anyone who drops out rejoins with the same name and score.",
    rule2Title: "Questions and timing",
    rule2Text:
      "Each game has 10 questions with 15 seconds per question. Your answer locks in the moment you pick it; the correct answer is shown to everyone once all players answer or time runs out.",
    rule3Title: "Scoring",
    rule3Text:
      "The faster a correct answer, the more points it earns. Correct answers in a row add a streak bonus, and the fastest correct player overall gets an extra bonus at the end.",
    rule4Title: "Ties and rematches",
    rule4Text:
      "When the game ends, the highest score is champion. The host can hit 'Play Again' to start a fresh round in the same room; the room code stays the same.",
    faq1Q: "Do I need an account?",
    faq1A:
      "No. You can play as a guest with a name and avatar. With an account, your games, scores and history are saved.",
    faq2Q: "Can I play on my phone?",
    faq2A:
      "Yes. QuizMocha is designed mobile-first and runs in the browser on phones, tablets and computers.",
    faq3Q: "How many people can play?",
    faq3A:
      "2–20 players can race in one room. You can also open a room on your own for a practice round.",
    faq4Q: "What happens if my connection drops?",
    faq4A:
      "Just refresh the page; your room code and session bring you back to the same score.",
    faq5Q: "Can I mute the sounds?",
    faq5A:
      "Yes. Use the speaker button at the top of the room screen; your choice is remembered in your browser.",
    privacyMetaTitle: "Data Policy",
    privacyMetaDescription:
      "What QuizMocha stores, why it stores it, and what your choices are.",
    privacyIntro:
      "This page explains in plain language what information is processed when you use QuizMocha.",
    privacy1Title: "When you have an account",
    privacy1Text:
      "Your email address, username, avatar and join date are stored in Supabase auth and profile tables. The room code, score, question count and date of finished games are saved to your account.",
    privacy2Title: "When you play as a guest",
    privacy2Text:
      "You can play without an account. Guest games aren't saved to an account. Your name, avatar, language choice and sound setting live only in your own browser's local storage.",
    privacy3Title: "Cookies and sessions",
    privacy3Text:
      "When you sign in, Supabase cookies keep you signed in. We don't use advertising or tracking cookies.",
    privacy4Title: "Game connection",
    privacy4Text:
      "During a game your chosen name, avatar and answers are sent to the real-time game server; the room state is removed from server memory once the room ends.",
    privacy5Title: "Deleting your account",
    privacy5Text:
      "You can edit your profile or delete your account from the account page. Deleting your account also removes your profile details and game history.",
    deleteAccount: "Delete my account",
    deleteConfirmTitle: "Delete your account?",
    deleteConfirmText:
      "Your profile and all game history will be permanently deleted. This can't be undone.",
    deleteConfirmYes: "Yes, delete my account",
    deletingAccount: "Deleting...",
    deleteFailed: "Couldn't delete the account. Try again.",
    top100Title: "Top 100",
    top100Subtitle:
      "The highest scores recorded on QuizMocha. Play and put your name on the board.",
    top100NotConfigured:
      "Accounts aren't connected yet (Supabase keys are missing). You can keep playing as a guest; the top scores will appear here once recorded games are stored.",
    top100LoadError:
      "Couldn't load the leaderboard right now. Please try again in a moment.",
    top100Empty: "No games on the board yet. Set the first record!",
    top100RankNote:
      "Ranking is based on each player's highest single-game score.",
    termsMetaTitle: "Terms of Use",
    termsIntro:
      "Here is a plain-language summary of the rules that apply when you use QuizMocha.",
    terms1Title: "Scope of the service",
    terms1Text:
      "QuizMocha is a free multiplayer trivia game you play with friends through a room code. We may improve, update or temporarily pause the game for maintenance.",
    terms2Title: "Accounts and security",
    terms2Text:
      "Creating an account is optional. If you sign up, you're expected to use a valid email address, keep your password private and use the account as yourself. Usernames and avatars must follow community standards.",
    terms3Title: "Fair play",
    terms3Text:
      "Bots, automation or exploiting bugs to spoil the game for others is not allowed. The room's creator (host) controls starting the game and opening a rematch.",
    terms4Title: "Content and intellectual property",
    terms4Text:
      "Questions, design, software and branding on QuizMocha belong to QuizMocha or are used with attribution to their sources. You may not copy, reproduce or commercially use the content without permission.",
    terms5Title: "Limitation of liability",
    terms5Text:
      "The service is provided as is, without a guarantee of uninterrupted or error-free operation. We aren't liable for interruptions caused by connectivity issues, maintenance or third-party services.",
    terms6Title: "Changes and contact",
    terms6Text:
      "These terms may be updated from time to time; continued use means you accept the current terms. For any issue or question, reach us via the Report a Problem page.",
    cookiesMetaTitle: "Cookie Policy",
    cookiesIntro:
      "Here is what cookies and browser storage QuizMocha uses, and why.",
    cookies1Title: "What are cookies?",
    cookies1Text:
      "Cookies are small text files that sites store in your browser. QuizMocha only uses essential first-party cookies and browser local storage needed to run the game.",
    cookies2Title: "Essential session cookies",
    cookies2Text:
      "When you sign in, Supabase session cookies (prefixed sb-) keep you securely signed in. No session cookie is created when you play as a guest.",
    cookies3Title: "Browser local storage",
    cookies3Text:
      "Your language choice, name, avatar, sound setting and host ownership info stay only in your browser's local storage. Clearing your browser data resets these preferences.",
    cookies4Title: "Remember me preference",
    cookies4Text:
      "If you turn off 'Remember me' at sign-in, a small preference cookie (qm_tab_only) keeps your session valid only while this tab stays open. No preference cookie is written while the option is on.",
    cookies5Title: "Analytics and advertising cookies",
    cookies5Text:
      "We currently use no analytics, tracking or advertising cookies. If that changes, this policy will be updated. You can always delete or block cookies in your browser settings; blocking essential cookies may stop account sign-in from working.",
    reportTitle: "Report a Problem",
    reportSubtitle: "Ran into an issue or have an idea? Tell us about it.",
    reportTopicLabel: "Topic",
    reportTopicBug: "Game bug",
    reportTopicQuestion: "Question or answer issue",
    reportTopicAccount: "Account or sign-in issue",
    reportTopicOther: "Feedback / other",
    reportRoomLabel: "Room code (optional)",
    reportMessageLabel: "Message",
    reportMessagePlaceholder:
      "What happened? What steps reproduce it? Add a screenshot if you have one.",
    reportMessageHint: "Write at least 10 characters.",
    reportNeedMessage:
      "Please describe the issue briefly (at least 10 characters).",
    reportSend: "Open in email app",
    reportCopy: "Copy to clipboard",
    reportCopied: "Copied to clipboard.",
    reportCopyFailed:
      "Couldn't copy to the clipboard. Select the text and copy it manually.",
    reportDirectTitle: "Email directly",
    reportDirectText: "Or write to us directly at:",
    reportHint:
      "Including the room code and a screenshot helps us track the issue down faster.",
    studioHomeEyebrow: "Quiz Studio",
    studioHomeTitle: "Write, edit and play your own quizzes.",
    studioHomeText:
      "Build your questions like a notebook; solve them solo or open a live room with friends.",
    studioHomeStep1Title: "Write",
    studioHomeStep1Text: "Add four-choice questions and mark the correct answer.",
    studioHomeStep2Title: "Edit",
    studioHomeStep2Text: "Reorder, duplicate or delete; every change saves instantly.",
    studioHomeStep3Title: "Play",
    studioHomeStep3Text: "Play solo or invite friends with a room code.",
    studioHomeCta: "Open Quiz Studio",
    studioHomeNote: "Quizzes are stored on this device; back them up as JSON.",
    studioTitle: "Quiz Studio",
    studioHeading: "Your quizzes",
    studioSubtitle:
      "Create and edit your own questions, then play them solo or with friends.",
    studioNew: "Create new quiz",
    studioImport: "Import",
    studioImportTitle: "Import a quiz from JSON",
    studioImportHint:
      "Paste a previously exported QuizMocha file or choose a JSON file.",
    studioImportPlaceholder: "Paste JSON content here...",
    studioChooseFile: "Choose file",
    studioImportAction: "Import",
    studioImportDone: "{n} quizzes imported.",
    studioImportInvalid: "This isn't a valid QuizMocha quiz file.",
    studioCancel: "Cancel",
    studioEmptyTitle: "No quizzes yet",
    studioEmptyText:
      "Create your first quiz; write your questions, mark the answers and get ready to play.",
    studioEmptyCta: "Create my first quiz",
    studioLocalNote: "Your quizzes are stored in this browser on this device.",
    studioQuizCount: "{n} questions",
    studioUpdated: "Updated: {date}",
    studioEdit: "Edit",
    studioPlaySolo: "Play solo",
    studioHostLive: "Live room",
    studioDuplicate: "Duplicate",
    studioExport: "Download JSON",
    studioDelete: "Delete",
    studioDeleteConfirm: "Delete this quiz permanently?",
    studioUntitled: "Untitled quiz",
    studioNoDescription: "No description.",
    studioCopySuffix: " (copy)",
    studioActionError: "That didn't work. Check your browser storage and try again.",
    editorBack: "My quizzes",
    editorTitlePlaceholder: "Quiz title",
    editorDescPlaceholder: "Add a short description (optional)",
    editorQuestionLabel: "Question {n}",
    editorQuestionPlaceholder: "Write your question...",
    editorChoicePlaceholder: "Option {letter}",
    editorCorrectHint: "Mark the correct answer using the box on the left.",
    editorCorrectLabel: "{letter} correct answer",
    editorAddQuestion: "Add question",
    editorMoveUp: "Move up",
    editorMoveDown: "Move down",
    editorDuplicateQuestion: "Duplicate question",
    editorDeleteQuestion: "Delete question",
    editorDeleteQuestionConfirm: "Delete this question?",
    editorDeleteQuiz: "Delete quiz",
    editorDeleteQuizConfirm:
      "Delete this quiz and all its questions permanently? This can't be undone.",
    editorSaved: "Saved",
    editorSaving: "Saving...",
    editorSaveError: "Couldn't save. Check your browser storage.",
    editorReady: "Quiz is ready to play",
    editorNotReady: "Complete the missing items to play",
    editorErrorTitle: "Give your quiz a title.",
    editorErrorQuestionsEmpty: "Add at least one question.",
    editorErrorTooMany: "You can add up to {n} questions.",
    editorErrorQuestionText: "Question {n}: question text can't be empty.",
    editorErrorChoice: "Question {n}: option {letter} can't be empty.",
    editorExportJson: "Download JSON",
    editorPlaySolo: "Play solo",
    editorHostLive: "Open live room",
    editorEstTime: "~{n}s",
    editorNotFoundTitle: "Quiz not found",
    editorNotFoundText:
      "This quiz isn't saved on this device. Open your quizzes from Quiz Studio.",
    hostEyebrow: "Live room",
    hostSubtitle: "Open a room to play this quiz with friends.",
    hostOpenRoom: "Open Room",
    hostOpening: "Opening room...",
    hostFailed: "Couldn't open the room. Make sure the server is running.",
    hostInvalid: "This quiz isn't ready to play. Fix the missing items and try again.",
    hostBackEditor: "Edit quiz",
    hostTipShare:
      "Share the room code; you start the game once everyone has joined.",
    practiceEyebrow: "Solo practice",
    practiceMeta: "{n} questions · 15 seconds each",
    practiceStart: "Start",
    practiceScoring:
      "A correct answer earns 100 points; fast and consecutive answers earn extra bonuses.",
    practiceCorrect: "Correct!",
    practiceWrong: "Incorrect",
    practiceTimeout: "Time's up",
    practiceNext: "Next question",
    practiceSeeResult: "See results",
    practiceDoneTitle: "Quiz complete",
    practiceYourScore: "Your score",
    practiceCorrectCount: "Correct",
    practiceWrongCount: "Wrong",
    practiceRetry: "Try again",
    practiceTimeNote: "When time runs out, the question closes automatically.",
    practiceChooseHint: "Pick an option before the timer runs out.",
  },
} as const;

export type TranslationKey = keyof typeof dict.tr;

const LOCALE_KEY = "quizmocha:locale";

/**
 * Reads the saved language straight from localStorage. Useful in mount
 * effects that run before the provider's own effect has restored the locale
 * (for example when generating a first-time nickname).
 */
export function readStoredLocale(): Locale {
  try {
    return localStorage.getItem(LOCALE_KEY) === "en" ? "en" : "tr";
  } catch {
    return "tr";
  }
}

const LocaleContext = createContext<{
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: TranslationKey) => string;
}>({
  locale: "tr",
  setLocale: () => {},
  t: (key) => dict.tr[key],
});

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("tr");

  useEffect(() => {
    const saved = localStorage.getItem(LOCALE_KEY);
    if (saved === "tr" || saved === "en") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLocaleState(saved);
    }
  }, []);

  // Keep the document language in sync for screen readers and search engines.
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  function setLocale(l: Locale) {
    setLocaleState(l);
    localStorage.setItem(LOCALE_KEY, l);
  }

  function t(key: TranslationKey) {
    return dict[locale][key];
  }

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t }}>{children}</LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}
