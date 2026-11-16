/**
 * Tantangan Cerita (V6) untuk Anak SD.
 *
 * Sistem yang menentukan jenis cerita hari ini beserta tiga pertanyaan pemandu, jadi anak tidak perlu memilih
 * kategori, membaca daftar ide, lalu mengisi kotak kosong yang panjang. Anak cukup menjawab satu pertanyaan
 * pendek di tiap langkah; jawabannya digabung menjadi satu cerita. Berkas murni (tanpa React).
 */
import type { StoryCategory } from "@/lib/family-types";
import type { GlyphName } from "@/components/illustrations/GlyphIcons";
import { hashString } from "@/lib/quest-engine";

export interface StoryStep {
  /** Pertanyaan yang diucapkan Kak Lumi. */
  ask: string;
  /** Awal kalimat yang bisa diketuk supaya anak tidak mulai dari kosong. */
  starter: string;
}

export interface StoryChallenge {
  id: string;
  category: StoryCategory;
  icon: GlyphName;
  /** Nama tantangan, singkat. */
  title: string;
  /** Ajakan pembuka dari Kak Lumi. */
  intro: string;
  steps: readonly [StoryStep, StoryStep, StoryStep];
  /** Saran judul yang bisa diketuk. */
  titleIdeas: readonly string[];
}

/** Minimal kata per jawaban; tiga jawaban = memenuhi syarat 30 kata cerita. */
export const WORDS_PER_STEP = 10;

