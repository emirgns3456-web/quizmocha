package hub

import (
	"encoding/json"
	"net/http"
	"sort"
	"strings"
	"time"
)

// builtinQuizMeta is editorial metadata for the built-in quiz library. The
// playable content always comes from the real question bank; nothing here
// invents play counts, ratings or user statistics. Difficulty and the
// "editor pick" flag are editorial labels, and the question count is computed
// from the pool at request time.
type builtinQuizMeta struct {
	Slug       string
	Difficulty string
	EditorPick bool
	Tags       []string
	TitleTR    string
	TitleEN    string
	DescTR     string
	DescEN     string
}

var builtinQuizCatalog = []builtinQuizMeta{
	{
		Slug: "general", Difficulty: "medium", EditorPick: true,
		Tags:    []string{"genel kültür", "temel bilgi", "karışık"},
		TitleTR: "Genel Kültür", TitleEN: "General Knowledge",
		DescTR: "Farklı alanlardan temel bilgiler: gündelik hayat, kültür, coğrafya ve bilimden karışık sorular.",
		DescEN: "A broad mix of everyday knowledge, culture, geography and science questions.",
	},
	{
		Slug: "movies", Difficulty: "medium",
		Tags:    []string{"sinema", "film", "yönetmen"},
		TitleTR: "Film & Sinema", TitleEN: "Film & Cinema",
		DescTR: "Klasik ve modern filmler, yönetmenler, karakterler ve unutulmaz sahneler üzerine sinema soruları.",
		DescEN: "Classic and modern films, directors, characters and memorable scenes.",
	},
	{
		Slug: "music", Difficulty: "medium",
		Tags:    []string{"müzik", "sanatçı", "albüm"},
		TitleTR: "Müzik", TitleEN: "Music",
		DescTR: "Sanatçılar, albümler, şarkılar ve müzik türleri hakkında keyifli sorular.",
		DescEN: "Artists, albums, songs and genres across music history.",
	},
	{
		Slug: "tv", Difficulty: "easy",
		Tags:    []string{"dizi", "televizyon", "karakter"},
		TitleTR: "Dizi & TV", TitleEN: "Television",
		DescTR: "Sevilen diziler, televizyon programları ve ekran karakterleri hakkında sorular.",
		DescEN: "Popular series, TV shows and on-screen characters.",
	},
	{
		Slug: "videogames", Difficulty: "easy",
		Tags:    []string{"oyun", "video oyunu", "konsol"},
		TitleTR: "Video Oyunları", TitleEN: "Video Games",
		DescTR: "Oyun dünyasından klasikler, konsollar, karakterler ve oynanış detayları.",
		DescEN: "Classics, consoles, characters and gameplay details from gaming history.",
	},
	{
		Slug: "celebrities", Difficulty: "medium",
		Tags:    []string{"ünlüler", "sanatçı", "sporcu"},
		TitleTR: "Ünlüler", TitleEN: "Celebrities",
		DescTR: "Sinema, müzik, spor ve kültür dünyasından tanınmış isimler.",
		DescEN: "Well-known names from film, music, sports and culture.",
	},
	{
		Slug: "geography", Difficulty: "medium", EditorPick: true,
		Tags:    []string{"coğrafya", "ülke", "şehir"},
		TitleTR: "Coğrafya", TitleEN: "Geography",
		DescTR: "Ülkeler, şehirler, dağlar, nehirler ve doğal oluşumlarla dünya coğrafyası.",
		DescEN: "Countries, cities, mountains, rivers and natural landmarks around the world.",
	},
	{
		Slug: "history", Difficulty: "hard", EditorPick: true,
		Tags:    []string{"tarih", "uygarlık", "savaş"},
		TitleTR: "Tarih", TitleEN: "History",
		DescTR: "Uygarlıklar, önemli olaylar, tarihi kişiler ve dönüm noktaları üzerine sorular.",
		DescEN: "Civilisations, key events, historical figures and turning points.",
	},
	{
		Slug: "science", Difficulty: "hard", EditorPick: true,
		Tags:    []string{"bilim", "fizik", "biyoloji", "kimya"},
		TitleTR: "Bilim", TitleEN: "Science",
		DescTR: "Fizik, kimya, biyoloji ve uzay bilimlerinden merak uyandıran sorular.",
		DescEN: "Curious questions from physics, chemistry, biology and space science.",
	},
	{
		Slug: "sports", Difficulty: "easy",
		Tags:    []string{"spor", "futbol", "olimpiyat"},
		TitleTR: "Spor", TitleEN: "Sports",
		DescTR: "Futbol, basketbol, olimpiyatlar ve dünya spor tarihinden öne çıkanlar.",
		DescEN: "Highlights from football, basketball, the Olympics and world sport.",
	},
	{
		Slug: "animals", Difficulty: "easy",
		Tags:    []string{"hayvanlar", "doğa", "vahşi yaşam"},
		TitleTR: "Hayvanlar", TitleEN: "Animals",
		DescTR: "Vahşi yaşam, ilginç türler ve hayvanlar aleminden şaşırtıcı gerçekler.",
		DescEN: "Wildlife, remarkable species and surprising facts from the animal kingdom.",
	},
	{
		Slug: "arts", Difficulty: "medium",
		Tags:    []string{"sanat", "resim", "heykel"},
		TitleTR: "Sanat", TitleEN: "Art",
		DescTR: "Ressamlar, tablolar, heykeller ve sanat akımları hakkında sorular.",
		DescEN: "Painters, paintings, sculptures and art movements.",
	},
	{
		Slug: "flags", Difficulty: "easy", EditorPick: true,
		Tags:    []string{"bayraklar", "görsel", "ülkeler"},
		TitleTR: "Bayrakları Tanı", TitleEN: "Guess the Flag",
		DescTR: "Tamamı görsel: bayrağa bakıp hangi ülkeye ait olduğunu bul.",
		DescEN: "All visual: look at the flag and name the country.",
	},
	{
		Slug: "capitals", Difficulty: "medium",
		Tags:    []string{"başkentler", "ülke", "şehir"},
		TitleTR: "Başkentler", TitleEN: "World Capitals",
		DescTR: "Ülkelerin başkentlerini ne kadar iyi biliyorsun?",
		DescEN: "How well do you know the capitals of the world?",
	},
	{
		Slug: "books", Difficulty: "medium",
		Tags:    []string{"kitaplar", "edebiyat", "yazar"},
		TitleTR: "Kitaplar", TitleEN: "Books",
		DescTR: "Edebiyat klasikleri, yazarlar ve unutulmaz romanlar.",
		DescEN: "Literary classics, authors and unforgettable novels.",
	},
	{
		Slug: "anime", Difficulty: "medium",
		Tags:    []string{"anime", "manga"},
		TitleTR: "Anime & Manga", TitleEN: "Anime & Manga",
		DescTR: "Anime ve manga dünyasından karakterler, seriler ve detaylar.",
		DescEN: "Characters, series and details from anime and manga.",
	},
	{
		Slug: "comics", Difficulty: "medium",
		Tags:    []string{"çizgi roman", "kahraman"},
		TitleTR: "Çizgi Roman", TitleEN: "Comics",
		DescTR: "Süper kahramanlar, çizgi roman serileri ve yaratıcıları.",
		DescEN: "Superheroes, comic series and their creators.",
	},
	{
		Slug: "cartoons", Difficulty: "easy",
		Tags:    []string{"çizgi film", "animasyon"},
		TitleTR: "Çizgi Film", TitleEN: "Cartoons",
		DescTR: "Sevilen çizgi filmler ve animasyon karakterleri.",
		DescEN: "Beloved cartoons and animated characters.",
	},
	{
		Slug: "mythology", Difficulty: "hard",
		Tags:    []string{"mitoloji", "tanrılar", "efsane"},
		TitleTR: "Mitoloji", TitleEN: "Mythology",
		DescTR: "Mitolojik tanrılar, kahramanlar ve efsaneler.",
		DescEN: "Mythological gods, heroes and legends.",
	},
	{
		Slug: "computers", Difficulty: "medium",
		Tags:    []string{"bilgisayar", "teknoloji", "yazılım"},
		TitleTR: "Bilgisayar & Teknoloji", TitleEN: "Computers & Tech",
		DescTR: "Donanım, yazılım, internet ve teknoloji tarihi.",
		DescEN: "Hardware, software, the internet and tech history.",
	},
	{
		Slug: "math", Difficulty: "hard",
		Tags:    []string{"matematik", "hesap", "mantık"},
		TitleTR: "Matematik", TitleEN: "Mathematics",
		DescTR: "Sayılar, işlemler ve matematiksel kavramlar.",
		DescEN: "Numbers, operations and mathematical concepts.",
	},
	{
		Slug: "politics", Difficulty: "hard",
		Tags:    []string{"siyaset", "tarih", "kurumlar"},
		TitleTR: "Siyaset", TitleEN: "Politics",
		DescTR: "Siyasi tarih, kurumlar ve önemli siyasi figürler.",
		DescEN: "Political history, institutions and key political figures.",
	},
	{
		Slug: "vehicles", Difficulty: "medium",
		Tags:    []string{"araçlar", "otomobil", "ulaşım"},
		TitleTR: "Araçlar", TitleEN: "Vehicles",
		DescTR: "Otomobiller, uçaklar, gemiler ve ulaşım tarihi.",
		DescEN: "Cars, aircraft, ships and transport history.",
	},
	{
		Slug: "boardgames", Difficulty: "medium",
		Tags:    []string{"kutu oyunları", "masa oyunu"},
		TitleTR: "Kutu Oyunları", TitleEN: "Board Games",
		DescTR: "Masa oyunları, kurallar ve klasik oyunlar.",
		DescEN: "Tabletop games, rules and classics.",
	},
	{
		Slug: "theatre", Difficulty: "medium",
		Tags:    []string{"tiyatro", "müzikal"},
		TitleTR: "Tiyatro & Müzikal", TitleEN: "Theatre & Musicals",
		DescTR: "Sahne oyunları, müzikaller ve tiyatro tarihi.",
		DescEN: "Stage plays, musicals and theatre history.",
	},
	{
		Slug: "gadgets", Difficulty: "medium",
		Tags:    []string{"teknoloji", "cihaz", "elektronik"},
		TitleTR: "Teknoloji & Cihazlar", TitleEN: "Gadgets",
		DescTR: "Cihazlar, elektronik ve tüketici teknolojisi.",
		DescEN: "Devices, electronics and consumer technology.",
	},
}

