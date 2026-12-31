package main

import (
	"errors"
	"log"
	"os"
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/joho/godotenv"
)

// Source, bir sayfanın Ahi Terminal'deki kaynağı.
type Source struct {
	Name   string
	Path   string
	Fields []Field
}

type DataResponse struct {
	View
	FetchedAt time.Time `json:"fetchedAt"`
}

func env(key, fallback string) string {
	if v, ok := os.LookupEnv(key); ok {
		return v
	}
	return fallback
}

func newApp(client *Client, sources []Source) *fiber.App {
	app := fiber.New()
	for _, src := range sources {
		app.Get("/api/data/"+src.Name, func(c fiber.Ctx) error {
			c.Set(fiber.HeaderCacheControl, "no-store")
			body, err := client.Get(c.Context(), src.Path)
			if err != nil {
				status, message := fiber.StatusBadGateway, "Ahi Terminal'den veri alınamadı. Ayrıntı API günlüğünde."
				switch {
				case errors.Is(err, errNotConfigured):
					status, message = fiber.StatusServiceUnavailable, "Bağlantı ayarlanmadı. api/.env dosyasını doldurun."
				case errors.Is(err, errKeyRejected):
					message = "Ahi Terminal API key'i kabul etmedi. api/.env dosyasındaki key'i kontrol edin."
				}
				log.Printf("%s: %v", src.Name, err)
				return c.Status(status).JSON(fiber.Map{"error": message})
			}
			return c.JSON(DataResponse{buildView(body, src.Fields), time.Now()})
		})
	}
	return app
}

func main() {
	if err := godotenv.Load(); err != nil && !errors.Is(err, os.ErrNotExist) {
		log.Fatalf(".env okunamadı: %v", err)
	}

	client := NewClient(
		env("AHI_TERMINAL_BASE_URL", ""),
		env("AHI_TERMINAL_API_KEY", ""),
		env("AHI_TERMINAL_AUTH_HEADER", "Authorization"),
		env("AHI_TERMINAL_AUTH_SCHEME", "Bearer"),
	)
	sources := []Source{
		{"obs", env("OBS_PATH", ""), parseFields(env("OBS_FIELDS", ""))},
		{"personel", env("PERSONEL_PATH", ""), parseFields(env("PERSONEL_FIELDS", ""))},
	}

	log.Fatal(newApp(client, sources).Listen("127.0.0.1:" + env("PORT", "8080")))
}
