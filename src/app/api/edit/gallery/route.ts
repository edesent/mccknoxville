import { sameOrigin, sessionEmail } from "@/edit/auth";
import { commitFiles, readFile, snapshot, type FileChange, type Snapshot } from "@/edit/github";
import type { GalleryPhoto } from "@/lib/gallery";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LIST = "src/content/gallery.json";
const DIR = "public/gallery";
const MAX_PHOTOS = 40;

type IncomingPhoto = { src: string; alt?: string } | { sha: string; alt?: string };

async function readList(snap: Snapshot) {
  const text = await readFile(LIST, snap);
  if (text === null) throw new Error(`${LIST} is missing`);
  return JSON.parse(text) as GalleryPhoto[];
}

export async function GET() {
  if (!(await sessionEmail())) return Response.json({ error: "Sign in again." }, { status: 401 });
  try {
    const snap = await snapshot({ withFiles: false });
    return Response.json({ photos: await readList(snap) }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error("gallery read", e);
    return Response.json({ error: "Couldn’t read the gallery. Try again in a minute." }, { status: 502 });
  }
}

export async function POST(req: Request) {
  const email = await sessionEmail();
  if (!email) return Response.json({ error: "Your sign-in ran out. Sign in again to save." }, { status: 401 });
  if (!sameOrigin(req)) return Response.json({ error: "Bad origin." }, { status: 403 });
  const body = (await req.json().catch(() => null)) as { photos?: IncomingPhoto[] } | null;
  if (!Array.isArray(body?.photos) || body.photos.length > MAX_PHOTOS) {
    return Response.json({ error: `Choose no more than ${MAX_PHOTOS} photos.` }, { status: 400 });
  }

  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      const snap = await snapshot({ withFiles: false });
      const current = await readList(snap);
      const stamp = Date.now().toString(36);
      const changes: FileChange[] = [];
      const photos = body.photos.flatMap((photo, i): GalleryPhoto[] => {
        const alt = typeof photo.alt === "string" && photo.alt.trim() ? photo.alt.trim().slice(0, 160) : "MCC Knoxville church community";
        if ("src" in photo && /^\/gallery\/[\w.-]+\.jpg$/.test(photo.src) && current.some((item) => item.src === photo.src)) {
          return [{ src: photo.src, alt }];
        }
        if ("sha" in photo && /^[0-9a-f]{40}$/.test(photo.sha)) {
          const name = `mcc-knoxville-${i + 1}-${stamp}.jpg`;
          changes.push({ path: `${DIR}/${name}`, sha: photo.sha });
          return [{ src: `/gallery/${name}`, alt }];
        }
        return [];
      });
      const kept = new Set(photos.map((photo) => `public${photo.src}`));
      for (const photo of current) {
        const path = `public${photo.src}`;
        if (path.startsWith(`${DIR}/`) && snap.paths.has(path) && !kept.has(path)) changes.push({ path, remove: true });
      }
      changes.push({ path: LIST, content: `${JSON.stringify(photos, null, 2)}\n` });
      const done = await commitFiles(
        snap.commit,
        changes,
        `Update photo gallery\n\nUpdated by ${email} on ${req.headers.get("host")}.`,
      );
      if (done) return Response.json({ ok: true, commit: done.commit, path: "/gallery" });
    }
    return Response.json({ error: "The site changed while saving. Save again." }, { status: 409 });
  } catch (e) {
    console.error("gallery save", e);
    return Response.json({ error: "Saving failed — nothing was changed. Try again in a minute." }, { status: 502 });
  }
}