var catalogBySlug = func() map[string]builtinQuizMeta {
	out := make(map[string]builtinQuizMeta, len(builtinQuizCatalog))
	for _, meta := range builtinQuizCatalog {
		out[meta.Slug] = meta
	}
	return out
}()

// LibraryQuiz is the public, answer-free description of a built-in quiz.
type LibraryQuiz struct {
	ID               string   `json:"id"`
	Slug             string   `json:"slug"`
	Source           string   `json:"source"`
	Title            string   `json:"title"`
	Description      string   `json:"description"`
	Category         string   `json:"category"`
	Difficulty       string   `json:"difficulty"`
	QuestionCount    int      `json:"question_count"`
	RoundSize        int      `json:"round_size"`
	EstimatedMinutes int      `json:"estimated_minutes"`
	Tags             []string `json:"tags"`
	EditorPick       bool     `json:"editor_pick"`
	Plays            int64    `json:"plays"`
	Visual           bool     `json:"visual"`
}

func localizedMeta(meta builtinQuizMeta, lang string) (title, desc string) {
	if lang == "en" {
		if meta.TitleEN != "" {
			return meta.TitleEN, meta.DescEN
		}
		return meta.Slug, ""
	}
	if meta.TitleTR != "" {
		return meta.TitleTR, meta.DescTR
	}
	return meta.Slug, ""
}

