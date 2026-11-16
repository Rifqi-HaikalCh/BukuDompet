"use client";

/**
 * Chat Keluarga (Obrolan Pet): semua peran mengobrol dalam satu ruang.
 * Setiap gelembung chat muncul di samping Pet milik pengirim (lengkap dengan aksesorinya).
 * Riwayat ikut direset otomatis setiap 7 hari bersama Beranda Keluarga.
 *
 * Susunan panel:
 *  - Kepala: ilustrasi beranimasi + judul + deretan Pet anggota (warna identitas masing-masing).
 *  - Riwayat: pemisah tanggal, gelembung yang muncul memantul, tombol "pesan terbaru" saat digulir ke atas.
 *  - Penulis pesan: kolom yang melebar sendiri, baki emoji, pratinjau foto, penghitung huruf saat hampir penuh.
 */
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Send, ImagePlus, X, ChevronDown } from "@/components/illustrations/UiGlyphs";
import { useBukuDompetStore, type ProfileData } from "@/store/useBukuDompetStore";
import type { ChatMessage } from "@/lib/family-types";
import { useFamilyStore, shortName, feedCycleInfo } from "@/store/useFamilyStore";
import { CozyCard } from "@/components/ui/CozyPrimitives";
import { FamilyAvatar } from "@/components/family/FamilyAvatar";
import { identityColorFor } from "@/components/family/identity-colors";
import { TitleBadge } from "@/components/badges/TitleBadge";
import { PortalCardArt } from "@/components/portal/PortalCardArt";
import { convertImageToWebp, CHAT_WEBP_OPTIONS } from "@/lib/webp-converter";
import { localDateStr, addDaysStr, formatLocalDate, longDateLabel } from "@/lib/dates";
import { notify } from "@/lib/notify";
import { soundEffects } from "@/lib/sound-effects";
import { cn } from "@/lib/utils";

const MAX_LEN = 300;
const QUICK_EMOJI = ["😀", "😂", "🥰", "👍", "🙏", "🎉", "❤️", "😭", "😴", "🤔"];
const STARTERS = ["Halo semua!", "Lagi apa nih?", "Sudah catat kas hari ini?"];

/** Pesan yang hanya berisi 1-3 emoji ditampilkan besar tanpa terasa seperti teks. */
const EMOJI_ONLY = (() => {
  try {
    return new RegExp("^(?:\\p{Extended_Pictographic}|\\p{Emoji_Modifier}|\\uFE0F|\\u200D|\\s){1,14}$", "u");
  } catch {
    return null;
  }
})();

