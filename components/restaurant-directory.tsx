"use client";

import { useState } from "react";

type Restaurant = {
  id: string;
  name: string;
  area: string;
  address: string;
  hours: string;
  price: string;
  signature: string;
  note: string;
  latitude: number;
  longitude: number;
  accent: string;
};

type RankedRestaurant = Restaurant & {
  distanceKm?: number;
};

type LocationStatus = "idle" | "requesting" | "sending" | "success" | "error";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

const RESTAURANTS: Restaurant[] = [
  {
    id: "senja-bara",
    name: "Senja & Bara",
    area: "Kebayoran Baru",
    address: "Jl. Wijaya IV No. 12, Jakarta Selatan",
    hours: "11.00 - 22.30",
    price: "Rp85.000 - Rp180.000",
    signature: "Ikan bakar arang, nasi ulam, es jeruk nipis",
    note: "Rooftop hangat untuk makan malam santai.",
    latitude: -6.244531,
    longitude: 106.807942,
    accent: "from-[#d7a657] via-[#f2d2a2] to-transparent",
  },
  {
    id: "lemongrass-club",
    name: "Lemongrass Club",
    area: "Menteng",
    address: "Jl. Surabaya No. 18, Jakarta Pusat",
    hours: "10.30 - 22.00",
    price: "Rp70.000 - Rp160.000",
    signature: "Ayam panggang serai, tom yum, teh lychee",
    note: "Interior tropis dengan pencahayaan lembut.",
    latitude: -6.197455,
    longitude: 106.839302,
    accent: "from-[#8db28a] via-[#dbe9be] to-transparent",
  },
  {
    id: "atlas-pantry",
    name: "Atlas Pantry",
    area: "SCBD",
    address: "Lot 17A, Jl. Jend. Sudirman Kav. 52-53, Jakarta Selatan",
    hours: "07.30 - 23.00",
    price: "Rp90.000 - Rp210.000",
    signature: "Short rib rice bowl, cold brew, burnt cheesecake",
    note: "Pilihan cepat untuk meeting lunch dan coffee run.",
    latitude: -6.224016,
    longitude: 106.809457,
    accent: "from-[#79a8d8] via-[#d5e9ff] to-transparent",
  },
  {
    id: "pesisir-meja",
    name: "Pesisir Meja",
    area: "Pantai Indah Kapuk",
    address: "Ruko Garden House Blok B No. 9, Jakarta Utara",
    hours: "12.00 - 23.30",
    price: "Rp95.000 - Rp240.000",
    signature: "Udang saus mentega, kerang cabai hijau, kelapa dingin",
    note: "Seafood modern dengan meja komunal yang ramai.",
    latitude: -6.116278,
    longitude: 106.741573,
    accent: "from-[#58c0c7] via-[#d8f6f4] to-transparent",
  },
  {
    id: "teras-rempah",
    name: "Teras Rempah",
    area: "Cikini",
    address: "Jl. Cikini Raya No. 44, Jakarta Pusat",
    hours: "09.00 - 21.30",
    price: "Rp60.000 - Rp145.000",
    signature: "Soto asap, sate lilit, kopi susu gula aren",
    note: "Cocok untuk makan siang panjang dan ngobrol sore.",
    latitude: -6.194893,
    longitude: 106.842887,
    accent: "from-[#d68255] via-[#ffd8b0] to-transparent",
  },
  {
    id: "noir-pasta-room",
    name: "Noir Pasta Room",
    area: "Kemang",
    address: "Jl. Kemang Selatan VIII No. 5, Jakarta Selatan",
    hours: "16.00 - 23.00",
    price: "Rp88.000 - Rp230.000",
    signature: "Truffle tagliatelle, burrata toast, sparkling lemon",
    note: "Ruangan gelap elegan untuk dinner yang lebih intim.",
    latitude: -6.261194,
    longitude: 106.813672,
    accent: "from-[#b58ae8] via-[#f0dbff] to-transparent",
  },
];