func (s *Server) categoryQuestionCounts(lang string) map[string]int {
	counts := make(map[string]int)
	for _, q := range s.poolFor(lang) {
		counts[q.Category]++
	}
	return counts
}

// libraryQuizzes assembles the built-in library from the live question bank.
// Only categories that can fill a complete round are included.
func (s *Server) libraryQuizzes(lang string) []LibraryQuiz {
	counts := s.categoryQuestionCounts(lang)
	minimum := s.sampleSize
	if minimum <= 0 {
		minimum = 1
	}
	roundSize := s.sampleSize
	if roundSize <= 0 {
		roundSize = 10
	}

	out := make([]LibraryQuiz, 0, len(counts))
	for slug, count := range counts {
		if count < minimum {
			continue
		}
		meta, ok := catalogBySlug[slug]
		if !ok {
			meta = builtinQuizMeta{
				Slug:    slug,
				Tags:    []string{slug},
				TitleTR: slug,
				TitleEN: slug,
			}
		}
		title, desc := localizedMeta(meta, lang)
		out = append(out, LibraryQuiz{
			ID:               "builtin:" + slug,
			Slug:             slug,
			Source:           "builtin",
			Title:            title,
			Description:      desc,
			Category:         slug,
			Difficulty:       meta.Difficulty,
			QuestionCount:    count,
			RoundSize:        roundSize,
			EstimatedMinutes: estimatedMinutes(roundSize),
			Tags:             meta.Tags,
			EditorPick:       meta.EditorPick,
			Plays:            s.libraryPlayCount(slug),
			Visual:           slug == "flags",
		})
	}

	sort.Slice(out, func(i, j int) bool {
		if out[i].EditorPick != out[j].EditorPick {
			return out[i].EditorPick
		}
		if out[i].QuestionCount != out[j].QuestionCount {
			return out[i].QuestionCount > out[j].QuestionCount
		}
		return out[i].Slug < out[j].Slug
	})
	return out
}

