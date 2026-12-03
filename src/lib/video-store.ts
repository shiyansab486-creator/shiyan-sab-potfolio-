import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from "firebase/firestore";
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from "./firebase";
import {
  defaultVideoShowcase,
  TOTAL_VIDEO_SLOTS,
  type VideoExperienceItem,
} from "../data/portfolio";

export type DbPortfolioVideo = {
  id: string;
  slotNumber: number;
  title: string;
  category: string;
  caption: string;
  videoUrl: string;
  fileName: string;
  mimeType: "video/mp4";
  fileSize: number;
  durationSec: number;
  isPublished: boolean;
  ownerUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
};

export type DbInquiry = {
  id: string;
  clientName: string;
  clientEmail: string;
  subject: string;
  message: string;
  status: "new" | "read" | "archived";
  createdAt?: Timestamp | null;
};

export function mergeWithDefaultSlots(dbVideos: DbPortfolioVideo[]): VideoExperienceItem[] {
  const bySlot = new Map<number, DbPortfolioVideo>();
  const extras: DbPortfolioVideo[] = [];

  for (const v of dbVideos) {
    if (v.slotNumber >= 1 && v.slotNumber <= TOTAL_VIDEO_SLOTS && !bySlot.has(v.slotNumber)) {
      bySlot.set(v.slotNumber, v);
    } else {
      extras.push(v);
    }
  }

  const baseSlots: VideoExperienceItem[] = defaultVideoShowcase.map((slot) => {
    const dbItem = bySlot.get(slot.slotNumber);
    if (!dbItem) return slot;
    return {
      id: dbItem.id,
      slotNumber: dbItem.slotNumber,
      title: dbItem.title,
      category: dbItem.category,
      src: dbItem.videoUrl,
      fileName: dbItem.fileName,
      caption: dbItem.caption || "",
      durationSec: dbItem.durationSec,
      fileSize: dbItem.fileSize,
      isPublished: dbItem.isPublished,
      fromDb: true,
    };
  });

  const extraSlots: VideoExperienceItem[] = extras.map((v) => ({
    id: v.id,
    slotNumber: v.slotNumber,
    title: v.title,
    category: v.category,
    src: v.videoUrl,
    fileName: v.fileName,
    caption: v.caption || "",
    durationSec: v.durationSec,
    fileSize: v.fileSize,
    isPublished: v.isPublished,
    fromDb: true,
  }));

  return [...baseSlots, ...extraSlots].sort((a, b) => a.slotNumber - b.slotNumber);
}

export function subscribePublishedVideos(
  onData: (videos: DbPortfolioVideo[]) => void,
  onError?: (err: unknown) => void,
): () => void {
  const path = "portfolio_videos";
  const q = query(
    collection(db, path),
    where("isPublished", "==", true),
  );

  return onSnapshot(
    q,
    (snap) => {
      const list: DbPortfolioVideo[] = snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<DbPortfolioVideo, "id">),
        }))
        .sort((a, b) => a.slotNumber - b.slotNumber);
      onData(list);
    },
    (error) => {
      onError?.(error);
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeAdminVideos(
  onData: (videos: DbPortfolioVideo[]) => void,
): () => void {
  const path = "portfolio_videos";
  const q = query(collection(db, path), orderBy("slotNumber", "asc"));
  return onSnapshot(
    q,
    (snap) => {
      const list: DbPortfolioVideo[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<DbPortfolioVideo, "id">),
      }));
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export function subscribeAdminInquiries(
  onData: (rows: DbInquiry[]) => void,
): () => void {
  const path = "portfolio_inquiries";
  const q = query(collection(db, path), orderBy("createdAt", "desc"));
  return onSnapshot(
    q,
    (snap) => {
      const list: DbInquiry[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<DbInquiry, "id">),
      }));
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export function probeMp4Duration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const vid = document.createElement("video");
    vid.preload = "metadata";
    vid.src = objectUrl;
    const cleanup = (sec: number) => {
      URL.revokeObjectURL(objectUrl);
      resolve(sec);
    };
    vid.onloadedmetadata = () => {
      cleanup(Number.isFinite(vid.duration) ? Math.round(vid.duration * 10) / 10 : 0);
    };
    vid.onerror = () => cleanup(0);
    setTimeout(() => cleanup(0), 5000);
  });
}