function clock(iso: string): string {
  return new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

function dayLabel(day: string, today: string): string {
  if (day === today) return "Hari ini";
  if (day === addDaysStr(today, -1)) return "Kemarin";
  return longDateLabel(day);
}

export function FamilyChat({ viewerId }: { viewerId: string }) {
  const profiles = useBukuDompetStore((s) => s.profiles);
  const chat = useFamilyStore((s) => s.chat);
  const sendChat = useFamilyStore((s) => s.sendChat);
  const cycleStart = useFamilyStore((s) => s.feedCycleStartDate);
  return <FamilyChatView viewerId={viewerId} profiles={profiles} chat={chat} daysLeft={feedCycleInfo(cycleStart).daysLeft} sendChat={sendChat} />;
}

/** Tampilan chat murni (tanpa store), supaya bisa dipratinjau dengan data contoh. */
export function FamilyChatView({
  viewerId,
  profiles,
  chat,
  daysLeft,
  sendChat,
}: {
  viewerId: string;
  profiles: ProfileData[];
  chat: ChatMessage[];
  daysLeft: number;
  sendChat: (authorId: string, text: string, imageDataUrl?: string) => boolean;
}) {
  const reduced = useReducedMotion();
  const [text, setText] = useState<string>("");
  const [image, setImage] = useState<string | null>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [zoom, setZoom] = useState<string | null>(null);
  const [emojiOpen, setEmojiOpen] = useState<boolean>(false);
  const [atBottom, setAtBottom] = useState<boolean>(true);
  const [unseen, setUnseen] = useState<number>(0);
  const [sentTick, setSentTick] = useState<number>(0);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  // Pesan yang sudah ada saat panel dibuka tidak ikut beranimasi; hanya pesan baru yang memantul masuk.
  const seenIds = useRef<Set<string> | null>(null);
  if (seenIds.current === null) seenIds.current = new Set(chat.map((m) => m.id));
  const lastCount = useRef<number>(chat.length);

  const today = localDateStr();
  const allIds = useMemo(() => profiles.map((p) => p.id), [profiles]);
  const participants = useMemo(() => {
    const ids = new Set(chat.map((m) => m.authorId));
    ids.add(viewerId);
    return profiles.filter((p) => ids.has(p.id));
  }, [chat, profiles, viewerId]);

  const scrollToBottom = (smooth: boolean) => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth && !reduced ? "smooth" : "auto" });
  };

  // Buka panel: langsung di pesan terbaru.
  useLayoutEffect(() => {
    scrollToBottom(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pesan baru: gulir bila pembaca memang sedang di bawah atau pesannya milik sendiri; selain itu hitung sebagai belum dibaca.
  useEffect(() => {
    const added = chat.length - lastCount.current;
    lastCount.current = chat.length;
    if (added <= 0) return;
    const last = chat[chat.length - 1];
    if (atBottom || last?.authorId === viewerId) {
      scrollToBottom(true);
      setUnseen(0);
    } else {
      setUnseen((n) => n + added);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chat.length]);

  const onScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 72;
    setAtBottom(near);
    if (near) setUnseen(0);
  };

  // Tutup pratinjau foto besar dengan tombol Escape.
  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom]);

  // Kolom pesan melebar mengikuti isi (maksimal ± 4 baris).
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [text]);

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      const res = await convertImageToWebp(file, CHAT_WEBP_OPTIONS);
      setImage(res.dataUrl);
    } catch (err) {
      notify.warn("Foto belum bisa dikirim", err instanceof Error ? err.message : "Foto gagal diproses.");
    } finally {
      setBusy(false);
    }
  };

  const canSend = !busy && (text.trim().length > 0 || image !== null);

  const submit = () => {
    if (!canSend) return;
    if (sendChat(viewerId, text, image ?? undefined)) {
      soundEffects.tactileClick();
      setText("");
      setImage(null);
      setEmojiOpen(false);
      setSentTick((n) => n + 1);
    }
  };

  const addEmoji = (e: string) => {
    soundEffects.tactileClick();
    setText((t) => (t.length + e.length <= MAX_LEN ? t + e : t));
    inputRef.current?.focus();
  };

  return (
    <CozyCard tone="white" className="p-0 overflow-hidden min-w-0">
      {/* Kepala panel */}
      <div className="relative px-3.5 sm:px-5 pt-3 pb-2.5 border-b-2 border-[#BCE3FF] bg-[#E3F4FF] overflow-hidden">
        <span aria-hidden="true" className="absolute -right-6 -top-10 w-36 h-36 rounded-full bg-white/50" />
        <span aria-hidden="true" className="absolute right-24 -bottom-10 w-24 h-24 rounded-full bg-white/40" />
        <div className="relative flex items-center gap-3 min-w-0">
          <PortalCardArt id="chat" active={chat.length === 0} className="block shrink-0 w-16 sm:w-20 -my-1" />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#12324D] leading-tight">Chat Keluarga</h2>
            <p className="text-xs font-bold text-[#1B4F7A] leading-snug">
              Pet kamu ikut bicara · {participants.length} anggota ngobrol
            </p>
          </div>
          <span
            title="Riwayat chat dibersihkan otomatis setiap 7 hari"
            className="shrink-0 px-2.5 py-1.5 rounded-2xl bg-white border-2 border-[#BCE3FF] border-b-[3px] text-center leading-none"
          >
            <span className="block font-display text-base font-extrabold text-[#1565C0] tabular-nums">{daysLeft}</span>
            <span className="block mt-0.5 text-[9px] font-display font-extrabold uppercase tracking-wide text-[#1B4F7A]">hari lagi reset</span>
          </span>
        </div>

        {participants.length > 0 && (
          <ul aria-label="Anggota dan warna gelembungnya" className="relative mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
            {participants.map((p, i) => {
              const c = identityColorFor(p.id, allIds);
              return (
                <motion.li
                  key={p.id}
                  initial={reduced ? false : { opacity: 0, y: 8, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 380, damping: 22, delay: 0.05 * i }}
                  style={{ backgroundColor: c.bg, borderColor: c.border, color: c.name }}
                  className="shrink-0 inline-flex items-center gap-1.5 pl-0.5 pr-2.5 py-0.5 rounded-full border-2 text-[11px] font-display font-extrabold"
                >
                  <FamilyAvatar profile={p} size={26} className="border-white" />
                  {p.id === viewerId ? "Kamu" : shortName(p.display_name)}
                </motion.li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Riwayat */}
      <div className="relative">
        <div
          ref={listRef}
          onScroll={onScroll}
          role="log"
          aria-live="polite"
          aria-label="Riwayat chat keluarga"
          style={{ backgroundImage: "radial-gradient(#EADFCB 1.2px, transparent 1.2px)", backgroundSize: "18px 18px" }}
          className="h-[min(60dvh,540px)] overflow-y-auto overflow-x-hidden overscroll-contain px-2.5 sm:px-4 py-3 bg-[#FBF8F1]"
        >
          {chat.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-2">
              <PortalCardArt id="chat" active className="block w-32" />
              <p className="font-display text-base font-extrabold text-[#3D352E]">Belum ada obrolan</p>
              <p className="max-w-xs text-sm font-bold text-[#7A6E65] leading-relaxed">Sapa keluargamu, Pet-mu yang akan menyampaikan.</p>
              <div className="mt-1 flex flex-wrap justify-center gap-1.5">
                {STARTERS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      soundEffects.tactileClick();
                      setText(s);
                      inputRef.current?.focus();
                    }}
                    className="px-3 py-1.5 rounded-full bg-white border-2 border-[#BCE3FF] border-b-[3px] text-xs font-display font-extrabold text-[#1565C0] cursor-pointer hover:-translate-y-0.5 active:translate-y-[1px] active:border-b-2 transition-transform"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="mx-auto mb-3 w-fit max-w-full px-3 py-1 rounded-full bg-white/80 border border-[#E6DFD2] text-[10px] font-bold text-[#7A6E65] text-center leading-snug">
              Obrolan dibersihkan otomatis tiap 7 hari, sisa {daysLeft} hari
            </p>
          )}

          {chat.map((m, i) => {
            const author = profiles.find((p) => p.id === m.authorId);
            if (!author) return null;
            const mine = m.authorId === viewerId;
            const color = identityColorFor(author.id, allIds);
            const prev = chat[i - 1];
            const next = chat[i + 1];
            const day = formatLocalDate(new Date(m.createdAt));
            const newDay = !prev || formatLocalDate(new Date(prev.createdAt)) !== day;
            const near = (a: typeof m, b: typeof m) => a.authorId === b.authorId && Math.abs(new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) < 5 * 60_000;
            // Pesan beruntun dari orang yang sama (< 5 menit) digabung: nama di pesan pertama, Pet & jam di pesan terakhir.
            const grouped = Boolean(prev) && !newDay && near(prev, m);
            const lastOfGroup = !next || formatLocalDate(new Date(next.createdAt)) !== day || !near(m, next);
            const isNew = !seenIds.current!.has(m.id);
            const emojiOnly = !m.imageDataUrl && Boolean(m.text) && Boolean(EMOJI_ONLY?.test(m.text)) && Array.from(m.text.trim()).length <= 8;
            return (
              <React.Fragment key={m.id}>
                {newDay && (
                  <div className={cn("flex items-center gap-2", i === 0 ? "mb-3" : "my-3")} role="separator" aria-label={dayLabel(day, today)}>
                    <span className="h-0.5 flex-1 rounded-full bg-[#E6DFD2]" />
                    <span className="px-3 py-0.5 rounded-full bg-white border-2 border-[#E6DFD2] text-[10px] font-display font-extrabold uppercase tracking-wide text-[#7A6E65]">{dayLabel(day, today)}</span>
                    <span className="h-0.5 flex-1 rounded-full bg-[#E6DFD2]" />
                  </div>
                )}
                <motion.div
                  initial={isNew && !reduced ? { opacity: 0, y: 14, scale: 0.92 } : false}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 420, damping: 24 }}
                  onAnimationComplete={() => seenIds.current!.add(m.id)}
                  style={{ transformOrigin: mine ? "100% 100%" : "0% 100%" }}
                  className={cn("flex items-end gap-2 min-w-0", mine && "flex-row-reverse", grouped ? "mt-1" : newDay ? "" : "mt-3.5")}
                >
                  {lastOfGroup ? (
                    <motion.div
                      initial={isNew && !reduced ? { y: 0 } : false}
                      animate={isNew && !reduced ? { y: [0, -9, 0, -4, 0] } : { y: 0 }}
                      transition={{ duration: 0.7, delay: 0.12, ease: "easeOut" }}
                      className="shrink-0"
                    >
                      <FamilyAvatar profile={author} size={42} />
                    </motion.div>
                  ) : (
                    <span className="w-[42px] shrink-0" aria-hidden="true" />
                  )}
                  <div className={cn("max-w-[80%] sm:max-w-[72%] min-w-0 flex flex-col", mine ? "items-end" : "items-start")}>
                    {/* Siapa yang bicara: hanya untuk orang lain, di pesan pertama rangkaian */}
                    {!grouped && !mine && (
                      <div className="mb-1 px-1 flex items-center gap-1.5 flex-wrap min-w-0">
                        <span style={{ color: color.name }} className="font-display text-[13px] font-extrabold leading-tight break-words">
                          {shortName(author.display_name)}
                        </span>
                        <TitleBadge profileId={author.id} size="xs" />
                      </div>
                    )}
                    {emojiOnly ? (
                      <p className="px-1 text-[40px] leading-[1.15] select-text" aria-label={`Emoji dari ${mine ? "kamu" : shortName(author.display_name)}`}>{m.text}</p>
                    ) : (
                      <div
                        style={{ backgroundColor: color.bg, borderColor: color.border }}
                        className={cn(
                          "max-w-full rounded-[20px] border-2 border-b-[4px] text-left min-w-0 overflow-hidden",
                          m.imageDataUrl ? "p-1.5" : "px-3.5 py-2",
                          lastOfGroup && (mine ? "rounded-br-md" : "rounded-bl-md")
                        )}
                      >
                        {m.imageDataUrl && (
                          <button type="button" onClick={() => setZoom(m.imageDataUrl ?? null)} aria-label="Perbesar foto" className="block cursor-zoom-in">
                            {/* eslint-disable-next-line @next/next/no-img-element -- data URL lokal hasil WebP */}
                            <img src={m.imageDataUrl} alt={`Foto dari ${shortName(author.display_name)}`} loading="lazy" className="max-h-60 w-auto max-w-full rounded-[14px] object-contain bg-white/70" />
                          </button>
                        )}
                        {m.text && (
                          <p className={cn("text-[15px] font-semibold leading-relaxed break-words whitespace-pre-line text-[#3D352E]", m.imageDataUrl && "px-2 pt-1.5 pb-0.5")}>{m.text}</p>
                        )}
                      </div>
                    )}
                    {lastOfGroup && (
                      <span className="mt-1 px-1.5 text-[10px] font-bold text-[#7A6E65] tabular-nums">
                        {mine ? "Kamu · " : ""}
                        {clock(m.createdAt)}
                      </span>
                    )}
                  </div>
                </motion.div>
              </React.Fragment>
            );
          })}
        </div>

        {/* Lompat ke pesan terbaru */}
        <AnimatePresence>
          {!atBottom && chat.length > 0 && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 12, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.8 }}
              transition={{ type: "spring", stiffness: 420, damping: 24 }}
              onClick={() => {
                scrollToBottom(true);
                setUnseen(0);
              }}
              aria-label={unseen > 0 ? `${unseen} pesan baru, lihat pesan terbaru` : "Lihat pesan terbaru"}
              className="absolute bottom-3 right-3 inline-flex items-center gap-1 pl-2.5 pr-2 py-1.5 rounded-full bg-white border-2 border-[#38B6FF] border-b-[4px] border-b-[#1E88E5] text-xs font-display font-extrabold text-[#12324D] cursor-pointer"
            >
              {unseen > 0 && <span className="min-w-5 h-5 px-1 rounded-full bg-[#FFC800] text-[#4A3500] tabular-nums flex items-center justify-center text-[11px]">{unseen}</span>}
              {unseen > 0 ? "Pesan baru" : "Terbaru"}
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Penulis pesan */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="px-2.5 sm:px-3.5 py-2.5 border-t-2 border-[#E6DFD2] bg-white space-y-2"
      >
        <AnimatePresence initial={false}>
          {image && (
            <motion.div key="img" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <div className="relative inline-block w-fit max-w-full mt-2 mr-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- data URL lokal hasil WebP */}
                <img src={image} alt="Pratinjau foto yang akan dikirim" className="max-h-28 rounded-2xl border-2 border-[#E6DFD2] object-contain bg-[#F7F3EB]" />
                <button
                  type="button"
                  onClick={() => setImage(null)}
                  aria-label="Hapus foto"
                  className="absolute -top-2 -right-2 p-1 rounded-full bg-white border-2 border-[#E6DFD2] text-[#3D352E] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )}
          {emojiOpen && (
            <motion.div key="emoji" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <div role="group" aria-label="Emoji cepat" className="flex items-center gap-1 overflow-x-auto py-0.5 [scrollbar-width:none]">
                {QUICK_EMOJI.map((e, i) => (
                  <motion.button
                    key={e}
                    type="button"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.025 }}
                    whileTap={{ scale: 0.8 }}
                    onClick={() => addEmoji(e)}
                    aria-label={`Tambah emoji ${e}`}
                    className="shrink-0 w-10 h-10 rounded-2xl bg-[#F7F3EB] border-2 border-[#E6DFD2] text-xl leading-none cursor-pointer hover:bg-[#FFFBEB]"
                  >
                    {e}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-end gap-1.5 sm:gap-2">
          <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={onPick} aria-label="Pilih foto untuk chat" />
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            aria-label="Kirim foto"
            className="w-11 h-11 rounded-2xl bg-[#F7F3EB] border-2 border-[#E6DFD2] border-b-[4px] border-b-[#D4C9B4] active:border-b-[2px] active:translate-y-[2px] disabled:opacity-60 text-[#3D352E] cursor-pointer shrink-0 flex items-center justify-center"
          >
            <ImagePlus className={cn("w-5 h-5", busy && "animate-pulse")} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-pressed={emojiOpen}
            aria-label={emojiOpen ? "Tutup emoji" : "Buka emoji"}
            onClick={() => {
              soundEffects.tactileClick();
              setEmojiOpen((v) => !v);
            }}
            className={cn(
              "w-11 h-11 rounded-2xl border-2 border-b-[4px] active:border-b-[2px] active:translate-y-[2px] cursor-pointer shrink-0 flex items-center justify-center",
              emojiOpen ? "bg-[#FFF4C7] border-[#F5C84C] border-b-[#E5A400]" : "bg-[#F7F3EB] border-[#E6DFD2] border-b-[#D4C9B4]"
            )}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true" fill="none" stroke="#3D352E" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9.2" fill={emojiOpen ? "#FFC800" : "none"} />
              <path d="M8 14.2 Q12 18.2 16 14.2" />
              <path d="M9 9.6 v0.6 M15 9.6 v0.6" strokeWidth={2.8} />
            </svg>
          </button>
          <div className="relative flex-1 min-w-0">
            <textarea
              ref={inputRef}
              rows={1}
              value={text}
              maxLength={MAX_LEN}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  submit();
                }
              }}
              placeholder="Tulis pesan..."
              aria-label="Pesan chat keluarga"
              className="block w-full resize-none [scrollbar-width:none] px-3.5 py-2.5 rounded-[20px] bg-[#F7F3EB] border-2 border-[#E6DFD2] focus:border-[#38B6FF] focus:bg-white focus:outline-none text-[15px] font-semibold leading-snug text-[#3D352E] placeholder:text-[#9A8F85]"
            />
            {text.length > MAX_LEN - 60 && (
              <span className={cn("absolute right-2.5 -top-2 px-1.5 rounded-full bg-white border text-[10px] font-display font-extrabold tabular-nums", text.length >= MAX_LEN ? "border-[#FF8B7B] text-[#B3382A]" : "border-[#E6DFD2] text-[#7A6E65]")}>
                {text.length}/{MAX_LEN}
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={!canSend}
            aria-label="Kirim pesan"
            className="h-11 px-3 sm:px-4 rounded-2xl bg-[#58CC02] disabled:bg-[#E6DFD2] disabled:cursor-not-allowed text-[#173300] disabled:text-[#7A6E65] border-b-[4px] border-b-[#46A302] disabled:border-b-[#D4C9B4] active:border-b-[2px] active:translate-y-[2px] cursor-pointer flex items-center gap-1.5 font-display text-sm font-extrabold shrink-0 overflow-hidden"
          >
            <motion.span
              key={sentTick}
              initial={sentTick > 0 && !reduced ? { x: 0, y: 0, opacity: 1 } : false}
              animate={sentTick > 0 && !reduced ? { x: [0, 26, -22, 0], y: [0, -20, 14, 0], opacity: [1, 0, 0, 1] } : { x: 0, y: 0, opacity: 1 }}
              transition={{ duration: 0.55, times: [0, 0.4, 0.45, 1], ease: "easeOut" }}
              className="flex"
            >
              <Send className="w-[18px] h-[18px]" aria-hidden="true" />
            </motion.span>
            <span className="hidden sm:inline">Kirim</span>
          </button>
        </div>
        <p className="hidden sm:block px-1 text-[10px] font-bold text-[#9A8F85]">Enter untuk kirim, Shift+Enter untuk baris baru</p>
      </form>

      <AnimatePresence>
        {zoom && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Foto chat diperbesar"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoom(null)}
            className="fixed inset-0 z-[120] bg-[#3D352E]/80 backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <motion.img
              src={zoom}
              alt="Foto chat diperbesar"
              initial={{ scale: 0.86 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              transition={{ type: "spring", stiffness: 320, damping: 26 }}
              className="max-h-[88dvh] max-w-full rounded-2xl border-4 border-white object-contain bg-white"
            />
            <button
              type="button"
              onClick={() => setZoom(null)}
              aria-label="Tutup foto"
              className="absolute top-4 right-4 p-2.5 rounded-full bg-white border-2 border-[#E6DFD2] text-[#3D352E] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </CozyCard>
  );
}