func estimatedMinutes(roundSize int) int {
	if roundSize <= 0 {
		return 1
	}
	seconds := roundSize * 15
	minutes := (seconds + 59) / 60
	if minutes < 1 {
		minutes = 1
	}
	return minutes
}

func (s *Server) libraryPlayCount(slug string) int64 {
	s.libraryMu.Lock()
	defer s.libraryMu.Unlock()
	return s.libraryPlays[slug]
}

func (s *Server) addLibraryPlay(slug string) {
	if slug == "" {
		return
	}
	s.libraryMu.Lock()
	s.libraryPlays[slug]++
	s.libraryMu.Unlock()
}

func lowerTR(s string) string {
	s = strings.ToLower(strings.TrimSpace(s))
	replacer := strings.NewReplacer(
		"İ", "i", "I", "i", "ı", "i",
		"Ş", "s", "ş", "s",
		"Ğ", "g", "ğ", "g",
		"Ü", "u", "ü", "u",
		"Ö", "o", "ö", "o",
		"Ç", "c", "ç", "c",
	)
	return replacer.Replace(s)
}

// LibraryQuizzesHandler handles GET /library/quizzes.
//
// Query parameters:
//
//	lang        tr (default) | en
//	q           free-text search in title, description and tags
//	category    category slug
//	difficulty  easy | medium | hard
//	size        min | max question-pool size bucket: small (<100), medium (100-199), large (200+)
//	sort        featured | popular | questions | name
//	page        1-based page number
//	limit       page size (1..50, default 12)
func (s *Server) LibraryQuizzesHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	q := r.URL.Query()
	lang := langOrDefault(r)
	if lang != "en" {
		lang = "tr"
	}
	items := s.libraryQuizzes(lang)

	search := lowerTR(q.Get("q"))
	category := strings.TrimSpace(q.Get("category"))
	difficulty := strings.TrimSpace(q.Get("difficulty"))
	size := strings.TrimSpace(q.Get("size"))
	sortBy := strings.TrimSpace(q.Get("sort"))

	filtered := make([]LibraryQuiz, 0, len(items))
	for _, item := range items {
		if category != "" && item.Category != category {
			continue
		}
		if difficulty != "" && item.Difficulty != difficulty {
			continue
		}
		if size != "" && !matchesSizeBucket(item.QuestionCount, size) {
			continue
		}
		if search != "" {
			haystack := lowerTR(item.Title + " " + item.Description + " " + item.Slug + " " + strings.Join(item.Tags, " "))
			if !strings.Contains(haystack, search) {
				continue
			}
		}
		filtered = append(filtered, item)
	}

	switch sortBy {
	case "popular":
		sort.SliceStable(filtered, func(i, j int) bool {
			if filtered[i].Plays != filtered[j].Plays {
				return filtered[i].Plays > filtered[j].Plays
			}
			return filtered[i].QuestionCount > filtered[j].QuestionCount
		})
	case "questions":
		sort.SliceStable(filtered, func(i, j int) bool {
			if filtered[i].QuestionCount != filtered[j].QuestionCount {
				return filtered[i].QuestionCount > filtered[j].QuestionCount
			}
			return filtered[i].Slug < filtered[j].Slug
		})
	case "name":
		sort.SliceStable(filtered, func(i, j int) bool {
			return lowerTR(filtered[i].Title) < lowerTR(filtered[j].Title)
		})
	}

	page := parsePositiveInt(q.Get("page"), 1)
	limit := parsePositiveInt(q.Get("limit"), 12)
	if limit > 50 {
		limit = 50
	}
	total := len(filtered)
	totalPages := (total + limit - 1) / limit
	if totalPages == 0 {
		totalPages = 1
	}
	if page > totalPages {
		page = totalPages
	}
	start := (page - 1) * limit
	end := start + limit
	if start > total {
		start = total
	}
	if end > total {
		end = total
	}

	// Categories that can fill a round, regardless of the active filters, so
	// the discovery UI can populate its category filter consistently.
	categories := make([]string, 0, len(items))
	for _, item := range items {
		categories = append(categories, item.Category)
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]any{
		"quizzes":      filtered[start:end],
		"total":        total,
		"page":         page,
		"limit":        limit,
		"total_pages":  totalPages,
		"categories":   categories,
		"generated_at": time.Now().UTC().Format(time.RFC3339),
	})
}

