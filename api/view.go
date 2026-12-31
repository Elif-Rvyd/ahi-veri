package main

import (
	"fmt"
	"slices"
	"strings"
)

// Field, sayfada görünmesi seçilen bir alan.
type Field struct {
	Path  string `json:"field"`
	Label string `json:"label"`
}

type Value struct {
	Field
	Value any `json:"value"`
}

type Table struct {
	Name    string  `json:"name"`
	Title   string  `json:"title"`
	Columns []Field `json:"columns"`
	Rows    [][]any `json:"rows"`
}

// View, tarayıcıya giden yanıt. Hidden yalnızca alan adlarını taşır, değerleri değil.
type View struct {
	Values  []Value  `json:"values"`
	Tables  []*Table `json:"tables"`
	Hidden  []string `json:"hidden"`
	Missing []string `json:"missing"`
}

// parseFields "a.b:Başlık,c" biçimini okur.
func parseFields(s string) []Field {
	var out []Field
	for part := range strings.SplitSeq(s, ",") {
		path, label, _ := strings.Cut(part, ":")
		path, label = strings.TrimSpace(path), strings.TrimSpace(label)
		if path == "" || slices.ContainsFunc(out, func(f Field) bool { return f.Path == path }) {
			continue
		}
		if label == "" {
			label = strings.ReplaceAll(path[strings.LastIndex(path, ".")+1:], "_", " ")
		}
		out = append(out, Field{path, label})
	}
	return out
}

type rawTable struct {
	columns map[string]bool
	rows    []map[string]any
}

// shape, yanıttaki tek değerleri ve listeleri alan yollarıyla tutar.
type shape struct {
	scalars map[string]any
	tables  map[string]*rawTable
}

func join(path, key string) string {
	if path == "" {
		return key
	}
	return path + "." + key
}

// name, yanıtın kökü tek değer ya da düz listeyse ona bir ad verir.
func name(path string) string {
	if path == "" {
		return "deger"
	}
	return path
}

func (s *shape) walk(path string, v any) {
	switch v := v.(type) {
	case map[string]any:
		for key, child := range v {
			s.walk(join(path, key), child)
		}
	case []any:
		t := &rawTable{columns: map[string]bool{}}
		for _, item := range v {
			row := map[string]any{}
			flatten(row, path, item)
			for column := range row {
				t.columns[column] = true
			}
			t.rows = append(t.rows, row)
		}
		s.tables[path] = t
	default:
		s.scalars[name(path)] = v
	}
}

// flatten, listedeki bir kaydı tek satıra indirir.
func flatten(row map[string]any, path string, v any) {
	switch v := v.(type) {
	case map[string]any:
		for key, child := range v {
			flatten(row, join(path, key), child)
		}
	case []any:
		row[name(path)] = fmt.Sprintf("%d kayıt", len(v))
	default:
		row[name(path)] = v
	}
}

// buildView yalnızca seçilen alanların değerlerini yanıta koyar.
func buildView(body any, fields []Field) View {
	s := &shape{map[string]any{}, map[string]*rawTable{}}
	s.walk("", body)

	view := View{Values: []Value{}, Tables: []*Table{}, Hidden: []string{}, Missing: []string{}}
	tables := map[string]*Table{}
	table := func(path string) *Table {
		if tables[path] == nil {
			tables[path] = &Table{Name: path, Columns: []Field{}, Rows: [][]any{}}
			view.Tables = append(view.Tables, tables[path])
		}
		return tables[path]
	}

	shown := map[string]bool{}
	for _, f := range fields {
		shown[f.Path] = true
		if v, ok := s.scalars[f.Path]; ok {
			view.Values = append(view.Values, Value{f, v})
			continue
		}
		found := false
		for path, raw := range s.tables {
			switch {
			case raw.columns[f.Path], len(raw.rows) == 0 && strings.HasPrefix(f.Path, path+"."):
				t := table(path)
				t.Columns = append(t.Columns, f)
				found = true
			case f.Path == path:
				table(path).Title = f.Label
				found = true
			}
		}
		if !found {
			view.Missing = append(view.Missing, f.Path)
		}
	}

	// Yalnızca başlığı seçilmiş dolu tabloda gösterilecek sütun yoktur.
	view.Tables = slices.DeleteFunc(view.Tables, func(t *Table) bool {
		return len(t.Columns) == 0 && len(s.tables[t.Name].rows) > 0
	})
	for _, t := range view.Tables {
		for _, raw := range s.tables[t.Name].rows {
			row := make([]any, len(t.Columns))
			for i, column := range t.Columns {
				row[i] = raw[column.Path]
			}
			t.Rows = append(t.Rows, row)
		}
	}

	for path := range s.scalars {
		if !shown[path] {
			view.Hidden = append(view.Hidden, path)
		}
	}
	for _, raw := range s.tables {
		for column := range raw.columns {
			if !shown[column] {
				view.Hidden = append(view.Hidden, column)
			}
		}
	}
	slices.Sort(view.Hidden)
	return view
}
