package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

var (
	errNotConfigured = errors.New("bağlantı ayarları eksik")
	errKeyRejected   = errors.New("API key kabul edilmedi")
)

// Client, Ahi Terminal'e API key ile istek atar.
type Client struct {
	BaseURL    string
	APIKey     string
	AuthHeader string
	AuthScheme string
	HTTP       *http.Client
}

func NewClient(baseURL, apiKey, authHeader, authScheme string) *Client {
	return &Client{
		BaseURL:    strings.TrimRight(baseURL, "/"),
		APIKey:     apiKey,
		AuthHeader: authHeader,
		AuthScheme: authScheme,
		HTTP: &http.Client{
			Timeout: 10 * time.Second,
			// Yönlendirme izlenmez: key başka bir sunucuya gitmesin.
			CheckRedirect: func(*http.Request, []*http.Request) error {
				return http.ErrUseLastResponse
			},
		},
	}
}

// Get, path'e istek atar ve JSON yanıtı çözer.
func (c *Client) Get(ctx context.Context, path string) (any, error) {
	if c.BaseURL == "" || c.APIKey == "" || path == "" {
		return nil, errNotConfigured
	}

	url := c.BaseURL + "/" + strings.TrimLeft(path, "/")
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, fmt.Errorf("istek oluşturulamadı: %w", err)
	}
	req.Header.Set("Accept", "application/json")
	req.Header.Set(c.AuthHeader, strings.TrimSpace(c.AuthScheme+" "+c.APIKey))

	res, err := c.HTTP.Do(req)
	if err != nil {
		return nil, fmt.Errorf("sunucuya ulaşılamadı: %w", err)
	}
	defer res.Body.Close()

	if res.StatusCode == http.StatusUnauthorized || res.StatusCode == http.StatusForbidden {
		return nil, fmt.Errorf("%w (HTTP %d)", errKeyRejected, res.StatusCode)
	}
	if res.StatusCode < 200 || res.StatusCode > 299 {
		return nil, fmt.Errorf("beklenmeyen yanıt (HTTP %d)", res.StatusCode)
	}

	dec := json.NewDecoder(io.LimitReader(res.Body, 10<<20))
	dec.UseNumber()
	var body any
	if err := dec.Decode(&body); err != nil {
		return nil, fmt.Errorf("yanıt JSON olarak okunamadı: %w", err)
	}
	return body, nil
}
