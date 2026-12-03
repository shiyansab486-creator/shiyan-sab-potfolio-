import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { User } from "firebase/auth";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Film,
  Inbox,
  Link as LinkIcon,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import {
  isBootstrappedAdmin,
  signInWithGoogle,
  signOutAdmin,
  subscribeAuth,
} from "../../lib/firebase";
import {
  deleteVideoRecord,
  probeMp4Duration,
  saveVideoRecordToFirestore,
  subscribeAdminInquiries,
  subscribeAdminVideos,
  toggleVideoPublished,
  updateInquiryStatus,
  uploadMp4FileToServer,
  type DbInquiry,
  type DbPortfolioVideo,
} from "../../lib/video-store";
import { TOTAL_VIDEO_SLOTS, VIDEO_CATEGORIES } from "../../data/portfolio";

function formatBytes(bytes: number): string {
  if (!bytes) return "0 MB";
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

export default function VideoStudioModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [tab, setTab] = useState<"slots" | "upload" | "inquiries">("slots");
  const [adminVideos, setAdminVideos] = useState<DbPortfolioVideo[]>([]);
  const [inquiries, setInquiries] = useState<DbInquiry[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<number>(1);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(VIDEO_CATEGORIES[0]);
  const [caption, setCaption] = useState("");
  const [externalMp4Url, setExternalMp4Url] = useState("");
  const [mode, setMode] = useState<"file" | "url">("file");
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadLabel, setUploadLabel] = useState("");
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => subscribeAuth((u) => {
    setUser(u);
    setAuthReady(true);
  }), []);

  const isAdmin = isBootstrappedAdmin(user);

  useEffect(() => {
    if (!open || !isAdmin) return undefined;
    const unsubVideos = subscribeAdminVideos(setAdminVideos);
    const unsubInquiries = subscribeAdminInquiries(setInquiries);
    return () => {
      unsubVideos();
      unsubInquiries();
    };
  }, [open, isAdmin]);

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const slotMap = useMemo(() => {
    const map = new Map<number, DbPortfolioVideo>();
    for (const v of adminVideos) {
      map.set(v.slotNumber, v);
    }
    return map;
  }, [adminVideos]);

  const handleSignIn = async () => {
    setNotice(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setNotice({
        ok: false,
        text: err instanceof Error ? err.message : "Could not complete Google sign-in.",
      });
    }
  };

  const handlePickFiles = (list: FileList | null) => {
    setNotice(null);
    if (!list || list.length === 0) return;
    const picked = Array.from(list);
    const nonMp4 = picked.find(
      (f) => !f.name.toLowerCase().endsWith(".mp4") || (f.type && f.type !== "video/mp4"),
    );
    if (nonMp4) {
      setNotice({
        ok: false,
        text: `Rejected "${nonMp4.name}" — only .mp4 video files are allowed (no JPG/PNG/MOV).`,
      });
      return;
    }
    setFiles(picked);
    if (picked.length === 1 && !title.trim()) {
      setTitle(picked[0]!.name.replace(/\.mp4$/i, "").replace(/[-_]/g, " "));
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    if (mode === "url") {
      const cleanUrl = externalMp4Url.trim();
      if (!cleanUrl) {
        setNotice({ ok: false, text: "Paste a direct .mp4 video URL." });
        return;
      }
      if (!/^https?:\/\/.+/i.test(cleanUrl) && !cleanUrl.startsWith("/")) {
        setNotice({ ok: false, text: "URL must start with https:// or /" });
        return;
      }
      setUploading(true);
      setUploadLabel(`Saving MP4 URL to Slot ${String(selectedSlot).padStart(2, "0")}...`);
      try {
        await saveVideoRecordToFirestore({
          slotNumber: selectedSlot,
          title: title.trim() || `Video ${String(selectedSlot).padStart(2, "0")}`,
          category,
          caption: caption.trim() || "MP4 Reel Showcase",
          videoUrl: cleanUrl,
          fileName: `video-${String(selectedSlot).padStart(2, "0")}.mp4`,
          fileSize: 0,
          durationSec: 0,
          isPublished: true,
        });
        setNotice({
          ok: true,
          text: `Saved MP4 URL to Slot ${String(selectedSlot).padStart(2, "0")} and published live.`,
        });
        setExternalMp4Url("");
        setTitle("");
        setCaption("");
      } catch (err) {
        setNotice({ ok: false, text: err instanceof Error ? err.message : "Save failed" });
      } finally {
        setUploading(false);
        setUploadLabel("");
      }
      return;
    }

    if (files.length === 0) {
      setNotice({ ok: false, text: "Choose one or more .mp4 files first." });
      return;
    }

    setUploading(true);
    try {
      let currentSlot = selectedSlot;
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i]!;
        const slotNum = files.length === 1 ? currentSlot : Math.min(999, currentSlot + i);
        setUploadLabel(
          `Uploading ${i + 1}/${files.length}: ${file.name} -> Slot ${String(slotNum).padStart(2, "0")}`,
        );
        setProgress(0);
        const [uploaded, durationSec] = await Promise.all([
          uploadMp4FileToServer(file, slotNum, setProgress),
          probeMp4Duration(file),
        ]);
        const computedTitle =
          files.length === 1 && title.trim()
            ? title.trim()
            : file.name.replace(/\.mp4$/i, "").replace(/[-_]/g, " ");
        await saveVideoRecordToFirestore({
          slotNumber: slotNum,
          title: computedTitle,
          category,
          caption: caption.trim() || "Continuous MP4 reel playback",
          videoUrl: uploaded.videoUrl,
          fileName: uploaded.fileName,
          fileSize: uploaded.fileSize,
          durationSec,
          isPublished: true,
        });
      }
      setNotice({
        ok: true,
        text: `Uploaded & published ${files.length} MP4 video${files.length > 1 ? "s" : ""} directly to Firestore!`,
      });
      setFiles([]);
      setTitle("");
      setCaption("");
      setTab("slots");
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : "MP4 upload failed" });
    } finally {
      setUploading(false);
      setProgress(0);
      setUploadLabel("");
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          data-no-swarm
          role="dialog"
          aria-modal="true"
          aria-label="MP4 Video Database Studio"
          className="fixed inset-0 z-[98] flex items-center justify-center bg-[#03050f]/88 p-3 backdrop-blur-xl md:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            data-preserve-case
            className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] border border-white/12 bg-[#070b1d]/95 text-white shadow-[0_32px_90px_rgba(0,0,0,0.75)]"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-5">
              <div>
                <p className="mono-font text-[11px] uppercase tracking-[0.28em] text-[#3B82F6]">
                  31-Slot MP4 Database · Zero JPG/PNG
                </p>
                <h2 className="display-font mt-1 text-2xl text-white md:text-3xl">
                  MP4 Video Vault
                </h2>
              </div>
              <div className="flex items-center gap-3">
                {user ? (
                  <button
                    type="button"
                    onClick={() => void signOutAdmin()}
                    className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/5 px-4 py-2 text-xs text-white/80 transition hover:border-white/25 hover:text-white"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out ({user.email})
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close MP4 studio"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/5 text-white transition hover:border-white/30"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6">
              {!authReady ? (
                <div className="flex min-h-[260px] items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-[#3B82F6]" />
                </div>
              ) : !user ? (
                <div className="mx-auto max-w-md py-10 text-center">
                  <Film className="mx-auto h-10 w-10 text-[#3B82F6]" />
                  <h3 className="display-font mt-4 text-2xl text-white">
                    Owner Database Sign-In
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/70">
                    Sign in with your Google account to upload or manage the 31 always-playing MP4 reels. Visitors opening your shared link can watch all published MP4s automatically with no sign-in required.
                  </p>
                  {notice && (
                    <p className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs text-red-200">
                      {notice.text}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleSignIn()}
                    className="btn-primary mt-6 inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold"
                  >
                    <LogIn className="h-4 w-4" />
                    Sign in with Google
                  </button>
                </div>
              ) : !isAdmin ? (
                <div className="mx-auto max-w-md py-10 text-center">
                  <h3 className="display-font text-2xl text-red-400">Admin Access Required</h3>
                  <p className="mt-3 text-sm text-white/70">
                    Signed in as <span className="text-white">{user.email}</span>. Only the portfolio owner email can modify the MP4 database.
                  </p>
                  <button
                    type="button"
                    onClick={() => void signOutAdmin()}
                    className="btn-ghost mt-6 rounded-full px-6 py-2.5 text-sm"
                  >
                    Switch Google Account
                  </button>
                </div>
              ) : (
                <div>
                  {/* Navigation Tabs */}
                  <div className="mb-6 flex flex-wrap gap-2 border-b border-white/10 pb-4">
                    <button
                      type="button"
                      onClick={() => setTab("slots")}
                      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] transition ${
                        tab === "slots"
                          ? "bg-[#3B82F6] text-white"
                          : "border border-white/12 bg-white/5 text-white/70 hover:text-white"
                      }`}
                    >
                      <Film className="h-3.5 w-3.5" />
                      All 31 MP4 Slots ({adminVideos.length}/31 live)
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("upload")}
                      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] transition ${
                        tab === "upload"
                          ? "bg-[#3B82F6] text-white"
                          : "border border-white/12 bg-white/5 text-white/70 hover:text-white"
                      }`}
                    >
                      <UploadCloud className="h-3.5 w-3.5" />
                      Post MP4 Video(s)
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("inquiries")}
                      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] transition ${
                        tab === "inquiries"
                          ? "bg-[#3B82F6] text-white"
                          : "border border-white/12 bg-white/5 text-white/70 hover:text-white"
                      }`}
                    >
                      <Inbox className="h-3.5 w-3.5" />
                      Inquiries ({inquiries.length})
                    </button>
                  </div>

                  {notice && (
                    <div
                      className={`mb-5 flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs ${
                        notice.ok
                          ? "border-emerald-400/35 bg-emerald-500/10 text-emerald-200"
                          : "border-red-400/35 bg-red-500/10 text-red-200"
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{notice.text}</span>
                    </div>
                  )}

                  {tab === "slots" && (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {Array.from({ length: TOTAL_VIDEO_SLOTS }, (_, idx) => {
                        const slot = idx + 1;
                        const entry = slotMap.get(slot);
                        return (
                          <div
                            key={slot}
                            className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="mono-font text-xs font-bold tracking-[0.2em] text-[#3B82F6]">
                                SLOT {String(slot).padStart(2, "0")}
                              </span>
                              {entry ? (
                                <span
                                  className={`mono-font text-[10px] uppercase tracking-[0.16em] ${
                                    entry.isPublished ? "text-emerald-300" : "text-amber-300"
                                  }`}
                                >
                                  {entry.isPublished ? "Live MP4" : "Hidden"}
                                </span>
                              ) : (
                                <span className="mono-font text-[10px] uppercase tracking-[0.16em] text-white/40">
                                  Default /videos
                                </span>
                              )}
                            </div>

                            {entry ? (
                              <>
                                <div className="mt-3 aspect-[9/14] w-full overflow-hidden rounded-xl border border-white/10 bg-black">
                                  <video
                                    src={entry.videoUrl}
                                    autoPlay
                                    loop
                                    muted
                                    playsInline
                                    preload="metadata"
                                    className="h-full w-full object-contain"
                                  />
                                </div>
                                <div className="mt-3">
                                  <p className="truncate text-sm font-semibold text-white">
                                    {entry.title}
                                  </p>
                                  <p className="mt-0.5 text-xs text-white/55">
                                    {entry.category} · {formatBytes(entry.fileSize)}
                                  </p>
                                </div>
                                <div className="mt-3 flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => void toggleVideoPublished(entry.id, !entry.isPublished)}
                                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/5 py-2 text-xs text-white/80 hover:border-white/25"
                                  >
                                    {entry.isPublished ? (
                                      <>
                                        <EyeOff className="h-3.5 w-3.5" /> Hide
                                      </>
                                    ) : (
                                      <>
                                        <Eye className="h-3.5 w-3.5" /> Publish
                                      </>
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedSlot(slot);
                                      setTitle(entry.title);
                                      setCategory(entry.category);
                                      setCaption(entry.caption);
                                      setTab("upload");
                                    }}
                                    className="inline-flex items-center justify-center rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs text-white/80 hover:border-[#3B82F6]"
                                  >
                                    Replace
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void deleteVideoRecord(entry)}
                                    aria-label={`Delete slot ${slot}`}
                                    className="inline-flex items-center justify-center rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300 hover:bg-red-500/20"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </>
                            ) : (
                              <div className="mt-3 flex flex-1 flex-col justify-between">
                                <div className="flex aspect-[9/14] items-center justify-center rounded-xl border border-dashed border-white/15 bg-black/40 p-4 text-center">
                                  <p className="mono-font text-[11px] uppercase tracking-[0.18em] text-white/45">
                                    video-{String(slot).padStart(2, "0")}.mp4
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedSlot(slot);
                                    setTab("upload");
                                  }}
                                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#3B82F6]/40 bg-[#3B82F6]/15 py-2 text-xs font-medium text-white hover:bg-[#3B82F6]/25"
                                >
                                  <Plus className="h-3.5 w-3.5" /> Add MP4 to Slot {String(slot).padStart(2, "0")}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {tab === "upload" && (
                    <form onSubmit={handleUploadSubmit} className="mx-auto max-w-2xl space-y-5">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mono-font block text-[11px] uppercase tracking-[0.2em] text-white/60">
                            Target Slot (1 – 31)
                          </label>
                          <select
                            value={selectedSlot}
                            onChange={(e) => setSelectedSlot(Number(e.target.value))}
                            className="mt-2 w-full rounded-2xl border border-white/12 bg-[#0b122b] px-4 py-3 text-sm text-white outline-none focus:border-[#3B82F6]"
                          >
                            {Array.from({ length: TOTAL_VIDEO_SLOTS }, (_, i) => i + 1).map((n) => (
                              <option key={n} value={n}>
                                Slot {String(n).padStart(2, "0")} {slotMap.has(n) ? "(Replace existing)" : "(Open)"}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="mono-font block text-[11px] uppercase tracking-[0.2em] text-white/60">
                            Category
                          </label>
                          <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="mt-2 w-full rounded-2xl border border-white/12 bg-[#0b122b] px-4 py-3 text-sm text-white outline-none focus:border-[#3B82F6]"
                          >
                            {VIDEO_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="mono-font block text-[11px] uppercase tracking-[0.2em] text-white/60">
                          Title (Optional for multi-upload)
                        </label>
                        <input
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder="e.g. Cinematic Brand Cut"
                          maxLength={120}
                          className="mt-2 w-full rounded-2xl border border-white/12 bg-white/5 px-4 py-3 text-sm text-white outline-none focus:border-[#3B82F6]"
                        />
                      </div>

                      <div>
                        <label className="mono-font block text-[11px] uppercase tracking-[0.2em] text-white/60">
                          Caption (Optional)
                        </label>
                        <input
                          value={caption}
                          onChange={(e) => setCaption(e.target.value)}
                          placeholder="Short reel note"
                          maxLength={500}
                          className="mt-2 w-full rounded-2xl border border-white/12 bg-white/5 px-4 py-3 text-sm text-white outline-none focus:border-[#3B82F6]"
                        />
                      </div>

                      {/* Source Mode Toggle */}
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setMode("file")}
                          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold ${
                            mode === "file"
                              ? "bg-[#3B82F6] text-white"
                              : "border border-white/12 bg-white/5 text-white/70"
                          }`}
                        >
                          <UploadCloud className="h-3.5 w-3.5" />
                          Upload .MP4 File(s)
                        </button>
                        <button
                          type="button"
                          onClick={() => setMode("url")}
                          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold ${
                            mode === "url"
                              ? "bg-[#3B82F6] text-white"
                              : "border border-white/12 bg-white/5 text-white/70"
                          }`}
                        >
                          <LinkIcon className="h-3.5 w-3.5" />
                          Direct .MP4 URL
                        </button>
                      </div>

                      {mode === "file" ? (
                        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#3B82F6]/40 bg-[#3B82F6]/5 px-6 py-8 text-center transition hover:border-[#3B82F6]">
                          <UploadCloud className="h-8 w-8 text-[#3B82F6]" />
                          <p className="mt-3 text-sm font-medium text-white">
                            Click to choose 1 or up to 31 MP4 files
                          </p>
                          <p className="mt-1 text-xs text-white/55">
                            Strict MP4 only (video/mp4). Multiple files auto-fill consecutive slots starting at Slot{" "}
                            {String(selectedSlot).padStart(2, "0")}.
                          </p>
                          <input
                            type="file"
                            accept="video/mp4,.mp4"
                            multiple
                            className="hidden"
                            onChange={(e) => handlePickFiles(e.target.files)}
                          />
                          {files.length > 0 && (
                            <div className="mt-4 flex flex-wrap justify-center gap-2">
                              {files.map((f, i) => (
                                <span
                                  key={`${f.name}-${i}`}
                                  className="rounded-full border border-white/15 bg-black/50 px-3 py-1 text-xs text-white/85"
                                >
                                  {f.name} ({formatBytes(f.size)})
                                </span>
                              ))}
                            </div>
                          )}
                        </label>
                      ) : (
                        <div>
                          <label className="mono-font block text-[11px] uppercase tracking-[0.2em] text-white/60">
                            Public Direct MP4 Link
                          </label>
                          <input
                            type="url"
                            value={externalMp4Url}
                            onChange={(e) => setExternalMp4Url(e.target.value)}
                            placeholder="https://.../video.mp4"
                            className="mt-2 w-full rounded-2xl border border-white/12 bg-white/5 px-4 py-3 text-sm text-white outline-none focus:border-[#3B82F6]"
                          />
                        </div>
                      )}

                      {uploading && (
                        <div className="rounded-2xl border border-white/12 bg-white/5 p-4">
                          <div className="flex items-center justify-between text-xs text-white/80">
                            <span>{uploadLabel}</span>
                            <span>{progress}%</span>
                          </div>
                          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full bg-[#3B82F6] transition-all"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={uploading}
                        className="btn-primary inline-flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-semibold disabled:opacity-60"
                      >
                        {uploading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Publishing MP4 to Database...
                          </>
                        ) : (
                          <>
                            <UploadCloud className="h-4 w-4" />
                            Save & Publish MP4
                          </>
                        )}
                      </button>
                    </form>
                  )}

                  {tab === "inquiries" && (
                    <div className="space-y-3">
                      {inquiries.length === 0 ? (
                        <p className="py-10 text-center text-sm text-white/60">
                          No inquiries submitted yet.
                        </p>
                      ) : (
                        inquiries.map((inq) => (
                          <div
                            key={inq.id}
                            className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div>
                                <p className="font-semibold text-white">
                                  {inq.clientName} ·{" "}
                                  <a href={`mailto:${inq.clientEmail}`} className="text-[#3B82F6]">
                                    {inq.clientEmail}
                                  </a>
                                </p>
                                <p className="mt-1 text-xs uppercase tracking-[0.14em] text-white/50">
                                  {inq.subject}
                                </p>
                              </div>
                              <select
                                value={inq.status}
                                onChange={(e) =>
                                  void updateInquiryStatus(
                                    inq.id,
                                    e.target.value as "new" | "read" | "archived",
                                  )
                                }
                                className="rounded-xl border border-white/15 bg-[#0b122b] px-3 py-1.5 text-xs text-white"
                              >
                                <option value="new">New</option>
                                <option value="read">Read</option>
                                <option value="archived">Archived</option>
                              </select>
                            </div>
                            <p className="mt-3 text-sm leading-relaxed text-white/75">{inq.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