func matchesSizeBucket(count int, bucket string) bool {
	switch bucket {
	case "small":
		return count < 100
	case "medium":
		return count >= 100 && count < 200
	case "large":
		return count >= 200
	default:
		return true
	}
}

func parsePositiveInt(raw string, fallback int) int {
	n := 0
	if raw == "" {
		return fallback
	}
	for _, r := range raw {
		if r < '0' || r > '9' {
			return fallback
		}
		n = n*10 + int(r-'0')
		if n > 1_000_000 {
			return fallback
		}
	}
	if n <= 0 {
		return fallback
	}
	return n
}

// LibraryQuizHandler handles GET /library/quizzes/{slug}. It returns only
// metadata; questions and answers are served by the solo game endpoints.
func (s *Server) LibraryQuizHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	slug := strings.TrimSpace(r.PathValue("slug"))
	if slug == "" {
		http.Error(w, "quiz not found", http.StatusNotFound)
		return
	}
	lang := langOrDefault(r)
	if lang != "en" {
		lang = "tr"
	}
	for _, item := range s.libraryQuizzes(lang) {
		if item.Slug == slug {
			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(map[string]any{
				"quiz":  item,
				"modes": []string{"standard", "speed", "survival"},
			})
			return
		}
	}
	http.Error(w, "quiz not found", http.StatusNotFound)
}
