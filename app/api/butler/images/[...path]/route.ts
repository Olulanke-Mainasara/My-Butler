import { createClient } from "@/lib/supabase/server";
import { CHAT_IMAGES_BUCKET, isChatImagePath } from "@/lib/chat/images";

const notFound = () => new Response("Not found", { status: 404 });

/**
 * Serves a photo shared in a Butler chat to the person who shared it. The
 * bucket is private, so this is the only way to see one: it checks the
 * path is the caller's own and downloads with their session, which storage
 * RLS checks again.
 *
 * Every miss is a 404, so the route doesn't confirm which files exist.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path: segments } = await params;
  const path = segments.join("/");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims.sub;

  if (!userId || !isChatImagePath(path) || !path.startsWith(`${userId}/`)) {
    return notFound();
  }

  const { data, error } = await supabase.storage
    .from(CHAT_IMAGES_BUCKET)
    .download(path);

  if (error || !data) return notFound();

  return new Response(data, {
    headers: {
      "Content-Type": data.type || "image/jpeg",
      // File names are random and never reused, so the bytes behind a URL
      // never change. "private" keeps shared caches out of it.
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
