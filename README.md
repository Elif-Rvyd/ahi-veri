# Akademik veriler

Ahi Terminal'den OBS ve personel verilerini çekip gösterir. Hangi verilerin geleceği önceden bilinmek zorunda değildir.

- `api/`: Go + Fiber v3. API key yalnızca burada durur, tarayıcıya gitmez.
- `web/`: Vite + React + TypeScript.

## Şu anki durum: örnek veri

Sayfalar şimdilik `web/src/sampleData.ts` içindeki uydurma sayıları gösterir, API'ye istek atmaz.
Grafikler `web/src/charts.tsx`, sayfalar `web/src/Dashboard.tsx` içindedir.
Aşağıdaki API ve alan seçimi hazırdır ama sayfalara henüz bağlı değildir. Eski istek ekranı
(`useData.ts`, `DataView.tsx`) gerçek veri bağlanırken kullanılmak üzere duruyor.

## API uçları

- `#/obs`: `OBS_PATH` adresinden gelenler (`/api/data/obs`)
- `#/personel`: `PERSONEL_PATH` adresinden gelenler (`/api/data/personel`)

## Görünecek alanları seçmek

Gelen alanlar önce gizlidir: değerleri tarayıcıya gönderilmez, sayfada yalnızca adları listelenir.
Göstermek istediklerinizi `api/.env` içine `alan:Başlık` biçiminde yazın:

    OBS_FIELDS=data.doktora:Doktora öğrencisi,data.bolumler:Bölümler,data.bolumler.ad:Bölüm adı

API'de giriş kontrolü yoktur, bu yüzden yalnızca bu bilgisayardan erişilir. İnternete ya da ağa açmadan önce giriş ekleyin.

## Kurulum

1. `api/.env.example` dosyasını `api/.env` olarak kopyalayın; adresi, key'i ve uç noktaları doldurun.
2. API: `cd api`, sonra `go run .` (http://127.0.0.1:8080/api/data/obs)
3. Arayüz: `cd web`, `npm install`, sonra `npm run dev` (http://localhost:5173)

`.env` değişince API'yi yeniden başlatın. `PORT` değişirse `web/vite.config.ts` içindeki adresi de değiştirin.

Test: `cd api`, sonra `go test ./...`
