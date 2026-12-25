# 23:47 — Gelmeyen Yıl

Tarayıcıda oynanan, üç dilli (TR / EN / ES), saçma ve şenlikli bir yılbaşı macerası. Saat 23:47'de durdu. Suçlu bulunamadı. Bir kaz gözaltında.

- **Ekip modu:** 2–15 kişi, oda kodu veya bağlantıyla; oyun sürerken de katılınabilir. Herkes kendi dilinde görür.
- **Solo mod:** ayrı hikâye, ayrı bulmacalar (zaman yankısı, donmuş kasaba).
- Şu an oynanabilir: iki modun da **1. Bölümü**.

## Çalıştırma

Gereken: Node.js 22.13 veya üstü (yerleşik `node:sqlite` için). Node 26 ile denendi.

```bash
npm install
```

```bash
npm run build
```

```bash
npm start
```

`http://localhost:3047` adresini aç. Terminalde ayrıca **Aynı Wi-Fi** adresi yazar: arkadaşların o adresi kullanır. Oda bağlantısını da o adresten girip kopyala; `localhost` bağlantısı yalnızca senin bilgisayarında açılır. Bağlanamıyorlarsa işletim sisteminin güvenlik duvarında Node'a izin ver.

Geliştirme (kod değişince yenilenir, `http://localhost:5173`):

```bash
npm run dev
```

Tek başına ekip modunu denemek için odaya bot sok (KOD yerine oda kodu, sonra kişi sayısı):

```bash
npm run botlar -- KOD 3
```

## İnternette yayınlama

Statik barındırma yetmez; sürekli çalışan bir Node sunucusu ve WebSocket gerekir.

Render'ın ücretsiz planı için ayar dosyası hazır (`render.yaml`):

1. Projeyi GitHub'a yükle.
2. render.com → New → Blueprint → bu depoyu seç → Apply.
3. Verilen `https://….onrender.com` adresini paylaş.

Ücretsiz planda sunucu 15 dakika boş kalınca uyur; ilk giren yaklaşık bir dakika bekler. Uyuyunca diski silinir, ama her oyuncunun tarayıcısında odanın şifreli bir yedeği durur: aynı kişi aynı kodla girince oda geri açılır. Bunun için `SAVE_SECRET` değişkeni sabit kalmalı.

Başka hizmette: derleme `npm ci --include=dev && npm run build`, başlatma `npm start`, sağlık denetimi `/health`. Değişkenler: `PORT`, `DB_FILE` (kalıcı disk varsa oradaki yol), `SAVE_SECRET` (uzun, rastgele bir metin). Tek örnek çalıştır; odalar o sürecin belleğinde yaşar.

## Kayıt

- Solo: her adımda tarayıcıya (`localStorage`). Tarayıcı verisi silinirse gider.
- Ekip: sunucudaki SQLite dosyasına. Oda kodu aynı zamanda kayıt kodudur; aynı tarayıcıdan dönen kişi karakterini geri alır.

## Yapı

```
shared/            İstemci ve sunucunun ortak kuralları
  i18n/            Bütün metinler, üç dilde (ui, world, tasks, team1, solo1)
  map.ts roles.ts puzzles.ts types.ts
server/src/        Express + Socket.IO; oyunun hakemi
  app.ts room.ts store.ts chapters/team1.ts
client/src/
  scene/           Three.js dünyası: kasaba, odalar, karakterler, ışık, kar
  ui/ minigames/   Arayüz, diyalog, mini oyunlar
  net/team.ts      Ekip modu
  solo/            Solo mod (game.ts, echo.ts)
  audio.ts         Müzik ve efektler (dosyasız, Web Audio)
tests/             İçerik testi, 2 ve 15 kişilik uçtan uca test, botlar
```

Yeni bölüm: metinler `shared/i18n/`, ekip mantığı `server/src/chapters/`, solo mantığı `client/src/solo/`.

## Testler

```bash
npm test
```

## Bilinen sınırlar

- Kişisel mini oyunların sonucunu istemci bildirir; sunucu sıra, uzaklık ve en az süreyi denetler. Arkadaş oyunu için yeterli, yarışma için değil.
- Grafikler ağır gelirse Ayarlar → Grafik kalitesi. Oyun yavaşlarsa kaliteyi kendisi de düşürür.
