// Command gen-tr-300 creates a Turkish-only expansion of 300 sourced
// questions for each playable category. Wikidata's Turkish labels are used
// directly; the generated packs remain ordinary checked-in JSON question
// banks and do not require a network call at game time.
package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"time"

	"github.com/oguzordu/quizle/internal/questions"
)

const (
	endpoint   = "https://query-next.wikidata.org/sparql"
	outputDir  = "data/questions"
	packPrefix = "tr-new-300-"
	limit      = 1500
)

type term struct {
	Value string `json:"value"`
}

type sparqlResponse struct {
	Results struct {
		Bindings []map[string]term `json:"bindings"`
	} `json:"results"`
}

type fact struct {
	ID        string
	Item      string
	Label     string
	Answer    string
	Sitelinks int
}

type countryFact struct {
	ID      string
	ISO     string
	Name    string
	Capital string
}

type factPack struct {
	Category string
	Query    string
	Prompt   func(string) string
}

var qidPattern = regexp.MustCompile(`/entity/(Q[1-9][0-9]*)$`)

var factPacks = []factPack{
	{
		Category: "general",
		Query:    `?item wdt:P50 ?answer.`,
		Prompt:   func(item string) string { return fmt.Sprintf("%s eserinin yazarı kimdir?", quote(item)) },
	},
	{
		Category: "movies",
		Query:    `?item wdt:P31/wdt:P279* wd:Q11424; wdt:P57 ?answer.`,
		Prompt:   func(item string) string { return fmt.Sprintf("%s filminin yönetmeni kimdir?", quote(item)) },
	},
	{
		Category: "celebrities",
		Query: `?item wdt:P31 wd:Q5; wdt:P19 ?answer; wdt:P106 ?occupation.
VALUES ?occupation { wd:Q33999 wd:Q177220 wd:Q2066131 wd:Q82955 wd:Q49757 wd:Q6625963 }`,
		Prompt: func(item string) string { return fmt.Sprintf("%s nerede doğmuştur?", item) },
	},
	{
		Category: "geography",
		Query: `?item wdt:P17 ?answer; wdt:P31/wdt:P279* wd:Q2221906.
FILTER NOT EXISTS { ?item wdt:P31 wd:Q6256. }`,
		Prompt: func(item string) string { return fmt.Sprintf("%s hangi ülkede yer alır?", item) },
	},
	{
		Category: "history",
		Query: `?item wdt:P31/wdt:P279* wd:Q1190554; wdt:P585 ?date.
BIND(STR(YEAR(?date)) AS ?answerLabel)
FILTER(YEAR(?date) >= 1 && YEAR(?date) <= 2025)`,
		Prompt: func(item string) string { return fmt.Sprintf("%s hangi yılda gerçekleşmiştir?", item) },
	},
	{
		Category: "music",
		Query: `?item wdt:P31 wd:Q5; wdt:P1303 ?answer; wdt:P106/wdt:P279* wd:Q639669.
?answer wdt:P31/wdt:P279* wd:Q34379.`,
		Prompt: func(item string) string { return fmt.Sprintf("%s hangi müzik aletini çalmasıyla bilinir?", item) },
	},
	{
		Category: "tv",
		Query:    `?item wdt:P31/wdt:P279* wd:Q5398426; wdt:P495 ?answer.`,
		Prompt:   func(item string) string { return fmt.Sprintf("%s dizisinin menşei hangi ülkedir?", quote(item)) },
	},
	{
		Category: "videogames",
		Query:    `?item wdt:P31/wdt:P279* wd:Q7889; wdt:P178 ?answer.`,
		Prompt:   func(item string) string { return fmt.Sprintf("%s oyununun geliştiricisi hangisidir?", quote(item)) },
	},
	{
		Category: "science",
		Query:    `?item wdt:P31 wd:Q5; wdt:P106 wd:Q901; wdt:P19 ?answer.`,
		Prompt:   func(item string) string { return fmt.Sprintf("Bilim insanı %s nerede doğmuştur?", item) },
	},
	{
		Category: "arts",
		Query:    `?item wdt:P31/wdt:P279* wd:Q3305213; wdt:P170 ?answer.`,
		Prompt:   func(item string) string { return fmt.Sprintf("%s eserinin sanatçısı kimdir?", quote(item)) },
	},
	{
		Category: "sports",
		Query:    `?item wdt:P31 wd:Q5; wdt:P106 wd:Q2066131; wdt:P641 ?answer.`,
		Prompt:   func(item string) string { return fmt.Sprintf("%s hangi spor dalında yarışmıştır?", item) },
	},
	{
		Category: "animals",
		Query: `?item wdt:P105 wd:Q7432; wdt:P171+ ?answer.
?answer wdt:P105 wd:Q35409.`,
		Prompt: func(item string) string { return fmt.Sprintf("%s hangi familyaya aittir?", item) },
	},
}

