package main

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

const sample = `{"data":{"doktora":1234,"tarih":"2026-12-30","personel":[
	{"ad":"Ayşe","tc":"GIZLI-1","birim":{"ad":"Tıp"},"dersler":[1,2]},
	{"ad":"Ali","tc":"GIZLI-2"}],"izinler":[]}}`

func view(t *testing.T, body, fields string) string {
	t.Helper()
	dec := json.NewDecoder(strings.NewReader(body))
	dec.UseNumber()
	var v any
	if err := dec.Decode(&v); err != nil {
		t.Fatal(err)
	}
	out, err := json.Marshal(buildView(v, parseFields(fields)))
	if err != nil {
		t.Fatal(err)
	}
	return string(out)
}

func TestBuildView(t *testing.T) {
	tests := map[string]struct{ body, fields, want string }{
		"seçim yokken yalnızca adlar gider": {sample, "",
			`{"values":[],"tables":[],"hidden":["data.doktora","data.personel.ad","data.personel.birim.ad","data.personel.dersler","data.personel.tc","data.tarih"],"missing":[]}`},
		"değer ve tablo": {sample, "data.doktora:Doktora, data.personel:Kadro, data.personel.birim.ad:Birim, data.personel.ad, data.yok",
			`{"values":[{"field":"data.doktora","label":"Doktora","value":1234}],"tables":[{"name":"data.personel","title":"Kadro","columns":[{"field":"data.personel.birim.ad","label":"Birim"},{"field":"data.personel.ad","label":"ad"}],"rows":[["Tıp","Ayşe"],[null,"Ali"]]}],"hidden":["data.personel.dersler","data.personel.tc","data.tarih"],"missing":["data.yok"]}`},
		"boş liste": {sample, "data.izinler.gun:Gün",
			`{"values":[],"tables":[{"name":"data.izinler","title":"","columns":[{"field":"data.izinler.gun","label":"Gün"}],"rows":[]}],"hidden":["data.doktora","data.personel.ad","data.personel.birim.ad","data.personel.dersler","data.personel.tc","data.tarih"],"missing":[]}`},
		"yalnızca tablo başlığı": {`{"l":[{"a":1}]}`, "l:Liste",
			`{"values":[],"tables":[],"hidden":["l.a"],"missing":[]}`},
		"kökte liste": {`[{"a":1},{"a":2}]`, "a:A",
			`{"values":[],"tables":[{"name":"","title":"","columns":[{"field":"a","label":"A"}],"rows":[[1],[2]]}],"hidden":[],"missing":[]}`},
		"kökte sayı": {`5`, "deger:Toplam",
			`{"values":[{"field":"deger","label":"Toplam","value":5}],"tables":[],"hidden":[],"missing":[]}`},
	}
	for name, tt := range tests {
		t.Run(name, func(t *testing.T) {
			if got := view(t, tt.body, tt.fields); got != tt.want {
				t.Errorf("\nbeklenen %s\ngelen    %s", tt.want, got)
			}
		})
	}
}

func TestEndpoints(t *testing.T) {
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") != "Bearer test-key" {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		switch r.URL.Path {
		case "/ok":
			io.WriteString(w, sample)
		case "/html":
			io.WriteString(w, "<html>")
		case "/redirect":
			http.Redirect(w, r, "/ok", http.StatusFound)
		default:
			w.WriteHeader(http.StatusInternalServerError)
		}
	}))
	defer upstream.Close()

	for _, tt := range []struct {
		key, path string
		status    int
	}{
		{"test-key", "/ok", 200},
		{"yanlis", "/ok", 502},
		{"test-key", "/html", 502},
		{"test-key", "/redirect", 502},
		{"test-key", "/down", 502},
		{"test-key", "", 503},
		{"", "/ok", 503},
	} {
		client := NewClient(upstream.URL+"/", tt.key, "Authorization", "Bearer")
		app := newApp(client, []Source{{"obs", tt.path, parseFields("data.doktora")}})
		res, err := app.Test(httptest.NewRequest("GET", "/api/data/obs", nil))
		if err != nil {
			t.Fatal(err)
		}
		body, _ := io.ReadAll(res.Body)
		res.Body.Close()
		if res.StatusCode != tt.status {
			t.Errorf("%q %q: HTTP %d beklenirken %d geldi: %s", tt.key, tt.path, tt.status, res.StatusCode, body)
		}
		if tt.status == 200 && !strings.Contains(string(body), "1234") {
			t.Errorf("seçilen değer yok: %s", body)
		}
		if strings.Contains(string(body), "GIZLI") || strings.Contains(string(body), "test-key") {
			t.Errorf("gizli değer sızdı: %s", body)
		}
	}
}
