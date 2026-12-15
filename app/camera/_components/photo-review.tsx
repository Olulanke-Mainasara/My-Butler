"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Download, RotateCcw, Share } from "lucide-react";
import { toast } from "sonner";
import { useTransitionRouter } from "next-view-transitions";
import { cn, newId } from "@/lib/utils";
import { useAuth } from "@/components/Providers/AllProviders";
import { useGalleryPhotos } from "@/hooks/use-gallery-photos";
import { useMediaQuery } from "@/hooks/use-media-query";
import { ButlerMark } from "@/components/Custom-UI/Butler/ButlerMark";
import { Spinner } from "@/components/Shad-UI/spinner";
import {
  downloadBlob,
  photoFilename,
  shareImage,
  useCanShareFiles,
} from "@/lib/camera/share";
import { chatImageFilePart, uploadChatImage } from "@/lib/chat/upload";
import { savePendingMessage } from "@/lib/chat/pending";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export type Shot = { blob: Blob; url: string };

/**
 * What to tell someone whose photo didn't save. Supabase's own messages
 * ("Bucket not found", "new row violates row-level security policy") mean
 * nothing to a customer, so they go to the console instead.
 */
function saveErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? "");
  if (/row-level security|unauthori[sz]ed|jwt/i.test(message)) {
    return "Your session has expired. Log in again to save photos.";
  }
  if (/too large|exceeded the maximum/i.test(message)) {
    return "That photo is too large to save.";
  }
  if (/bucket not found/i.test(message)) {
    return "Saving photos isn’t available right now. Please try again later.";
  }
  return "We couldn’t save your photo. Check your connection and try again.";
}

function RoundAction({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-12 items-center justify-center rounded-full bg-black/55 text-white ring-1 ring-white/15 transition-[background-color,transform,scale] duration-150 ease-out hover:bg-black/70 active:scale-90 [&_svg]:size-[22px]"
    >
      {children}
    </button>
  );
}

/** The photo just taken (or picked), and what to do with it. */
export function PhotoReview({
  shot,
  onRetake,
  onHandOff,
}: {
  shot: Shot;
  onRetake: () => void;
  /** The photo's preview URL now belongs to a Butler chat: don't free it. */
  onHandOff: (url: string) => void;
}) {
  const router = useTransitionRouter();
  const userId = useAuth()?.id;
  const { signedIn, savePhoto } = useGalleryPhotos();
  const canShare = useCanShareFiles();
  const touch = useMediaQuery("(pointer: coarse)");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [asking, setAsking] = useState(false);
  const [filename] = useState(() => photoFilename());

  // On a phone the share sheet covers saving to Photos and sending it on;
  // on a computer a plain download is what people expect.
  const preferShare = canShare && touch;

  const askToLogIn = (what: string) =>
    toast.info(`Log in to ${what}.`, {
      action: { label: "Log in", onClick: () => router.push("/auth/login") },
    });

  const save = async () => {
    if (!signedIn) return askToLogIn("save photos to your gallery");
    if (saveState === "saved") {
      toast.info("This photo is already in your gallery.");
      return;
    }
    if (saveState === "saving") return;

    setSaveState("saving");
    try {
      await savePhoto(shot.blob);
      setSaveState("saved");
      toast.success("Saved to your gallery", {
        action: { label: "View", onClick: () => router.push("/profile/gallery") },
      });
    } catch (error) {
      console.error("Saving the photo failed:", error);
      setSaveState("idle");
      toast.error(saveErrorMessage(error));
    }
  };

  const askButler = async () => {
    if (!userId) return askToLogIn("ask Butler about your photo");
    if (asking) return;

    setAsking(true);
    const chatId = newId();
    try {
      const path = await uploadChatImage({ image: shot.blob, userId, chatId });
      onHandOff(shot.url);
      savePendingMessage(chatId, {
        text: "Find me pieces on Drape like this.",
        files: [chatImageFilePart(path, filename, shot.url)],
      });
      router.push(`/butler/${chatId}`);
    } catch (error) {
      console.error("Sending the photo to Butler failed:", error);
      setAsking(false);
      toast.error("Couldn’t send your photo to Butler. Please try again.");
    }
  };

  const shareOrDownload = () => {
    if (preferShare) void shareImage(shot.blob, filename);
    else downloadBlob(shot.blob, filename);
  };

  return (
    <div className="absolute inset-0">
      <motion.img
        src={shot.url}
        alt="The photo you just took"
        initial={{ opacity: 0, scale: 1.03 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: EASE_OUT }}
        className="size-full object-contain"
      />

      <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-5 px-6 pt-6 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <motion.button
          type="button"
          onClick={askButler}
          disabled={asking}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE_OUT, delay: 0.08 }}
          className="flex h-11 items-center gap-2.5 rounded-full bg-black/55 pr-5 pl-4 text-sm font-medium text-white ring-1 ring-white/20 transition-[background-color,transform,scale] duration-150 ease-out hover:bg-black/70 active:scale-[0.97] disabled:cursor-wait"
        >
          <ButlerMark size={20} thinking={asking} knotClassName="fill-brandDark" />
          {asking ? "Sending to Butler" : "Find pieces like this"}
        </motion.button>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE_OUT, delay: 0.14 }}
          className="flex w-full max-w-sm items-center justify-between"
        >
          <RoundAction label="Retake" onClick={onRetake}>
            <RotateCcw />
          </RoundAction>

          <button
            type="button"
            onClick={save}
            aria-busy={saveState === "saving"}
            className={cn(
              "flex h-12 min-w-36 items-center justify-center overflow-hidden rounded-full px-6 text-base font-medium transition-[background-color,color,transform,scale] duration-200 ease-out active:scale-[0.97]",
              saveState === "saved" ? "bg-white/90 text-black" : "bg-white text-black",
            )}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={saveState}
                initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
                transition={{ duration: 0.18, ease: EASE_OUT }}
                className="flex items-center gap-2"
              >
                {saveState === "saved" ? (
                  <>
                    <Check className="size-5" strokeWidth={2.5} />
                    Saved
                  </>
                ) : saveState === "saving" ? (
                  <>
                    <Spinner className="size-5" />
                    Saving
                  </>
                ) : (
                  "Save"
                )}
              </motion.span>
            </AnimatePresence>
          </button>

          <RoundAction label={preferShare ? "Share" : "Download"} onClick={shareOrDownload}>
            {preferShare ? <Share /> : <Download />}
          </RoundAction>
        </motion.div>
      </div>
    </div>
  );
}