func main() {
	client := &http.Client{Timeout: 70 * time.Second}
	generated := make(map[string][]questions.Question, 14)

	for _, spec := range factPacks {
		facts, err := fetchFacts(client, spec)
		if err != nil {
			log.Fatalf("%s verisi alınamadı: %v", spec.Category, err)
		}
		selected, err := selectBalanced(facts, 300)
		if err != nil {
			log.Fatalf("%s: %v", spec.Category, err)
		}
		qs, err := buildFactQuestions(spec, selected, facts)
		if err != nil {
			log.Fatalf("%s soruları kurulamadı: %v", spec.Category, err)
		}
		generated[spec.Category] = qs
		fmt.Printf("%-12s %d yeni Türkçe soru\n", spec.Category, len(qs))
	}

	countries, err := fetchCountryFacts(client)
	if err != nil {
		log.Fatalf("ülke/başkent verisi alınamadı: %v", err)
	}
	if len(countries) < 150 {
		log.Fatalf("yalnızca %d Türkçe ülke/başkent kaydı bulundu; en az 150 gerekiyor", len(countries))
	}
	generated["capitals"] = buildCapitalQuestions(countries, 300)
	flags, err := buildFlagQuestions(countries, 300)
	if err != nil {
		log.Fatalf("flags soruları kurulamadı: %v", err)
	}
	generated["flags"] = flags
	fmt.Printf("%-12s %d yeni Türkçe soru\n", "capitals", len(generated["capitals"]))
	fmt.Printf("%-12s %d yeni Türkçe soru (tamamı resimli)\n", "flags", len(flags))

	for category, qs := range generated {
		if len(qs) != 300 {
			log.Fatalf("%s paketi %d soru içeriyor; 300 olmalı", category, len(qs))
		}
		if errs := questions.ValidatePack(qs); len(errs) > 0 {
			log.Fatalf("%s paketi geçersiz: %v", category, errs[:min(5, len(errs))])
		}
	}

	if err := os.MkdirAll(outputDir, 0o755); err != nil {
		log.Fatal(err)
	}
	for category, qs := range generated {
		path := filepath.Join(outputDir, packPrefix+category+".json")
		bytes, err := json.MarshalIndent(qs, "", "  ")
		if err != nil {
			log.Fatal(err)
		}
		if err := os.WriteFile(path, append(bytes, '\n'), 0o644); err != nil {
			log.Fatal(err)
		}
	}
	fmt.Printf("14 paket yazıldı: toplam %d yeni soru\n", 14*300)
}

