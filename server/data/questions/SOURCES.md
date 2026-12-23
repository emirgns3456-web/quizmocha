# Soru bankası kaynakları

## MrcDprm/quiz-app

QuizMocha'ya 2026-12-23 tarihinde MIT lisanslı [MrcDprm/quiz-app](https://github.com/MrcDprm/quiz-app) deposunun Türkçe, dört seçenekli soru kayıtlarından 208 benzersiz soru aktarıldı.

- Kaynak dosyalar: data/bank/general.json, geography.json, history.json, literature.json, math.json, science.json
- Eşleme: genel kültür → general; coğrafya → geography; tarih → history; edebiyat → arts; matematik → general; bilim → science
- İngilizce alanlar ve sıralama soruları alınmadı. Mevcut bankada aynı Türkçe soru metni bulunan kayıtlar atlandı.
- Kaynak uygulamanın lib/questions.js içindeki buildQuestion işlevi seçenekleri karıştırmadan önce doğru cevabı raw.options[lang] dizisinin 0. konumu olarak ele alıyor; bu nedenle aktarılan kayıtların correct değeri 0.
- Kaynağın MIT lisans bildirimi LICENSE-mrcdprm-quiz-app.txt dosyasında korunuyor.
- Beş film-yönetmeni kaydı (Oppenheimer, Anora, Spotlight, Titanic, Argo) Wikidata ilişkisi/etiketiyle birebir eşleşmedi. Doğru şıklar Akademi Ödülleri veya AFI kayıtlarıyla ayrıca karşılaştırıldı; bu kayıtların kaynak bağlantıları ilgili resmi sayfalara taşındı.