export function uploadMp4FileToServer(
  file: File,
  slotNumber: number,
  onProgress: (pct: number) => void,
): Promise<{ fileName: string; videoUrl: string; fileSize: number }> {
  return new Promise((resolve, reject) => {
    const extOk = file.name.toLowerCase().endsWith(".mp4");
    const typeOk = file.type === "video/mp4" || (file.type === "" && extOk);
    if (!extOk || !typeOk) {
      reject(new Error("Strict MP4 only: please choose an .mp4 video file."));
      return;
    }

    auth.currentUser
      ?.getIdToken()
      .then((token) => {
        const form = new FormData();
        form.append("slotNumber", String(slotNumber));
        form.append("video", file);

        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/videos/upload");
        xhr.setRequestHeader("Authorization", `Bearer ${token}`);
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) {
            onProgress(Math.round((ev.loaded / ev.total) * 100));
          }
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const parsed = JSON.parse(xhr.responseText);
              resolve({
                fileName: String(parsed.fileName),
                videoUrl: String(parsed.videoUrl),
                fileSize: Number(parsed.fileSize || file.size),
              });
            } catch {
              reject(new Error("Invalid server response after upload."));
            }
          } else {
            try {
              const parsed = JSON.parse(xhr.responseText);
              reject(new Error(parsed.error || `Upload failed (${xhr.status})`));
            } catch {
              reject(new Error(`Upload failed (${xhr.status})`));
            }
          }
        };
        xhr.onerror = () => reject(new Error("Network error uploading MP4."));
        xhr.send(form);
      })
      .catch(reject);
  });
}

export async function saveVideoRecordToFirestore(input: {
  slotNumber: number;
  title: string;
  category: string;
  caption: string;
  videoUrl: string;
  fileName: string;
  fileSize: number;
  durationSec: number;
  isPublished: boolean;
}): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in as admin before saving to Firestore.");

  const safeSlot = Math.max(1, Math.min(999, Math.floor(input.slotNumber)));
  const docId = `slot-${String(safeSlot).padStart(2, "0")}`;
  const path = `portfolio_videos/${docId}`;

  const cleanFileName = input.fileName.toLowerCase().endsWith(".mp4")
    ? input.fileName.slice(0, 160)
    : `${input.fileName.slice(0, 155)}.mp4`;

  try {
    const ref = doc(db, "portfolio_videos", docId);
    const snap = await getDoc(ref);
    const baseFields = {
      slotNumber: safeSlot,
      title: input.title.trim().slice(0, 120) || `Video ${String(safeSlot).padStart(2, "0")}`,
      category: input.category.trim().slice(0, 60) || "Cinematic Edit",
      caption: input.caption.trim().slice(0, 500),
      videoUrl: input.videoUrl.trim().slice(0, 1000),
      fileName: cleanFileName.replace(/[^a-zA-Z0-9._-]/g, "-"),
      mimeType: "video/mp4" as const,
      fileSize: Math.max(0, Math.round(input.fileSize)),
      durationSec: Math.max(0, Number(input.durationSec) || 0),
      isPublished: Boolean(input.isPublished),
      updatedAt: serverTimestamp(),
    };
    if (snap.exists()) {
      await updateDoc(ref, baseFields);
    } else {
      await setDoc(ref, {
        ...baseFields,
        ownerUid: user.uid,
        createdAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleVideoPublished(id: string, nextPublished: boolean): Promise<void> {
  const path = `portfolio_videos/${id}`;
  try {
    await updateDoc(doc(db, "portfolio_videos", id), {
      isPublished: nextPublished,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateVideoDetails(
  id: string,
  updates: { title: string; category: string; caption: string },
): Promise<void> {
  const path = `portfolio_videos/${id}`;
  try {
    await updateDoc(doc(db, "portfolio_videos", id), {
      title: updates.title.trim().slice(0, 120),
      category: updates.category.trim().slice(0, 60),
      caption: updates.caption.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteVideoRecord(item: DbPortfolioVideo): Promise<void> {
  const path = `portfolio_videos/${item.id}`;
  try {
    if (item.videoUrl.startsWith("/uploads/videos/")) {
      const token = await auth.currentUser?.getIdToken();
      if (token) {
        const fileName = item.videoUrl.split("/").pop() || "";
        await fetch(`/api/videos/file/${encodeURIComponent(fileName)}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => undefined);
      }
    }
    await deleteDoc(doc(db, "portfolio_videos", item.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitPortfolioInquiry(payload: {
  clientName: string;
  clientEmail: string;
  subject: string;
  message: string;
}): Promise<void> {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `portfolio_inquiries/${id}`;
  try {
    await setDoc(doc(db, "portfolio_inquiries", id), {
      clientName: payload.clientName.trim().slice(0, 120),
      clientEmail: payload.clientEmail.trim().slice(0, 160),
      subject: payload.subject.trim().slice(0, 80) || "General",
      message: payload.message.trim().slice(0, 4000),
      status: "new",
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateInquiryStatus(
  id: string,
  status: "new" | "read" | "archived",
): Promise<void> {
  const path = `portfolio_inquiries/${id}`;
  try {
    await updateDoc(doc(db, "portfolio_inquiries", id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