func fetchFacts(client *http.Client, spec factPack) ([]fact, error) {
	query := fmt.Sprintf(`SELECT DISTINCT ?item ?itemLabel ?answerLabel ?sitelinks WHERE {
  %s
  ?item rdfs:label ?itemLabel. FILTER(LANG(?itemLabel) = "tr")
  %s
  OPTIONAL { ?item wikibase:sitelinks ?sitelinks. }
} ORDER BY DESC(?sitelinks) ?itemLabel LIMIT %d`, spec.Query, answerLabelClause(spec.Query), limit)

	values := url.Values{"query": {query}, "format": {"json"}}
	req, err := http.NewRequest(http.MethodGet, endpoint+"?"+values.Encode(), nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Accept", "application/sparql-results+json")
	req.Header.Set("User-Agent", "QuizMochaQuestionGenerator/1.0 (https://github.com/emirgns3456-web/quizmocha)")
	response, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer response.Body.Close()
	body, err := io.ReadAll(response.Body)
	if err != nil {
		return nil, err
	}
	if response.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("Wikidata %s: %s", response.Status, strings.TrimSpace(string(body)))
	}
	var result sparqlResponse
	if err := json.Unmarshal(body, &result); err != nil {
		return nil, err
	}

	byItem := make(map[string]map[string]fact)
	for _, binding := range result.Results.Bindings {
		itemURI := binding["item"].Value
		idMatch := qidPattern.FindStringSubmatch(itemURI)
		label := clean(binding["itemLabel"].Value)
		answer := clean(binding["answerLabel"].Value)
		if len(idMatch) != 2 || label == "" || answer == "" || label == answer || isPlaceholderAnswer(answer) {
			continue
		}
		if byItem[itemURI] == nil {
			byItem[itemURI] = make(map[string]fact)
		}
		sitelinks := 0
		fmt.Sscanf(binding["sitelinks"].Value, "%d", &sitelinks)
		byItem[itemURI][answer] = fact{ID: idMatch[1], Item: itemURI, Label: label, Answer: answer, Sitelinks: sitelinks}
	}

	facts := make([]fact, 0, len(byItem))
	for _, answers := range byItem {
		if len(answers) != 1 {
			continue
		}
		for _, itemFact := range answers {
			facts = append(facts, itemFact)
		}
	}
	sort.Slice(facts, func(i, j int) bool {
		if facts[i].Sitelinks != facts[j].Sitelinks {
			return facts[i].Sitelinks > facts[j].Sitelinks
		}
		return facts[i].ID < facts[j].ID
	})
	return facts, nil
}

func answerLabelClause(query string) string {
	if strings.Contains(query, "?answerLabel") {
		return "FILTER(STRLEN(?answerLabel) > 0)"
	}
	return `?answer rdfs:label ?answerLabel. FILTER(LANG(?answerLabel) = "tr")`
}

func selectBalanced(facts []fact, count int) ([]fact, error) {
	if len(facts) < count {
		return nil, fmt.Errorf("yalnızca %d benzersiz Türkçe kayıt bulundu, %d gerekiyor", len(facts), count)
	}
	selected := make([]fact, 0, count)
	for section := 0; section < 3; section++ {
		start := section * len(facts) / 3
		end := (section + 1) * len(facts) / 3
		if end-start < count/3 {
			return nil, fmt.Errorf("bilinen/orta/zor dağılımında yetersiz kayıt")
		}
		selected = append(selected, facts[start:start+count/3]...)
	}
	return selected, nil
}

func buildFactQuestions(spec factPack, selected, all []fact) ([]questions.Question, error) {
	answers := uniqueAnswers(all)
	if len(answers) < 4 {
		return nil, errors.New("dört farklı Türkçe cevap bulunamadı")
	}
	out := make([]questions.Question, 0, len(selected))
	for index, item := range selected {
		choices, correct := options(item.Answer, answers, index)
		out = append(out, questions.Question{
			ID:        fmt.Sprintf("tr-wd-%s-%s", spec.Category, strings.ToLower(item.ID)),
			Category:  spec.Category,
			Correct:   correct,
			SourceURL: "https://www.wikidata.org/wiki/" + item.ID,
			TR:        questions.Localized{Text: spec.Prompt(item.Label), Choices: choices},
		})
	}
	return out, nil
}