function getCurrentPosition() {
  return new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
    });
  });
}

function calculateDistanceKm(
  latitudeA: number,
  longitudeA: number,
  latitudeB: number,
  longitudeB: number,
) {
  const toRadians = (value: number) => (value * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const deltaLatitude = toRadians(latitudeB - latitudeA);
  const deltaLongitude = toRadians(longitudeB - longitudeA);
  const a =
    Math.sin(deltaLatitude / 2) * Math.sin(deltaLatitude / 2) +
    Math.cos(toRadians(latitudeA)) *
      Math.cos(toRadians(latitudeB)) *
      Math.sin(deltaLongitude / 2) *
      Math.sin(deltaLongitude / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadiusKm * c;
}

function formatDistance(distanceKm?: number) {
  if (distanceKm === undefined) {
    return "Urutkan dengan lokasi";
  }

  return `${new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: distanceKm < 10 ? 1 : 0,
    maximumFractionDigits: 1,
  }).format(distanceKm)} km`;
}

function getErrorMessage(error: unknown) {
  if (error && typeof error === "object" && "code" in error) {
    const locationError = error as GeolocationPositionError;

    if (locationError.code === 1) {
      return "Izin lokasi ditolak di browser Anda.";
    }

    if (locationError.code === 2) {
      return "Lokasi tidak bisa ditentukan untuk saat ini.";
    }

    if (locationError.code === 3) {
      return "Permintaan lokasi melebihi batas waktu.";
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Terjadi kesalahan saat mengambil lokasi.";
}

export default function RestaurantDirectory() {
  const [locationStatus, setLocationStatus] = useState<LocationStatus>("idle");
  const [statusMessage, setStatusMessage] = useState(
    "Tekan tombol untuk memberi izin lokasi.",
  );
  const [coordinates, setCoordinates] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [rankedRestaurants, setRankedRestaurants] =
    useState<RankedRestaurant[]>(RESTAURANTS);

  const primaryRestaurant = rankedRestaurants[0];
  const locationToneClass =
    locationStatus === "error"
      ? "border-rose-300/30 bg-rose-200/10 text-rose-50"
      : locationStatus === "success"
        ? "border-emerald-300/30 bg-emerald-200/10 text-emerald-50"
        : "border-white/10 bg-white/5 text-[#f0e4d4]";

  async function handleShareLocation() {
    if (!navigator.geolocation) {
      setLocationStatus("error");
      setStatusMessage("Browser ini tidak mendukung akses geolocation.");
      return;
    }

    setLocationStatus("requesting");
    setStatusMessage("Browser sedang meminta izin lokasi Anda.");

    try {
      const position = await getCurrentPosition();
      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;
      const nextRankedRestaurants = RESTAURANTS.map((restaurant) => ({
        ...restaurant,
        distanceKm: calculateDistanceKm(
          latitude,
          longitude,
          restaurant.latitude,
          restaurant.longitude,
        ),
      })).sort((firstRestaurant, secondRestaurant) => {
        return (
          (firstRestaurant.distanceKm ?? 0) - (secondRestaurant.distanceKm ?? 0)
        );
      });

      setCoordinates({ latitude, longitude });
      setRankedRestaurants(nextRankedRestaurants);
      setLocationStatus("sending");
      setStatusMessage("Lokasi diterima. Mengirim koordinat ke server...");

      const response = await fetch(`${API_BASE_URL}/api/location`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          latitude,
          longitude,
          consent: true,
          source: "restaurant-directory-web",
          sentAt: new Date().toISOString(),
          closestRestaurant: nextRankedRestaurants[0]?.name,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        message?: string;
      } | null;

      if (!response.ok) {
        throw new Error(payload?.message ?? "Gagal mengirim lokasi ke server.");
      }

      setLocationStatus("success");
      setStatusMessage("Lokasi berhasil ");
    } catch (error) {
      setLocationStatus("error");
      setStatusMessage(getErrorMessage(error));
    }
  }

  return (
    <main className="relative isolate overflow-hidden px-6 py-8 sm:px-10 lg:px-12">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-[-8rem] top-[-3rem] h-72 w-72 rounded-full bg-[#d7a657]/20 blur-3xl" />
        <div className="absolute right-[-5rem] top-32 h-64 w-64 rounded-full bg-[#6ca4d9]/15 blur-3xl" />
        <div className="absolute inset-x-0 bottom-0 h-80 bg-gradient-to-t from-black/20 to-transparent" />
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-12">
        <header className="flex flex-col gap-6 rounded-[2rem] border border-white/10 bg-white/[0.04] px-6 py-6 shadow-[0_30px_90px_rgba(0,0,0,0.22)] backdrop-blur sm:px-8 lg:px-10 lg:py-8">
          <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-[#d8c4af]">
            <div>
              <p className="text-xs uppercase tracking-[0.38em] text-[#d7a657]">
                Jelajah Rasa
              </p>
              <p className="mt-2 max-w-xl text-sm leading-7 text-[#ead9c8]/80">
                Direktori restoran kota dengan alur izin lokasi yang jelas.
                Pengiriman koordinat hanya dijalankan setelah pengguna menekan
                tombol persetujuan.
              </p>
            </div>
            <div className="rounded-full border border-white/10 bg-black/20 px-4 py-2 text-xs uppercase tracking-[0.3em] text-[#f4e4cf]">
              Curated City Dining
            </div>
          </div>

          <div className="grid gap-8 xl:grid-cols-[1.2fr_0.85fr] xl:items-start">
            <section className="space-y-8">
              <div className="space-y-5">
                <p className="w-fit rounded-full border border-[#d7a657]/30 bg-[#d7a657]/10 px-4 py-2 text-xs uppercase tracking-[0.34em] text-[#f3d8ac]">
                  Daftar lokasi restoran pilihan
                </p>
                <h1 className="max-w-4xl font-display text-5xl leading-[0.95] text-[#fff4ea] sm:text-6xl lg:text-7xl">
                  Temukan meja makan yang terasa layak didatangi malam ini.
                </h1>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-[1.5rem] border border-white/10 bg-black/20 p-5">
                  <p className="text-xs uppercase tracking-[0.3em] text-[#cdb9a5]">
                    Rekomendasi utama
                  </p>
                  <p className="mt-3 font-display text-3xl text-white">
                    {primaryRestaurant?.name ?? "-"}
                  </p>
                  <p className="mt-2 text-sm leading-7 text-[#d8c4af]/75">
                    {coordinates
                      ? `Jarak ${formatDistance(primaryRestaurant?.distanceKm)}`
                      : "Daftar akan diurutkan ulang setelah izin lokasi diberikan."}
                  </p>
                </div>
              </div>
            </section>

            <aside className="rounded-[2rem] border border-white/10 bg-[#1b130f]/85 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.28)] backdrop-blur sm:p-7">
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs uppercase tracking-[0.34em] text-[#d7a657]">
                  Izin lokasi
                </p>
                <span className="rounded-full border border-emerald-300/25 bg-emerald-300/10 px-3 py-1 text-[11px] uppercase tracking-[0.28em] text-emerald-100">
                  explicit consent
                </span>
              </div>

              <h2 className="mt-6 font-display text-4xl leading-tight text-[#fff2e5]">
                Bagikan posisi Anda secara sadar, bukan diam-diam.
              </h2>
              <p className="mt-4 text-sm leading-8 text-[#dfcaba]/78 sm:text-base">
                Tombol ini meminta izin lokasi dari browser.
              </p>

              <button
                type="button"
                onClick={handleShareLocation}
                disabled={
                  locationStatus === "requesting" ||
                  locationStatus === "sending"
                }
                className="mt-8 inline-flex w-full items-center justify-center rounded-full bg-[#f2d2a2] px-5 py-4 text-sm font-semibold uppercase tracking-[0.28em] text-[#22140d] transition hover:bg-[#f7ddb6] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {locationStatus === "requesting" || locationStatus === "sending"
                  ? "Memproses izin lokasi"
                  : "Izinkan dan kirim lokasi"}
              </button>

              <div
                aria-live="polite"
                className={`mt-5 rounded-[1.5rem] border px-4 py-4 text-sm leading-7 ${locationToneClass}`}
              >
                {statusMessage}
              </div>

              {coordinates ? (
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-[1.25rem] border border-white/10 bg-white/[0.04] p-4">
                    <p className="text-xs uppercase tracking-[0.3em] text-[#cdb9a5]">
                      Latitude
                    </p>
                    <p className="mt-2 font-mono text-sm text-[#fff4ea]">
                      {coordinates.latitude.toFixed(6)}
                    </p>
                  </div>
                  <div className="rounded-[1.25rem] border border-white/10 bg-white/[0.04] p-4">
                    <p className="text-xs uppercase tracking-[0.3em] text-[#cdb9a5]">
                      Longitude
                    </p>
                    <p className="mt-2 font-mono text-sm text-[#fff4ea]">
                      {coordinates.longitude.toFixed(6)}
                    </p>
                  </div>
                </div>
              ) : null}
            </aside>
          </div>
        </header>

        <section className="grid gap-6 xl:grid-cols-[0.7fr_1fr] xl:items-start">
          <div className="space-y-4">
            <p className="text-xs uppercase tracking-[0.38em] text-[#d7a657]">
              Paling dekat untuk pengguna
            </p>
            <h2 className="font-display text-4xl leading-tight text-[#fff2e5] sm:text-5xl">
              Tiga opsi pertama yang masuk akal untuk didatangi sekarang.
            </h2>
            <p className="max-w-xl text-base leading-8 text-[#ead9c8]/74">
              Tanpa izin lokasi, area ini menampilkan kurasi awal. Setelah izin
              diberikan, kartu-kartu berikut diurutkan ulang berdasarkan jarak
              dari koordinat pengguna.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {rankedRestaurants.slice(0, 3).map((restaurant) => (
              <article
                key={`featured-${restaurant.id}`}
                className="rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-5 shadow-[0_18px_60px_rgba(0,0,0,0.18)]"
              >
                <p className="text-xs uppercase tracking-[0.32em] text-[#cdb9a5]">
                  {restaurant.area}
                </p>
                <h3 className="mt-4 font-display text-3xl leading-none text-[#fff4ea]">
                  {restaurant.name}
                </h3>
                <p className="mt-3 text-sm leading-7 text-[#dfcaba]/80">
                  {restaurant.note}
                </p>
                <div className="mt-6 rounded-full border border-[#d7a657]/25 bg-[#d7a657]/10 px-3 py-2 text-xs uppercase tracking-[0.28em] text-[#f4dcba]">
                  {formatDistance(restaurant.distanceKm)}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.38em] text-[#d7a657]">
                Semua lokasi
              </p>
              <h2 className="mt-3 font-display text-4xl text-[#fff2e5] sm:text-5xl">
                Alamat, suasana, dan menu andalan yang siap dikunjungi.
              </h2>
            </div>
            <p className="max-w-xl text-sm leading-7 text-[#dcc7b4]/74 sm:text-right">
              Setiap kartu menyediakan area, jam buka, range harga, dan tautan
              cepat ke Google Maps.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {rankedRestaurants.map((restaurant, index) => (
              <article
                key={restaurant.id}
                className="group relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 transition duration-300 hover:-translate-y-1 hover:border-[#d7a657]/40"
              >
                <div
                  className={`absolute inset-x-6 top-0 h-px bg-gradient-to-r ${restaurant.accent}`}
                />

                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.34em] text-[#cdb9a5]">
                      {restaurant.area}
                    </p>
                    <h3 className="mt-4 font-display text-4xl leading-none text-[#fff4ea]">
                      {restaurant.name}
                    </h3>
                  </div>
                  <span className="rounded-full border border-white/10 px-3 py-2 text-xs uppercase tracking-[0.3em] text-[#f4e4cf]">
                    #{String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                <p className="mt-4 text-sm leading-7 text-[#ead9c8]/80">
                  {restaurant.address}
                </p>
                <p className="mt-3 text-sm leading-7 text-[#cdb9a5]/78">
                  {restaurant.note}
                </p>

                <div className="mt-6 flex flex-wrap gap-2 text-xs uppercase tracking-[0.24em] text-[#f4e4cf]">
                  <span className="rounded-full border border-white/10 bg-black/20 px-3 py-2">
                    {restaurant.hours}
                  </span>
                  <span className="rounded-full border border-white/10 bg-black/20 px-3 py-2">
                    {restaurant.price}
                  </span>
                  <span className="rounded-full border border-[#d7a657]/25 bg-[#d7a657]/10 px-3 py-2 text-[#f4dcba]">
                    {formatDistance(restaurant.distanceKm)}
                  </span>
                </div>

                <div className="mt-6 border-t border-white/10 pt-5">
                  <p className="text-xs uppercase tracking-[0.3em] text-[#cdb9a5]">
                    Signature order
                  </p>
                  <p className="mt-2 text-sm leading-7 text-[#ead9c8]/82">
                    {restaurant.signature}
                  </p>
                </div>

                <a
                  href={`https://www.google.com/maps?q=${restaurant.latitude},${restaurant.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex rounded-full border border-white/10 px-4 py-3 text-xs font-semibold uppercase tracking-[0.3em] text-[#fff4ea] transition hover:border-[#d7a657]/45 hover:text-[#f8deb3]"
                >
                  Lihat di maps
                </a>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-[2rem] border border-white/10 bg-white/[0.04] px-6 py-6 shadow-[0_20px_80px_rgba(0,0,0,0.18)] sm:px-8 sm:py-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.38em] text-[#d7a657]">
                Transparansi data
              </p>
              <h2 className="mt-3 font-display text-4xl text-[#fff2e5]">
                Alur pengiriman dibuat jelas sejak awal.
              </h2>
            </div>
            <p className="max-w-2xl text-sm leading-7 text-[#dcc7b4]/76">
              Halaman ini sengaja menjelaskan bahwa lokasi dikirim ke backend
              dan diteruskan ke Telegram setelah pengguna menekan tombol izin.
              Tidak ada proses tersembunyi di background.
            </p>
          </div>

          <div className="mt-7 grid gap-4 md:grid-cols-3">
            <div className="rounded-[1.5rem] border border-white/10 bg-black/15 p-5">
              <p className="text-xs uppercase tracking-[0.3em] text-[#cdb9a5]">
                Step 1
              </p>
              <p className="mt-3 text-base leading-8 text-[#ead9c8]/82">
                Pengguna menekan tombol persetujuan lokasi di browser.
              </p>
            </div>
            <div className="rounded-[1.5rem] border border-white/10 bg-black/15 p-5">
              <p className="text-xs uppercase tracking-[0.3em] text-[#cdb9a5]">
                Step 2
              </p>
              <p className="mt-3 text-base leading-8 text-[#ead9c8]/82">
                Frontend mengirim latitude dan longitude ke endpoint Express.
              </p>
            </div>
            <div className="rounded-[1.5rem] border border-white/10 bg-black/15 p-5">
              <p className="text-xs uppercase tracking-[0.3em] text-[#cdb9a5]">
                Step 3
              </p>
              <p className="mt-3 text-base leading-8 text-[#ead9c8]/82">
                Backend mengirim pesan ringkas ke Telegram bot memakai token
                dari file `.env`.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