const CHALLENGE_BANK: readonly StoryChallenge[] = [
  {
    id: "act-pagi", category: "activity", icon: "sun", title: "Pagiku Hari Ini",
    intro: "Aku penasaran, pagimu tadi seperti apa? Ceritakan ya!",
    steps: [
      { ask: "Apa yang kamu lakukan setelah bangun tidur tadi pagi?", starter: "Tadi pagi setelah bangun tidur aku " },
      { ask: "Apa sarapanmu, dan siapa yang menemanimu?", starter: "Aku sarapan " },
      { ask: "Bagian pagi mana yang paling kamu suka? Kenapa?", starter: "Yang paling aku suka adalah " },
    ],
    titleIdeas: ["Pagiku yang Seru", "Cerita Pagi Hari Ini", "Bangun Pagi"],
  },
  {
    id: "act-main", category: "activity", icon: "gamepad", title: "Waktu Bermain",
    intro: "Hari ini kamu main apa? Aku mau dengar!",
    steps: [
      { ask: "Permainan apa yang kamu mainkan hari ini?", starter: "Hari ini aku bermain " },
      { ask: "Kamu bermain dengan siapa dan di mana?", starter: "Aku bermain bersama " },
      { ask: "Apa kejadian paling lucu atau seru saat bermain?", starter: "Yang paling seru adalah ketika " },
    ],
    titleIdeas: ["Bermain Bersama Teman", "Hari Bermainku", "Permainan Paling Seru"],
  },
  {
    id: "act-bantu", category: "activity", icon: "thumbs_up", title: "Aku Membantu",
    intro: "Kamu anak baik! Hari ini kamu membantu siapa?",
    steps: [
      { ask: "Siapa yang kamu bantu hari ini, dan membantu apa?", starter: "Hari ini aku membantu " },
      { ask: "Bagaimana caramu membantunya? Ceritakan urutannya.", starter: "Pertama-tama aku " },
      { ask: "Apa kata orang yang kamu bantu, dan bagaimana rasanya?", starter: "Setelah itu dia berkata " },
    ],
    titleIdeas: ["Aku Membantu di Rumah", "Kebaikan Kecilku", "Senangnya Membantu"],
  },
  {
    id: "act-makan", category: "activity", icon: "bento", title: "Makanan Enak",
    intro: "Hmm, aku lapar! Kamu makan apa hari ini?",
    steps: [
      { ask: "Makanan apa yang paling enak hari ini?", starter: "Makanan paling enak hari ini adalah " },
      { ask: "Siapa yang membuat atau membelikannya? Rasanya seperti apa?", starter: "Makanan itu dibuat oleh " },
      { ask: "Kalau kamu jadi koki, kamu mau memasak apa untuk keluargamu?", starter: "Kalau aku jadi koki, aku akan memasak " },
    ],
    titleIdeas: ["Makanan Kesukaanku", "Makan Enak Hari Ini", "Koki Cilik"],
  },
  {
    id: "sch-baru", category: "school", icon: "bulb", title: "Hal Baru di Sekolah",
    intro: "Kamu belajar apa di sekolah? Ajari aku juga dong!",
    steps: [
      { ask: "Pelajaran apa yang kamu pelajari hari ini?", starter: "Hari ini di sekolah aku belajar " },
      { ask: "Hal baru apa yang sekarang kamu tahu?", starter: "Sekarang aku tahu bahwa " },
      { ask: "Bagian mana yang masih sulit, dan siapa yang bisa membantumu?", starter: "Yang masih sulit bagiku adalah " },
    ],
    titleIdeas: ["Pelajaran Hari Ini", "Hal Baru yang Kupelajari", "Belajar di Sekolah"],
  },
  {
    id: "sch-teman", category: "school", icon: "users", title: "Teman Sekolahku",
    intro: "Ceritakan tentang temanmu di sekolah ya!",
    steps: [
      { ask: "Siapa teman yang bersamamu hari ini?", starter: "Hari ini aku bersama temanku " },
      { ask: "Apa yang kalian lakukan bersama di sekolah?", starter: "Kami berdua " },
      { ask: "Kenapa kamu senang berteman dengannya?", starter: "Aku senang berteman dengannya karena " },
    ],
    titleIdeas: ["Sahabatku di Sekolah", "Teman Baikku", "Bermain di Sekolah"],
  },
  {
    id: "sch-guru", category: "school", icon: "books", title: "Guruku Hebat",
    intro: "Gurumu mengajar apa hari ini? Aku ingin tahu.",
    steps: [
      { ask: "Siapa guru yang mengajar hari ini, dan mengajar apa?", starter: "Hari ini guruku " },
      { ask: "Apa yang dilakukan gurumu supaya pelajaran jadi seru?", starter: "Supaya pelajaran seru, guruku " },
      { ask: "Apa yang ingin kamu katakan kepada gurumu?", starter: "Aku ingin berkata kepada guruku bahwa " },
    ],
    titleIdeas: ["Guruku yang Baik", "Belajar Bersama Guru", "Terima Kasih, Guru"],
  },
  {
    id: "sch-istirahat", category: "school", icon: "backpack", title: "Jam Istirahat",
    intro: "Jam istirahat pasti seru. Kamu ngapain saja?",
    steps: [
      { ask: "Apa yang kamu lakukan saat jam istirahat?", starter: "Saat jam istirahat aku " },
      { ask: "Bekal atau jajanan apa yang kamu makan?", starter: "Aku makan " },
      { ask: "Apa hal paling menyenangkan saat istirahat tadi?", starter: "Hal paling menyenangkan tadi adalah " },
    ],
    titleIdeas: ["Jam Istirahat yang Seru", "Bekalku Hari Ini", "Istirahat di Sekolah"],
  },
  {
    id: "emo-hari", category: "emotion", icon: "smile", title: "Perasaanku Hari Ini",
    intro: "Semua perasaan itu boleh. Pilih perasaanmu, lalu ceritakan padaku.",
    steps: [
      { ask: "Kapan kamu merasa seperti itu hari ini?", starter: "Aku merasa begitu ketika " },
      { ask: "Apa yang membuatmu merasa seperti itu?", starter: "Aku merasa begitu karena " },
      { ask: "Apa yang kamu lakukan setelahnya, atau yang ingin kamu lakukan?", starter: "Setelah itu aku " },
    ],
    titleIdeas: ["Perasaanku Hari Ini", "Cerita dari Hatiku", "Hari yang Penuh Rasa"],
  },
  {
    id: "emo-sayang", category: "emotion", icon: "heart", title: "Aku Disayang",
    intro: "Siapa yang membuatmu merasa disayang hari ini? Pilih perasaanmu dulu ya.",
    steps: [
      { ask: "Siapa yang baik kepadamu hari ini?", starter: "Hari ini yang baik kepadaku adalah " },
      { ask: "Apa yang dia lakukan untukmu?", starter: "Dia " },
      { ask: "Apa yang ingin kamu lakukan untuk membalas kebaikannya?", starter: "Aku ingin membalas kebaikannya dengan " },
    ],
    titleIdeas: ["Aku Disayang", "Orang Baik di Sekitarku", "Terima Kasih Sudah Baik"],
  },
  {
    id: "emo-berani", category: "emotion", icon: "shield", title: "Aku Berani",
    intro: "Pernah takut lalu jadi berani? Pilih perasaanmu, lalu cerita ya.",
    steps: [
      { ask: "Hal apa yang hari ini terasa sulit atau menakutkan?", starter: "Hari ini yang terasa sulit adalah " },
      { ask: "Apa yang kamu lakukan untuk menghadapinya?", starter: "Aku mencoba " },
      { ask: "Bagaimana perasaanmu setelah mencobanya?", starter: "Setelah mencoba, aku merasa " },
    ],
    titleIdeas: ["Aku Anak Berani", "Mencoba Hal Sulit", "Hari Aku Jadi Berani"],
  },
  {
    id: "emo-tenang", category: "emotion", icon: "wind", title: "Cara Aku Tenang",
    intro: "Kalau hatimu tidak enak, kamu biasanya ngapain? Pilih perasaanmu dulu.",
    steps: [
      { ask: "Apa yang hari ini membuat hatimu tidak enak?", starter: "Hari ini hatiku tidak enak karena " },
      { ask: "Apa yang kamu lakukan supaya lebih tenang?", starter: "Supaya lebih tenang, aku " },
      { ask: "Siapa yang bisa kamu ajak bercerita kalau sedih?", starter: "Kalau sedih, aku bisa bercerita kepada " },
    ],
    titleIdeas: ["Cara Aku Menenangkan Hati", "Saat Hatiku Tidak Enak", "Aku Bisa Tenang"],
  },
  {
    id: "img-terbang", category: "imagination", icon: "wand", title: "Kalau Aku Bisa Terbang",
    intro: "Ayo berkhayal! Bayangkan kamu punya sayap ajaib.",
    steps: [
      { ask: "Kalau kamu bisa terbang, kamu mau pergi ke mana?", starter: "Kalau aku bisa terbang, aku akan pergi ke " },
      { ask: "Apa saja yang kamu lihat dari atas langit?", starter: "Dari atas langit aku melihat " },
      { ask: "Siapa yang kamu ajak, dan apa yang kalian lakukan di sana?", starter: "Aku mengajak " },
    ],
    titleIdeas: ["Terbang ke Langit", "Sayap Ajaibku", "Petualangan di Awan"],
  },
  {
    id: "img-hewan", category: "imagination", icon: "paw", title: "Hewan yang Bisa Bicara",
    intro: "Bayangkan ada hewan yang bisa bicara denganmu. Seru, kan?",
    steps: [
      { ask: "Hewan apa yang bisa bicara itu, dan siapa namanya?", starter: "Pada suatu hari ada seekor " },
      { ask: "Apa yang dia katakan kepadamu?", starter: "Hewan itu berkata kepadaku, " },
      { ask: "Petualangan apa yang kalian lakukan bersama?", starter: "Lalu kami berdua " },
    ],
    titleIdeas: ["Sahabatku Hewan Ajaib", "Hewan yang Bisa Bicara", "Petualangan Bersama Hewan"],
  },
  {
    id: "img-robot", category: "imagination", icon: "bolt", title: "Robot Kecilku",
    intro: "Kalau kamu punya robot kecil, dia bisa apa ya?",
    steps: [
      { ask: "Seperti apa bentuk robotmu, dan siapa namanya?", starter: "Aku punya robot kecil bernama " },
      { ask: "Apa saja yang bisa dilakukan robotmu?", starter: "Robotku bisa " },
      { ask: "Kejadian lucu apa yang terjadi bersama robotmu?", starter: "Suatu hari robotku " },
    ],
    titleIdeas: ["Robot Kecilku", "Sahabat Robot", "Robot yang Lucu"],
  },
  {
    id: "img-pulau", category: "imagination", icon: "beach", title: "Pulau Rahasia",
    intro: "Kamu menemukan pulau rahasia! Ada apa di sana?",
    steps: [
      { ask: "Bagaimana caramu sampai ke pulau rahasia itu?", starter: "Aku sampai ke pulau rahasia dengan " },
      { ask: "Apa saja yang ada di pulau itu?", starter: "Di pulau itu ada " },
      { ask: "Harta atau kejutan apa yang kamu temukan?", starter: "Lalu aku menemukan " },
    ],
    titleIdeas: ["Pulau Rahasiaku", "Harta di Pulau Ajaib", "Petualangan ke Pulau"],
  },
  /* ── V6.1: 36 tantangan tambahan, termasuk 8 "Kasus" untuk detektif cilik ── */
  {
    id: "act-hujan", category: "activity", icon: "wave", title: "Saat Hujan Turun",
    intro: "Hujan turun! Apa yang kamu lakukan saat hujan?",
    steps: [
      { ask: "Apa yang kamu lihat dan dengar ketika hujan turun?", starter: "Ketika hujan turun aku melihat " },
      { ask: "Apa yang kamu lakukan di rumah saat hujan?", starter: "Saat hujan aku " },
      { ask: "Apa yang paling kamu suka dari hari hujan? Kenapa?", starter: "Aku suka hari hujan karena " },
    ],
    titleIdeas: ["Hari Hujan", "Suara Hujan di Rumah", "Hujan yang Seru"],
  },
  {
    id: "act-akhirpekan", category: "activity", icon: "sun", title: "Akhir Pekanku",
    intro: "Hari libur itu seru! Kamu ke mana saja?",
    steps: [
      { ask: "Apa yang kamu lakukan di hari libur kemarin?", starter: "Di hari libur aku " },
      { ask: "Siapa saja yang bersamamu saat itu?", starter: "Aku bersama " },
      { ask: "Apa yang ingin kamu lakukan di libur berikutnya?", starter: "Libur berikutnya aku ingin " },
    ],
    titleIdeas: ["Liburanku", "Akhir Pekan yang Seru", "Hari Libur Bersama Keluarga"],
  },
  {
    id: "act-masak", category: "activity", icon: "bento", title: "Memasak Bersama",
    intro: "Wah, wangi sekali! Kamu ikut membuat makanan apa?",
    steps: [
      { ask: "Makanan atau minuman apa yang pernah kamu bantu buat?", starter: "Aku pernah membantu membuat " },
      { ask: "Apa saja bahan dan langkah yang kamu ingat?", starter: "Bahannya adalah " },
      { ask: "Bagaimana rasanya, dan siapa yang ikut makan?", starter: "Rasanya " },
    ],
    titleIdeas: ["Koki Kecil", "Memasak di Dapur", "Masakan Buatanku"],
  },
  {
    id: "act-olahraga", category: "activity", icon: "bike", title: "Bergerak Seru",
    intro: "Badan sehat kalau banyak bergerak! Kamu suka olahraga apa?",
    steps: [
      { ask: "Olahraga atau gerakan apa yang kamu lakukan hari ini?", starter: "Hari ini aku " },
      { ask: "Di mana dan dengan siapa kamu melakukannya?", starter: "Aku melakukannya di " },
      { ask: "Bagaimana rasanya badanmu setelah bergerak?", starter: "Setelah itu badanku terasa " },
    ],
    titleIdeas: ["Olahraga Favoritku", "Hari yang Sehat", "Ayo Bergerak"],
  },
  {
    id: "act-rumah", category: "activity", icon: "house", title: "Sudut Favorit di Rumah",
    intro: "Setiap rumah punya tempat ternyaman. Punyamu di mana?",
    steps: [
      { ask: "Tempat mana di rumah yang paling kamu suka?", starter: "Tempat yang paling aku suka di rumah adalah " },
      { ask: "Apa saja yang ada di tempat itu?", starter: "Di sana ada " },
      { ask: "Apa yang biasa kamu lakukan di sana?", starter: "Di sana aku biasanya " },
    ],
    titleIdeas: ["Sudut Favoritku", "Tempat Ternyaman", "Rumahku"],
  },
  {
    id: "act-jalan", category: "activity", icon: "map", title: "Jalan-jalan",
    intro: "Kamu pernah pergi ke tempat yang seru? Ceritakan dong!",
    steps: [
      { ask: "Ke mana kamu pergi, dan naik apa?", starter: "Aku pergi ke " },
      { ask: "Apa saja yang kamu lihat di perjalanan atau di sana?", starter: "Di sana aku melihat " },
      { ask: "Apa yang paling kamu ingat dari perjalanan itu?", starter: "Yang paling aku ingat adalah " },
    ],
    titleIdeas: ["Perjalananku", "Jalan-jalan Seru", "Pergi Bersama Keluarga"],
  },
  {
    id: "act-hewan", category: "activity", icon: "paw", title: "Hewan di Sekitarku",
    intro: "Aku suka hewan! Hewan apa yang kamu temui?",
    steps: [
      { ask: "Hewan apa yang kamu lihat hari ini atau baru-baru ini?", starter: "Aku melihat seekor " },
      { ask: "Seperti apa bentuk, warna, dan suaranya?", starter: "Hewan itu berwarna " },
      { ask: "Apa yang hewan itu lakukan, dan apa yang kamu lakukan?", starter: "Hewan itu sedang " },
    ],
    titleIdeas: ["Hewan yang Kutemui", "Teman Berkaki Empat", "Hewan di Dekat Rumah"],
  },
  {
    id: "act-tabung", category: "activity", icon: "piggy", title: "Menabung Hari Ini",
    intro: "Menabung itu hebat! Ceritakan tabunganmu.",
    steps: [
      { ask: "Dari mana uang yang kamu tabung, dan berapa?", starter: "Aku menabung uang dari " },
      { ask: "Untuk apa kamu menabung?", starter: "Aku menabung supaya bisa " },
      { ask: "Bagaimana caramu supaya tidak boros?", starter: "Supaya tidak boros aku " },
    ],
    titleIdeas: ["Tabunganku", "Aku Rajin Menabung", "Impian dari Celengan"],
  },
  {
    id: "sch-pelajaran", category: "school", icon: "book_open", title: "Pelajaran Favorit",
    intro: "Pelajaran apa yang paling kamu tunggu?",
    steps: [
      { ask: "Pelajaran apa yang paling kamu suka?", starter: "Pelajaran yang paling aku suka adalah " },
      { ask: "Apa yang kamu pelajari di pelajaran itu hari ini?", starter: "Hari ini aku belajar tentang " },
      { ask: "Kenapa pelajaran itu terasa menyenangkan?", starter: "Pelajaran itu menyenangkan karena " },
    ],
    titleIdeas: ["Pelajaran Favoritku", "Belajar Itu Seru", "Hari Ini Aku Belajar"],
  },
  {
    id: "sch-kelas", category: "school", icon: "house", title: "Kelasku",
    intro: "Aku belum pernah melihat kelasmu. Seperti apa ya?",
    steps: [
      { ask: "Seperti apa ruang kelasmu?", starter: "Ruang kelasku " },
      { ask: "Kamu duduk di mana dan di sebelah siapa?", starter: "Aku duduk di " },
      { ask: "Apa yang membuat kelasmu terasa nyaman?", starter: "Kelasku nyaman karena " },
    ],
    titleIdeas: ["Ruang Kelasku", "Kelas yang Nyaman", "Tempat Dudukku"],
  },
  {
    id: "sch-kantin", category: "school", icon: "coin", title: "Jajan di Kantin",
    intro: "Uang jajanmu dipakai untuk apa hari ini?",
    steps: [
      { ask: "Apa yang kamu beli di kantin atau warung sekolah?", starter: "Hari ini aku membeli " },
      { ask: "Berapa harganya, dan berapa sisa uangmu?", starter: "Harganya " },
      { ask: "Bagaimana caramu memilih jajanan yang baik?", starter: "Aku memilih jajanan yang " },
    ],
    titleIdeas: ["Jajan di Sekolah", "Uang Jajanku", "Kantin Sekolah"],
  },
  {
    id: "sch-kelompok", category: "school", icon: "users", title: "Tugas Kelompok",
    intro: "Bekerja sama itu asyik! Ceritakan kelompokmu.",
    steps: [
      { ask: "Tugas kelompok apa yang kamu kerjakan?", starter: "Kami mengerjakan tugas tentang " },
      { ask: "Siapa saja teman kelompokmu, dan apa tugasmu?", starter: "Teman kelompokku adalah " },
      { ask: "Apa yang kamu pelajari dari bekerja sama?", starter: "Dari kerja kelompok aku belajar bahwa " },
    ],
    titleIdeas: ["Kelompokku Kompak", "Bekerja Sama", "Tugas Bersama Teman"],
  },
  {
    id: "sch-lomba", category: "school", icon: "trophy", title: "Lomba di Sekolah",
    intro: "Kamu pernah ikut lomba? Aku mau dengar!",
    steps: [
      { ask: "Lomba apa yang pernah kamu ikuti atau tonton?", starter: "Aku pernah mengikuti lomba " },
      { ask: "Bagaimana persiapan dan jalannya lomba itu?", starter: "Sebelum lomba aku " },
      { ask: "Apa yang kamu rasakan setelah lomba selesai?", starter: "Setelah lomba selesai aku merasa " },
    ],
    titleIdeas: ["Hari Lomba", "Aku Ikut Lomba", "Semangat Juara"],
  },
  {
    id: "sch-buku", category: "school", icon: "books", title: "Buku yang Kubaca",
    intro: "Membaca membuka dunia baru. Buku apa yang kamu baca?",
    steps: [
      { ask: "Buku atau cerita apa yang baru kamu baca?", starter: "Aku membaca buku tentang " },
      { ask: "Siapa tokohnya, dan apa yang terjadi?", starter: "Tokohnya adalah " },
      { ask: "Bagian mana yang paling kamu suka?", starter: "Bagian yang paling aku suka adalah ketika " },
    ],
    titleIdeas: ["Buku Kesukaanku", "Cerita yang Kubaca", "Petualangan dalam Buku"],
  },
  {
    id: "sch-cita", category: "school", icon: "bulb", title: "Cita-citaku",
    intro: "Kalau sudah besar, kamu ingin menjadi apa?",
    steps: [
      { ask: "Kamu ingin menjadi apa saat besar nanti?", starter: "Kalau sudah besar aku ingin menjadi " },
      { ask: "Kenapa kamu memilih cita-cita itu?", starter: "Aku memilihnya karena " },
      { ask: "Apa yang bisa kamu lakukan mulai sekarang?", starter: "Mulai sekarang aku akan " },
    ],
    titleIdeas: ["Cita-citaku", "Saat Aku Besar Nanti", "Mimpi Besarku"],
  },
  {
    id: "sch-pr", category: "school", icon: "pen", title: "Mengerjakan PR",
    intro: "PR selesai itu lega! Bagaimana caramu mengerjakannya?",
    steps: [
      { ask: "PR apa yang kamu kerjakan, dan kapan?", starter: "Aku mengerjakan PR " },
      { ask: "Bagian mana yang mudah, dan mana yang sulit?", starter: "Bagian yang mudah adalah " },
      { ask: "Siapa yang membantumu, dan apa yang kamu rasakan setelah selesai?", starter: "Setelah selesai aku merasa " },
    ],
    titleIdeas: ["PR-ku Selesai", "Belajar di Rumah", "Aku Rajin Belajar"],
  },
  {
    id: "emo-bangga", category: "emotion", icon: "trophy", title: "Aku Bangga",
    intro: "Pasti ada hal yang membuatmu bangga. Apa itu?",
    steps: [
      { ask: "Hal apa yang membuatmu bangga pada dirimu?", starter: "Aku bangga karena aku bisa " },
      { ask: "Bagaimana usahamu sampai berhasil?", starter: "Aku berusaha dengan cara " },
      { ask: "Siapa yang ikut senang, dan apa kata mereka?", starter: "Yang ikut senang adalah " },
    ],
    titleIdeas: ["Aku Bangga", "Usahaku Berhasil", "Hari yang Membanggakan"],
  },
  {
    id: "emo-maaf", category: "emotion", icon: "heart", title: "Meminta Maaf",
    intro: "Meminta maaf itu berani. Kamu pernah melakukannya?",
    steps: [
      { ask: "Kapan kamu pernah berbuat salah kepada seseorang?", starter: "Aku pernah berbuat salah ketika " },
      { ask: "Bagaimana caramu meminta maaf?", starter: "Aku meminta maaf dengan " },
      { ask: "Bagaimana perasaanmu setelah berbaikan?", starter: "Setelah berbaikan aku merasa " },
    ],
    titleIdeas: ["Aku Minta Maaf", "Berbaikan Lagi", "Belajar dari Salah"],
  },
  {
    id: "emo-takut", category: "emotion", icon: "shield", title: "Saat Aku Takut",
    intro: "Semua orang pernah takut, aku juga! Kamu takut apa?",
    steps: [
      { ask: "Apa yang pernah membuatmu takut?", starter: "Aku pernah takut pada " },
      { ask: "Apa yang kamu rasakan di badanmu saat takut?", starter: "Saat takut badanku terasa " },
      { ask: "Apa atau siapa yang membuatmu merasa aman lagi?", starter: "Aku merasa aman lagi ketika " },
    ],
    titleIdeas: ["Aku Tidak Takut Lagi", "Saat Aku Takut", "Menjadi Berani"],
  },
  {
    id: "emo-terimakasih", category: "emotion", icon: "gift", title: "Terima Kasih",
    intro: "Hari ini kamu ingin berterima kasih kepada siapa?",
    steps: [
      { ask: "Kepada siapa kamu ingin berterima kasih?", starter: "Aku ingin berterima kasih kepada " },
      { ask: "Apa kebaikan yang ia lakukan untukmu?", starter: "Ia sudah " },
      { ask: "Bagaimana caramu membalas kebaikannya?", starter: "Aku akan membalasnya dengan " },
    ],
    titleIdeas: ["Terima Kasih", "Kebaikan Hari Ini", "Orang Baik di Dekatku"],
  },
  {
    id: "emo-rindu", category: "emotion", icon: "letter", title: "Aku Rindu",
    intro: "Rindu itu tanda sayang. Kamu rindu siapa?",
    steps: [
      { ask: "Siapa atau apa yang sedang kamu rindukan?", starter: "Aku rindu pada " },
      { ask: "Kenangan apa yang kamu ingat bersamanya?", starter: "Aku ingat ketika kami " },
      { ask: "Apa yang ingin kamu katakan kalau bertemu lagi?", starter: "Kalau bertemu lagi aku ingin bilang " },
    ],
    titleIdeas: ["Aku Rindu", "Kenangan Manis", "Sampai Bertemu Lagi"],
  },
  {
    id: "emo-kesal", category: "emotion", icon: "flame", title: "Saat Aku Kesal",
    intro: "Kesal itu wajar. Yuk ceritakan supaya lega.",
    steps: [
      { ask: "Hal apa yang membuatmu kesal?", starter: "Aku kesal ketika " },
      { ask: "Apa yang kamu lakukan saat kesal?", starter: "Saat kesal aku " },
      { ask: "Cara apa yang membuat hatimu adem lagi?", starter: "Hatiku adem lagi setelah " },
    ],
    titleIdeas: ["Saat Aku Kesal", "Hati yang Adem", "Belajar Sabar"],
  },
  {
    id: "emo-tertawa", category: "emotion", icon: "smile", title: "Tertawa Lepas",
    intro: "Aku suka mendengar tawa! Apa yang membuatmu tertawa?",
    steps: [
      { ask: "Apa hal paling lucu yang terjadi belakangan ini?", starter: "Hal paling lucu adalah ketika " },
      { ask: "Siapa saja yang ikut tertawa bersamamu?", starter: "Yang ikut tertawa adalah " },
      { ask: "Bagaimana perasaanmu setelah tertawa bersama?", starter: "Setelah tertawa aku merasa " },
    ],
    titleIdeas: ["Hari Penuh Tawa", "Kejadian Lucu", "Tertawa Bersama"],
  },
  {
    id: "emo-sedih", category: "emotion", icon: "wave", title: "Saat Aku Sedih",
    intro: "Kalau sedih, bercerita bisa membuat lega. Aku dengarkan.",
    steps: [
      { ask: "Apa yang pernah membuatmu sedih?", starter: "Aku sedih ketika " },
      { ask: "Kepada siapa kamu bercerita saat sedih?", starter: "Aku bercerita kepada " },
      { ask: "Apa yang membuatmu tersenyum lagi?", starter: "Aku tersenyum lagi karena " },
    ],
    titleIdeas: ["Saat Aku Sedih", "Tersenyum Lagi", "Pelukan yang Hangat"],
  },
  {
    id: "kasus-celengan", category: "imagination", icon: "magnifier", title: "Kasus Celengan Kosong",
    intro: "Detektif cilik, ada kasus! Celengan tiba-tiba kosong.",
    steps: [
      { ask: "Di mana celengan itu, dan apa yang pertama kali kamu lihat?", starter: "Celengan itu ada di " },
      { ask: "Petunjuk apa saja yang kamu temukan?", starter: "Aku menemukan petunjuk berupa " },
      { ask: "Siapa atau apa penyebabnya, dan bagaimana akhirnya?", starter: "Ternyata penyebabnya adalah " },
    ],
    titleIdeas: ["Kasus Celengan Kosong", "Detektif Celengan", "Misteri Koin yang Hilang"],
  },
  {
    id: "kasus-kue", category: "imagination", icon: "magnifier", title: "Kasus Kue yang Hilang",
    intro: "Kue di meja hilang sepotong! Ayo selidiki.",
    steps: [
      { ask: "Kue apa yang hilang, dan kapan kamu menyadarinya?", starter: "Kue yang hilang adalah " },
      { ask: "Jejak atau remah apa yang kamu ikuti?", starter: "Aku mengikuti jejak " },
      { ask: "Siapa pelakunya, dan apa yang kamu katakan kepadanya?", starter: "Pelakunya ternyata " },
    ],
    titleIdeas: ["Kasus Kue yang Hilang", "Jejak Remah Kue", "Detektif Dapur"],
  },
  {
    id: "kasus-jejak", category: "imagination", icon: "paw", title: "Kasus Jejak Kaki Misterius",
    intro: "Ada jejak kaki aneh di halaman. Milik siapa ya?",
    steps: [
      { ask: "Seperti apa bentuk dan ukuran jejak kaki itu?", starter: "Jejak kaki itu berbentuk " },
      { ask: "Ke mana jejak itu membawamu?", starter: "Jejak itu membawaku ke " },
      { ask: "Makhluk apa yang kamu temukan di ujung jejak?", starter: "Di ujung jejak aku menemukan " },
    ],
    titleIdeas: ["Jejak Kaki Misterius", "Mengikuti Jejak", "Tamu di Halaman"],
  },
  {
    id: "kasus-surat", category: "imagination", icon: "letter", title: "Kasus Surat Tanpa Nama",
    intro: "Ada surat tanpa nama di tasmu. Dari siapa?",
    steps: [
      { ask: "Apa isi surat itu, dan seperti apa tulisannya?", starter: "Isi surat itu adalah " },
      { ask: "Bagaimana caramu mencari tahu pengirimnya?", starter: "Aku mencari tahu dengan cara " },
      { ask: "Siapa pengirimnya, dan kenapa ia mengirim surat?", starter: "Pengirimnya ternyata " },
    ],
    titleIdeas: ["Surat Tanpa Nama", "Detektif Surat", "Pesan Rahasia"],
  },
  {
    id: "kasus-lampu", category: "imagination", icon: "bulb", title: "Kasus Lampu Berkedip",
    intro: "Lampu kamar berkedip sendiri setiap malam. Kenapa ya?",
    steps: [
      { ask: "Kapan lampu itu mulai berkedip, dan apa yang kamu rasakan?", starter: "Lampu itu mulai berkedip ketika " },
      { ask: "Apa saja yang kamu periksa untuk mencari penyebabnya?", starter: "Aku memeriksa " },
      { ask: "Apa penyebab sebenarnya, dan siapa yang memperbaikinya?", starter: "Ternyata lampu itu berkedip karena " },
    ],
    titleIdeas: ["Lampu yang Berkedip", "Misteri di Kamar", "Detektif Malam"],
  },
  {
    id: "kasus-sepatu", category: "imagination", icon: "question", title: "Kasus Sepatu Tertukar",
    intro: "Sepatumu tertukar di sekolah! Ayo cari tahu.",
    steps: [
      { ask: "Bagaimana kamu tahu sepatu itu bukan milikmu?", starter: "Aku tahu sepatu itu bukan milikku karena " },
      { ask: "Kepada siapa saja kamu bertanya?", starter: "Aku bertanya kepada " },
      { ask: "Bagaimana sepatumu akhirnya kembali?", starter: "Akhirnya sepatuku kembali setelah " },
    ],
    titleIdeas: ["Sepatu yang Tertukar", "Mencari Sepatuku", "Detektif Sekolah"],
  },
  {
    id: "kasus-peta", category: "imagination", icon: "map", title: "Kasus Peta Harta",
    intro: "Kamu menemukan peta tua di dalam buku. Ikuti petunjuknya!",
    steps: [
      { ask: "Seperti apa peta itu, dan tanda apa yang ada di dalamnya?", starter: "Peta itu bergambar " },
      { ask: "Rintangan apa yang kamu lewati saat mengikutinya?", starter: "Di perjalanan aku harus melewati " },
      { ask: "Harta apa yang ada di tanda silang, dan untuk apa kamu memakainya?", starter: "Di tanda silang aku menemukan " },
    ],
    titleIdeas: ["Peta Harta Karun", "Tanda Silang Merah", "Pemburu Harta Cilik"],
  },
  {
    id: "kasus-suara", category: "imagination", icon: "owl", title: "Kasus Suara di Malam Hari",
    intro: "Ada suara aneh di luar jendela. Berani menyelidiki?",
    steps: [
      { ask: "Seperti apa suara itu, dan kapan kamu mendengarnya?", starter: "Suara itu terdengar seperti " },
      { ask: "Apa yang kamu bawa dan lakukan untuk menyelidikinya?", starter: "Aku membawa " },
      { ask: "Dari mana asal suara itu sebenarnya?", starter: "Ternyata suara itu berasal dari " },
    ],
    titleIdeas: ["Suara di Malam Hari", "Misteri di Luar Jendela", "Detektif Pemberani"],
  },
  {
    id: "img-toko", category: "imagination", icon: "shop_bag", title: "Toko Ajaibku",
    intro: "Kalau kamu punya toko ajaib, apa yang kamu jual?",
    steps: [
      { ask: "Toko apa yang kamu buka, dan apa namanya?", starter: "Aku membuka toko bernama " },
      { ask: "Barang ajaib apa saja yang kamu jual, dan berapa harganya?", starter: "Di tokoku ada " },
      { ask: "Siapa pembeli pertamamu, dan apa yang ia beli?", starter: "Pembeli pertamaku adalah " },
    ],
    titleIdeas: ["Toko Ajaibku", "Pedagang Cilik", "Pembeli Pertama"],
  },
  {
    id: "img-bulan", category: "imagination", icon: "star", title: "Pergi ke Bulan",
    intro: "Roket sudah siap! Kita berangkat ke bulan.",
    steps: [
      { ask: "Apa yang kamu bawa di dalam roketmu?", starter: "Di dalam roket aku membawa " },
      { ask: "Apa yang kamu lihat saat sampai di bulan?", starter: "Sesampainya di bulan aku melihat " },
      { ask: "Siapa yang kamu temui, dan apa yang kalian lakukan?", starter: "Di sana aku bertemu " },
    ],
    titleIdeas: ["Perjalanan ke Bulan", "Astronaut Cilik", "Teman dari Bulan"],
  },
  {
    id: "img-semut", category: "imagination", icon: "sprout", title: "Sekecil Semut",
    intro: "Bayangkan badanmu mengecil jadi sekecil semut!",
    steps: [
      { ask: "Bagaimana rumahmu terlihat saat kamu sekecil semut?", starter: "Saat aku sekecil semut, rumahku terlihat " },
      { ask: "Petualangan apa yang kamu alami?", starter: "Aku berpetualang ke " },
      { ask: "Bagaimana caramu kembali ke ukuran semula?", starter: "Aku kembali besar setelah " },
    ],
    titleIdeas: ["Sekecil Semut", "Dunia yang Raksasa", "Petualangan Mungil"],
  },
  {
    id: "img-waktu", category: "imagination", icon: "clock", title: "Mesin Waktu",
    intro: "Mesin waktu menyala! Kamu mau pergi ke zaman apa?",
    steps: [
      { ask: "Ke zaman apa kamu pergi, dan kenapa?", starter: "Aku pergi ke zaman " },
      { ask: "Apa yang berbeda dari zaman sekarang?", starter: "Di zaman itu " },
      { ask: "Apa yang kamu bawa pulang sebagai kenang-kenangan?", starter: "Aku membawa pulang " },
    ],
    titleIdeas: ["Mesin Waktuku", "Pergi ke Masa Lalu", "Jalan-jalan ke Masa Depan"],
  },
];

