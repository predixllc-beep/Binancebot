# Nexus Trade OS — VPS Kurulum ve Otomatik Yapılandırma Kılavuzu

Bu dizin, Nexus Trade OS platformunun tamamını (PostgreSQL, Redis, Barter Risk Engine, Nautilus Python Sinyal Robotu, Express Backend API, React Frontend Arayüzü ve Nginx Reverse Proxy) tek bir komutla kendi VPS'inizde (Hostinger, DigitalOcean, Hetzner vb. Ubuntu 22.04 LTS veya güncel sunucular üzerinde) ayağa kaldırmanızı sağlar.

---

## 🚀 Hızlı VPS Kurulumu (Tek Komut)

1. **Gereksinimler:** Temiz bir Ubuntu 22.04 LTS kurulumu (Root erişimi ile).
2. **Kopyalama:** Bu klasördeki tüm dosyaları sunucunuzun `/opt/nexus` dizinine yükleyin.
3. **Komut:** Root olarak aşağıdaki sihirli kurulum betiğini çalıştırın:

```bash
cd /vps-setup
sudo bash install.sh
```

### Betik (install.sh) Arka Planda Neler Yapar?
* **Paket Güncelleme:** APT havuzlarını günceller ve temel araçları (`curl`, `git`, `htop`, `ufw`, `fail2ban`) kurar.
* **Docker Engine:** Docker ve Docker Compose Daemon'ı en güncel sürümleriyle kurup aktifleştirir.
* **Rust & Python Entegrasyonu:** Barter-rs ve Python tabanlı sinyal eklentileriniz için güncel Rust (Cargo) ve Python (`uv`) ortamlarını kurar.
* **UFW Firewall:** SSH (22), Port 80, Port 443 dışındaki tüm gereksiz giriş portlarını kapatarak ağ güvenliğinizi üst seviyeye taşır.
* **Oto-Yapılandırma:** `/opt/nexus/.env` dosyasını otomatik oluşturur.

---

## ⚙️ Yapılandırma: Sadece Binance Ekosistemi

Platform yalnızca **Binance Spot & Binance Futures (Vadeli İşlemler)** üzerine optimize edilmiştir.

1. `/opt/nexus/.env` dosyasını düzenleyin:
   ```bash
   nano /opt/nexus/.env
   ```
2. Dosya içerisindeki aşağıdaki Binance API bilgilerini kendi asıl hesabınızdan alıp girin:
   ```env
   # Gelişmiş Güvenli Şifreler Belirleyin
   POSTGRES_PASSWORD=kendi_guclu_sifreniz
   REDIS_PASSWORD=kendi_redis_sifreniz
   JWT_SECRET=jet_token_uretimi_icin_rastgele_guclu_kelime

   # Binance Canlı Hesap API Key'leri (Futures ve Bilgi sorgulama yetkileri açık olmalı)
   BINANCE_API_KEY=kendi_binance_keyiniz
   BINANCE_SECRET=kendi_binance_secretiniz
   ```
3. **Koruma / Trade Modu Tespiti:**
   * `TRADE_MODE=paper` (Varsayılan): Platform tamamen Binance anlık sinyalleriyle çalışır ancak emirleri simüle ederek cüzdanınızı riske atmaz.
   * `TRADE_MODE=live` (CANLI): Doğrudan borsaya gerçek vadeli emirler gönderir!

4. Değişiklikleri kaydedip (Ctrl+O, Enter, Ctrl+X) servisleri güncelleyin:
   ```bash
   docker compose -f vps-setup/docker-compose.yml --env-file .env up -d --build
   ```

---

## 🏗️ Docker Servis Mimarisi (Kendi İçinde İzole)

Sunucunuzda ayağa kalkan 6 entegre konteyner şunlardır:

| Konteyner İsmi | Servis Görevi | Dış Erişim Portu |
| :--- | :--- | :--- |
| **nexus_nginx** | SSL Sonlandırma, Rate Limit koruması ve alt istemcileri koordine etme | `80` & `443` |
| **nexus_web** | Express API Server + Vite React UI Paketlerini barındıran full-stack ana motor | Konteyner içi (Nginx Proxied) |
| **nexus_barter** | Rust tabanlı ultra hızlı Risk Kontrol & Koruma katmanı | Konteyner içi (`8090`) |
| **nexus_nautilus** | Python tabanlı, yapay zeka entegre sinyal motoru ve strateji yöneticisi | Konteyner içi (`8091`) |
| **nexus_postgres** | Kullanıcı hesapları, aktif işlemler, sinyaller ve geçmiş emirler için kalıcı veritabanı | `5432` |
| **nexus_redis** | Hızlı ticker akışı, derinlik önbelleği ve geçici loglama havuzu | `6379` |

---

## 💎 Canlı Binance Vadeli İşlemler Entegrasyonu

Canlı API Anahtarınızı entegre ettikten sonra:
1. **Gerçek Zamanlı Pozisyon Takibi:** Node.js WebSocket katmanı (`ws-hub`), arka planda 4 saniyede bir CCXT vasıtasıyla Binance Futures hesabınızdaki **açık pozisyonları, giriş fiyatınızı, anlık gösterge fiyatını ve net kâr/zararınızı (unrealized PnL)** sorgular.
2. **Doğrudan Müdahale:** Arayüzde yer alan "Kapat" veya "Emir Gönder" butonlarını kullandığınızda doğrudan CCXT sunucusu üzerinden Binance API'lerine emir iletilir ve milisaniyeler içinde WebSocket üzerindeki canlı akışa yansır.
3. **Akıllı Sinyaller:** MiroFish Pro sinyal dinleyicisi arka planda çalışarak kurguladığınız risk tolerans limitinin (`%69` veya üzeri güvenilirlik) üzerindeki sinyallerde işlemi otomatik başlatma / koruma aşamasına geçirebilir.

---

### Sunucu Durumu ve Sorun Giderme
Konteynerlerin sağlıklı çalışıp çalışmadığını izlemek için aşağıdaki Docker komutlarını kullanabilirsiniz:

```bash
# Tüm servislerin durumunu gör
docker compose -f vps-setup/docker-compose.yml ps

# Log akışını canlı izle
docker compose -f vps-setup/docker-compose.yml logs -f --tail=100

# Belirli bir servisin (örneğin web motorunun) loglarını gör
docker compose -f vps-setup/docker-compose.yml logs -f web
```