func fetchCountryFacts(client *http.Client) ([]countryFact, error) {
	query := `SELECT DISTINCT ?item ?iso ?itemLabel ?answerLabel ?sitelinks WHERE {
  ?item wdt:P31 wd:Q6256; wdt:P297 ?iso; wdt:P36 ?answer.
  ?item rdfs:label ?itemLabel. FILTER(LANG(?itemLabel) = "tr")
  ?answer rdfs:label ?answerLabel. FILTER(LANG(?answerLabel) = "tr")
  OPTIONAL { ?item wikibase:sitelinks ?sitelinks. }
} ORDER BY DESC(?sitelinks) ?iso LIMIT 600`
	values := url.Values{"query": {query}, "format": {"json"}}
	req, err := http.NewRequest(http.MethodGet, endpoint+"?"+values.Encode(), nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Accept", "application/sparql-results+json")
	req.Header.Set("User-Agent", "QuizMochaQuestionGenerator/1.0 (https://github.com/emirgns3456-web/quizmocha)")
	response, err := client.Do(req)
	if err != nil {
		return nil, err
	}
	defer response.Body.Close()
	body, err := io.ReadAll(response.Body)
	if err != nil {
		return nil, err
	}
	if response.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("Wikidata %s: %s", response.Status, strings.TrimSpace(string(body)))
	}
	var result sparqlResponse
	if err := json.Unmarshal(body, &result); err != nil {
		return nil, err
	}
	type candidate struct {
		countryFact
		sitelinks int
	}
	byISO := make(map[string]map[string]candidate)
	for _, row := range result.Results.Bindings {
		idMatch := qidPattern.FindStringSubmatch(row["item"].Value)
		iso := strings.ToUpper(row["iso"].Value)
		name := clean(row["itemLabel"].Value)
		capital := clean(row["answerLabel"].Value)
		if len(idMatch) != 2 || len(iso) != 2 || name == "" || capital == "" {
			continue
		}
		sitelinks := 0
		fmt.Sscanf(row["sitelinks"].Value, "%d", &sitelinks)
		if byISO[iso] == nil {
			byISO[iso] = make(map[string]candidate)
		}
		byISO[iso][normalize(capital)] = candidate{countryFact: countryFact{ID: idMatch[1], ISO: iso, Name: name, Capital: capital}, sitelinks: sitelinks}
	}
	countries := make([]candidate, 0, len(byISO))
	for _, capitals := range byISO {
		if len(capitals) != 1 {
			continue
		}
		for _, item := range capitals {
			countries = append(countries, item)
		}
	}
	sort.Slice(countries, func(i, j int) bool {
		if countries[i].sitelinks != countries[j].sitelinks {
			return countries[i].sitelinks > countries[j].sitelinks
		}
		return countries[i].ISO < countries[j].ISO
	})
	out := make([]countryFact, 0, len(countries))
	for _, item := range countries {
		out = append(out, item.countryFact)
	}
	return out, nil
}

func buildCapitalQuestions(countries []countryFact, count int) []questions.Question {
	capitalPool := make([]string, 0, len(countries))
	countryPool := make([]string, 0, len(countries))
	for _, country := range countries {
		capitalPool = append(capitalPool, country.Capital)
		countryPool = append(countryPool, country.Name)
	}
	out := make([]questions.Question, 0, count)
	for i, country := range countries {
		if len(out) == count {
			break
		}
		choices, correct := options(country.Capital, capitalPool, i)
		out = append(out, questions.Question{
			ID:        fmt.Sprintf("tr-extra-capital-country-%s", strings.ToLower(country.ISO)),
			Category:  "capitals",
			Correct:   correct,
			SourceURL: "https://www.wikidata.org/wiki/" + country.ID,
			TR:        questions.Localized{Text: fmt.Sprintf("%s ülkesinin başkenti hangisidir?", country.Name), Choices: choices},
		})
	}
	for i := 0; len(out) < count; i++ {
		country := countries[i%len(countries)]
		choices, correct := options(country.Name, countryPool, i+len(countries))
		out = append(out, questions.Question{
			ID:        fmt.Sprintf("tr-extra-capital-city-%s", strings.ToLower(country.ISO)),
			Category:  "capitals",
			Correct:   correct,
			SourceURL: "https://www.wikidata.org/wiki/" + country.ID,
			TR:        questions.Localized{Text: fmt.Sprintf("%s hangi ülkenin başkentidir?", country.Capital), Choices: choices},
		})
	}
	return out
}

