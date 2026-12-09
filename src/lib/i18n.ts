import type { ScenarioId } from "./scenarios";
import type { ConnectionStatus, LampColor, SensorKey } from "./types";

/**
 * All text on screen, in English and Indonesian. Components read it through
 * `useLocale()`. Error messages that come from Supabase stay as they arrive.
 */
export type Locale = "en" | "id";

export const LOCALES: { value: Locale; short: string; name: string }[] = [
  { value: "id", short: "ID", name: "Bahasa Indonesia" },
  { value: "en", short: "EN", name: "English" },
];

const en = {
  /** BCP 47 tag for dates. */
  tag: "en-GB",
  language: "Language",

  subtitle: { exhibition: "Horizontal infiltration pipe", tech: "Technical" },
  link: { tech: "Technical", exhibition: "Exhibition" },
  lastData: "Last data",
  noDataYet: "No data yet",
  at: (time: string) => `at ${time}`,
  ago: (ms: number) => {
    const s = Math.max(0, Math.round(ms / 1000));
    if (s < 2) return "just now";
    if (s < 60) return `${s} seconds ago`;
    const m = Math.floor(s / 60);
    if (m < 60) return m === 1 ? "1 minute ago" : `${m} minutes ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return h === 1 ? "1 hour ago" : `${h} hours ago`;
    const d = Math.floor(h / 24);
    return d === 1 ? "1 day ago" : `${d} days ago`;
  },

  mode: { label: "Data source", live: "Live", simulation: "Simulation" },

  session: {
    start: "Start session",
    starting: "Starting…",
    name: "Session",
    stop: "Stop",
    stopping: "Stopping…",
    tapAgain: "Tap again to stop",
    duration: (ms: number) => {
      const m = Math.max(0, Math.floor(ms / 60_000));
      return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
    },
    band: "Session:",
  },

  fallback: {
    title: "Live data unavailable, showing simulation.",
    recovers: "The screen switches back to live data by itself.",
    notConfigured: "Supabase is not configured.",
    noSession: "No active session. Choose Live to start one.",
    unreachable: (error: string) => `Cannot reach Supabase: ${error}`,
    waitingFirst: (time: string) => `Session started at ${time}; waiting for the first reading.`,
    noRows: "No rows in the readings table yet.",
    stopped: (time: string) => `Live data stopped at ${time}.`,
  },
  waiting: {
    unreachable: (error: string) => `Cannot reach Supabase: ${error}.`,
    everyMinute: "The device sends a reading every minute.",
    startSession: "Press Start session to show live data.",
    simulationIn: (s: number) => `Showing simulation in ${s} s if no live data arrives.`,
  },
  notice: {
    connecting: "Connecting…",
    waitingFirst: "Waiting for first data",
    noSession: "No active session",
    startingSimulation: "Starting simulation…",
    firstHint: "The screen updates by itself when the device sends its first reading.",
  },
  stale: {
    stoppedAt: (time: string) => `Data stopped at ${time}`,
    lastKnownValues: "showing the last known values",
    badge: "Last known",
  },

  sensor: { s3_cm: "Gutter", s2_cm: "Inlet pipe", s1_cm: "Infiltration pipe" } satisfies Record<SensorKey, string>,
  color: { hijau: "Green", kuning: "Yellow", merah: "Red" } satisfies Record<LampColor, string>,
  lamp: {
    s3_cm: {
      title: "Water source",
      hijau: "Water source present",
      kuning: "Water source low",
      merah: "No water source",
    },
    s2_cm: {
      title: "Inflow",
      hijau: "Water flowing in",
      kuning: "Weak inflow",
      merah: "No water flowing in",
    },
    s1_cm: {
      title: "Infiltration",
      hijau: "Infiltrating well",
      kuning: "Infiltration fair",
      merah: "Infiltrating poorly",
    },
  } satisfies Record<SensorKey, { title: string } & Record<LampColor, string>>,
  noData: "No reading yet",
  level: (sensor: string) => `${sensor} level`,

  model: {
    live: "Live model",
    title: "Model",
    simulation: "Simulation",
    every: (s: number) => (s % 60 === 0 ? `New data every ${s / 60 === 1 ? "minute" : `${s / 60} minutes`}.` : `New data every ${s} seconds.`),
    aria: "Side view of the model: gutter with S3, inlet pipe with S2, infiltration pipe with S1 and the perforated pipe in the box, with current water levels",
    perforated: "Perforated pipe",
    pump: "Pump",
  },
  rain: { title: "Rainfall", total: "Total", intensity: "Intensity", totalNote: "Last 60 minutes", totalSinceSim: "Since simulation started", intensityNote: "Last minute × 60" },
  history: {
    title: "History",
    lastHour: "last hour",
    thisSession: "this session",
    of: (sensor: string) => `${sensor} history`,
  },

  scenarioMenu: {
    label: "Scenario",
    groups: { story: "Demo", weather: "Weather", fault: "Faults" },
    dots: "Dots: lamps S3 · S2 · S1 once the scenario settles.",
    endsOn: (s3: string, s2: string, s1: string) => `ends on S3 ${s3}, S2 ${s2}, S1 ${s1}`,
  },
  scenario: {
    auto: {
      label: "Auto demo",
      text: "A 20-minute story that repeats: normal rain, heavy rain, blocked inlet, recovery, no rain.",
    },
    dry: { label: "No rain", text: "No water comes in. The infiltration pipe is empty and ready." },
    drizzle: { label: "Drizzle", text: "Little water comes in, and it soaks away at once." },
    normal: { label: "Normal rain", text: "Rain water flows in and soaks into the ground. The system works well." },
    heavy: {
      label: "Heavy rain",
      text: "Water comes in faster than it soaks away, so the infiltration pipe fills up.",
    },
    "inlet-blocked": {
      label: "Inlet blocked",
      text: "Water is in the gutter but does not flow in, so the inlet needs cleaning.",
    },
    "infiltration-blocked": {
      label: "Infiltration clogged with sediment",
      text: "Sediment blocks the holes, so water cannot soak away and the pipe stays full.",
    },
    recovery: { label: "Recovery", text: "The inlet is clear again and water soaks away as before." },
  } satisfies Record<ScenarioId | "recovery", { label: string; text: string }>,

  tech: {
    status: {
      connecting: { title: "Connecting…", detail: "Opening the Realtime channel" },
      realtime: { title: "Live", detail: "Realtime connected, new rows arrive at once" },
      polling: { title: "Refetching", detail: "Realtime not connected, refetching every 30 s" },
      offline: { title: "Offline", detail: "No internet; reconnects by itself when it returns" },
      off: { title: "Live off", detail: "Simulation selected; Supabase is not used" },
      unconfigured: { title: "Not configured", detail: "Supabase environment variables are missing" },
    } satisfies Record<ConnectionStatus, { title: string; detail: string }>,
    connection: "Live connection",
    error: (e: string) => `Error: ${e}`,
    noRowsYet: "No rows yet",
    rowsInMemory: "Rows in memory",
    last60: "Last 60 minutes",
    since: (time: string) => `Since ${time}`,
    noneActive: "None active",
    onlySinceStart: "Only rows since the start are shown",
    pressStart: "Choose Live, then Start session",
    liveOff: "Live is off or not configured",
    showing: "Showing",
    liveData: "Live data",
    generated: "Generated every 5 s",
    table: "table readings",
    lastRows: (n: number) => `Last ${n} rows`,
    simulation: "simulation",
  },
};

export type Messages = typeof en;

const id: Messages = {
  tag: "id-ID",
  language: "Bahasa",

  subtitle: { exhibition: "Pipa resapan horizontal", tech: "Teknis" },
  link: { tech: "Teknis", exhibition: "Pameran" },
  lastData: "Data terakhir",
  noDataYet: "Belum ada data",
  at: (time) => `pukul ${time}`,
  ago: (ms) => {
    const s = Math.max(0, Math.round(ms / 1000));
    if (s < 2) return "baru saja";
    if (s < 60) return `${s} detik lalu`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m} menit lalu`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h} jam lalu`;
    return `${Math.floor(h / 24)} hari lalu`;
  },

  mode: { label: "Sumber data", live: "Live", simulation: "Simulasi" },

  session: {
    start: "Mulai sesi",
    starting: "Memulai…",
    name: "Sesi",
    stop: "Stop",
    stopping: "Menghentikan…",
    tapAgain: "Ketuk lagi untuk stop",
    duration: (ms) => {
      const m = Math.max(0, Math.floor(ms / 60_000));
      return m < 60 ? `${m} mnt` : `${Math.floor(m / 60)} j ${m % 60} mnt`;
    },
    band: "Sesi:",
  },

  fallback: {
    title: "Data live tidak tersedia, menampilkan simulasi.",
    recovers: "Layar kembali ke data live dengan sendirinya.",
    notConfigured: "Supabase belum dikonfigurasi.",
    noSession: "Tidak ada sesi aktif. Pilih Live untuk memulai sesi.",
    unreachable: (error) => `Supabase tidak terjangkau: ${error}`,
    waitingFirst: (time) => `Sesi dimulai pukul ${time}; menunggu data pertama.`,
    noRows: "Tabel readings masih kosong.",
    stopped: (time) => `Data live berhenti pukul ${time}.`,
  },
  waiting: {
    unreachable: (error) => `Supabase tidak terjangkau: ${error}.`,
    everyMinute: "Alat mengirim data setiap menit.",
    startSession: "Tekan Mulai sesi untuk menampilkan data live.",
    simulationIn: (s) => `Simulasi ditampilkan dalam ${s} dtk jika data live tidak masuk.`,
  },
  notice: {
    connecting: "Menghubungkan…",
    waitingFirst: "Menunggu data pertama",
    noSession: "Belum ada sesi aktif",
    startingSimulation: "Memulai simulasi…",
    firstHint: "Layar diperbarui sendiri begitu alat mengirim data pertamanya.",
  },
  stale: {
    stoppedAt: (time) => `Data berhenti pukul ${time}`,
    lastKnownValues: "menampilkan nilai terakhir",
    badge: "Nilai terakhir",
  },

  sensor: { s3_cm: "Talang", s2_cm: "Pipa inlet", s1_cm: "Pipa resapan" },
  color: { hijau: "Hijau", kuning: "Kuning", merah: "Merah" },
  lamp: {
    s3_cm: {
      title: "Sumber air",
      hijau: "Ada sumber air",
      kuning: "Sumber air sedikit",
      merah: "Tidak ada sumber air",
    },
    s2_cm: {
      title: "Aliran masuk",
      hijau: "Air mengalir masuk",
      kuning: "Aliran masuk lemah",
      merah: "Tidak ada air masuk",
    },
    s1_cm: {
      title: "Resapan",
      hijau: "Resapan bagus",
      kuning: "Resapan cukup",
      merah: "Resapan buruk",
    },
  },
  noData: "Belum ada bacaan",
  level: (sensor) => `Tinggi air ${sensor}`,

  model: {
    live: "Model live",
    title: "Model",
    simulation: "Simulasi",
    every: (s) => (s % 60 === 0 ? `Data baru tiap ${s / 60 === 1 ? "menit" : `${s / 60} menit`}.` : `Data baru tiap ${s} detik.`),
    aria: "Tampak samping model: talang dengan S3, pipa inlet dengan S2, pipa resapan dengan S1 dan pipa berlubang di dalam bak, dengan tinggi air saat ini",
    perforated: "Pipa berlubang",
    pump: "Pompa",
  },
  rain: { title: "Curah hujan", total: "Total", intensity: "Intensitas", totalNote: "60 menit terakhir", totalSinceSim: "Sejak simulasi dimulai", intensityNote: "1 menit terakhir × 60" },
  history: {
    title: "Riwayat",
    lastHour: "1 jam terakhir",
    thisSession: "sesi ini",
    of: (sensor) => `Riwayat ${sensor}`,
  },

  scenarioMenu: {
    label: "Skenario",
    groups: { story: "Demo", weather: "Cuaca", fault: "Gangguan" },
    dots: "Titik: lampu S3 · S2 · S1 setelah skenario stabil.",
    endsOn: (s3, s2, s1) => `berakhir di S3 ${s3}, S2 ${s2}, S1 ${s1}`,
  },
  scenario: {
    auto: {
      label: "Demo otomatis",
      text: "Cerita 20 menit yang berulang: hujan normal, hujan deras, inlet tersumbat, pulih, tidak hujan.",
    },
    dry: { label: "Tidak hujan", text: "Tidak ada air masuk. Pipa resapan kosong dan siap menampung." },
    drizzle: { label: "Gerimis", text: "Air yang masuk sedikit dan langsung meresap." },
    normal: { label: "Hujan normal", text: "Air hujan masuk dan meresap ke tanah. Sistem bekerja baik." },
    heavy: {
      label: "Hujan deras",
      text: "Air masuk lebih cepat daripada resapannya, sehingga pipa resapan terisi.",
    },
    "inlet-blocked": {
      label: "Inlet tersumbat",
      text: "Ada air di talang tetapi tidak masuk. Inlet perlu dibersihkan.",
    },
    "infiltration-blocked": {
      label: "Resapan tersumbat sedimen",
      text: "Sedimen menutup lubang resapan, sehingga air tidak meresap dan pipa tetap penuh.",
    },
    recovery: { label: "Pulih", text: "Inlet sudah bersih lagi dan air meresap seperti semula." },
  },

  tech: {
    status: {
      connecting: { title: "Menghubungkan…", detail: "Membuka kanal Realtime" },
      realtime: { title: "Live", detail: "Realtime terhubung, baris baru langsung masuk" },
      polling: { title: "Mengambil ulang", detail: "Realtime tidak terhubung, mengambil ulang tiap 30 dtk" },
      offline: { title: "Offline", detail: "Tidak ada internet; tersambung sendiri saat kembali" },
      off: { title: "Live mati", detail: "Simulasi dipilih; Supabase tidak dipakai" },
      unconfigured: { title: "Belum dikonfigurasi", detail: "Variabel lingkungan Supabase belum diisi" },
    },
    connection: "Koneksi live",
    error: (e) => `Galat: ${e}`,
    noRowsYet: "Belum ada baris",
    rowsInMemory: "Baris di memori",
    last60: "60 menit terakhir",
    since: (time) => `Sejak ${time}`,
    noneActive: "Tidak ada yang aktif",
    onlySinceStart: "Hanya baris sejak sesi dimulai yang ditampilkan",
    pressStart: "Pilih Live, lalu Mulai sesi",
    liveOff: "Live mati atau belum dikonfigurasi",
    showing: "Menampilkan",
    liveData: "Data live",
    generated: "Dibuat tiap 5 dtk",
    table: "tabel readings",
    lastRows: (n) => `${n} baris terakhir`,
    simulation: "simulasi",
  },
};

export const MESSAGES: Record<Locale, Messages> = { en, id };