const CATEGORY_ORDER: readonly StoryCategory[] = ["activity", "imagination", "school", "emotion"];

/**
 * Urutan tayang: jenis cerita diselang-seling (kegiatan, imajinasi, sekolah, perasaan, ...), supaya tombol
 * "Ganti Tantangan" selalu memberi jenis yang berbeda, bukan dua belas tantangan sejenis berturut-turut.
 */
export const STORY_CHALLENGES: readonly StoryChallenge[] = (() => {
  const piles = CATEGORY_ORDER.map((cat) => CHALLENGE_BANK.filter((c) => c.category === cat));
  const out: StoryChallenge[] = [];
  for (let i = 0; out.length < CHALLENGE_BANK.length; i++) {
    for (const pile of piles) if (pile[i]) out.push(pile[i]);
  }
  return out;
})();

/** Tantangan untuk `userId` pada tanggal `date`; `shift` = berapa kali anak menekan "Ganti tantangan". */
export function challengeFor(userId: string, date: string, shift = 0): StoryChallenge {
  const n = STORY_CHALLENGES.length;
  const base = hashString(`${userId}|${date}|story`) % n;
  return STORY_CHALLENGES[(((base + shift) % n) + n) % n];
}

/** Gabungkan tiga jawaban menjadi satu cerita (tiap jawaban diakhiri titik bila belum bertanda baca). */
export function joinAnswers(answers: readonly string[]): string {
  return answers
    .map((a) => a.trim())
    .filter(Boolean)
    .map((a) => (/[.!?…]$/u.test(a) ? a : `${a}.`))
    .join(" ");
}