func buildFlagQuestions(countries []countryFact, count int) ([]questions.Question, error) {
	if len(countries) < count/2 {
		return nil, fmt.Errorf("%d ülke bayrağı bulundu; %d resimli soru için en az %d gerekiyor", len(countries), count, count/2)
	}
	capitalPool := make([]string, 0, len(countries))
	countryPool := make([]string, 0, len(countries))
	for _, country := range countries {
		capitalPool = append(capitalPool, country.Capital)
		countryPool = append(countryPool, country.Name)
	}
	flags := make([]questions.Question, 0, count)
	for i, country := range countries {
		if len(flags) == count {
			break
		}
		choices, correct := options(country.Capital, capitalPool, i)
		flags = append(flags, questions.Question{
			ID:        fmt.Sprintf("tr-extra-flag-capital-%s", strings.ToLower(country.ISO)),
			Category:  "flags",
			Correct:   correct,
			SourceURL: "https://www.wikidata.org/wiki/" + country.ID,
			Image:     "flag:" + country.ISO,
			TR:        questions.Localized{Text: "Görseldeki bayrağın ait olduğu ülkenin başkenti hangisidir?", Choices: choices},
		})
	}
	for i := 0; len(flags) < count; i++ {
		country := countries[i%len(countries)]
		choices, correct := options(country.Name, countryPool, i+len(countries))
		flags = append(flags, questions.Question{
			ID:        fmt.Sprintf("tr-extra-flag-name-%s", strings.ToLower(country.ISO)),
			Category:  "flags",
			Correct:   correct,
			SourceURL: "https://www.wikidata.org/wiki/" + country.ID,
			Image:     "flag:" + country.ISO,
			TR:        questions.Localized{Text: "Görseldeki bayrak hangi ülkeye aittir?", Choices: choices},
		})
	}
	return flags, nil
}
func uniqueAnswers(facts []fact) []string {
	seen := make(map[string]bool)
	answers := make([]string, 0, len(facts))
	for _, item := range facts {
		key := normalize(item.Answer)
		if key != "" && !seen[key] {
			seen[key] = true
			answers = append(answers, item.Answer)
		}
	}
	return answers
}

func isPlaceholderAnswer(value string) bool {
	switch normalize(value) {
	case "çeşitli yazarlar", "çeşitli yazar", "yazar grubu", "bilinmeyen yazar", "bilinmiyor", "bilinmeyen", "unknown", "unknown author", "various authors", "anonymous", "anonim":
		return true
	default:
		return false
	}
}

func options(correct string, pool []string, seed int) ([]string, int) {
	choices := []string{correct}
	seen := map[string]bool{normalize(correct): true}
	if len(pool) > 0 {
		start := (seed*17 + 3) % len(pool)
		for offset := 0; offset < len(pool) && len(choices) < 4; offset++ {
			candidate := pool[(start+offset)%len(pool)]
			key := normalize(candidate)
			if key == "" || seen[key] {
				continue
			}
			seen[key] = true
			choices = append(choices, candidate)
		}
	}
	if len(choices) != 4 {
		return nil, 0
	}
	correctIndex := (seed * 7) % 4
	choices[0], choices[correctIndex] = choices[correctIndex], choices[0]
	return choices, correctIndex
}

func quote(value string) string { return "“" + value + "”" }

func normalize(value string) string { return strings.ToLower(strings.TrimSpace(value)) }

func clean(value string) string {
	return strings.Join(strings.Fields(strings.TrimSpace(value)), " ")
}
