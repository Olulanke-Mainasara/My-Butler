"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FileUIPart } from "ai";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase/client";
import { newId } from "@/lib/utils";
import { CHAT_IMAGES_BUCKET, MAX_IMAGES_PER_MESSAGE } from "@/lib/chat/images";
import {
  ChatImageReadError,
  chatImageFilePart,
  uploadChatImage,
} from "@/lib/chat/upload";

export type ChatAttachment = {
  id: string;
  name: string;
  /** Object URL shown in the composer while and after uploading. */
  previewUrl: string;
  status: "uploading" | "done" | "error";
  /** Storage path, once uploaded. */
  path?: string;
};

/**
 * Images waiting in the composer. Each one is shrunk and uploaded the
 * moment it's added, so by the time the message is sent it only carries a
 * short URL, not the image itself.
 */
export function useChatAttachments({
  userId,
  chatId,
}: {
  userId: string | undefined;
  chatId: string;
}) {
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  // Mirrors `attachments` so addFiles can check the count without going
  // stale between rapid calls (two pastes in a row).
  const countRef = useRef(0);
  // Object URLs handed to sent messages must outlive the composer.
  const sentRef = useRef(new Set<string>());

  const update = useCallback((id: string, patch: Partial<ChatAttachment>) => {
    setAttachments((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }, []);

  // Images removed while still uploading: their file is deleted as soon as
  // the upload lands, so it isn't left behind in storage.
  const removedRef = useRef(new Set<string>());

  const upload = useCallback(
    async (id: string, file: File) => {
      if (!userId) {
        update(id, { status: "error" });
        return;
      }

      let path: string;
      try {
        path = await uploadChatImage({ image: file, userId, chatId });
      } catch (error) {
        console.error("Chat image upload failed:", error);
        update(id, { status: "error" });
        toast.error(
          error instanceof ChatImageReadError
            ? "Couldn't read that image. Try a JPG, PNG or WebP."
            : "Couldn't upload that image. Please try again.",
        );
        return;
      }

      if (removedRef.current.has(id)) {
        supabase.storage.from(CHAT_IMAGES_BUCKET).remove([path]);
        return;
      }

      update(id, { status: "done", path });
    },
    [userId, chatId, update],
  );

  const addFiles = useCallback(
    (input: FileList | File[]) => {
      const files = Array.from(input);
      const images = files.filter((file) => file.type.startsWith("image/"));

      if (images.length < files.length) {
        toast.info("Butler can only look at images for now.");
      }

      const room = MAX_IMAGES_PER_MESSAGE - countRef.current;
      if (images.length > room) {
        toast.info(
          `You can attach up to ${MAX_IMAGES_PER_MESSAGE} images to a message.`,
        );
      }

      const accepted = images.slice(0, Math.max(0, room));
      if (accepted.length === 0) return;

      const added = accepted.map((file) => ({
        file,
        item: {
          id: newId(),
          name: file.name || "Photo",
          previewUrl: URL.createObjectURL(file),
          status: "uploading" as const,
        },
      }));

      countRef.current += added.length;
      setAttachments((current) => [...current, ...added.map((a) => a.item)]);
      added.forEach(({ file, item }) => upload(item.id, file));
    },
    [upload],
  );

  const remove = useCallback(
    (id: string) => {
      const item = attachments.find((a) => a.id === id);
      if (!item) return;

      URL.revokeObjectURL(item.previewUrl);
      // Nothing references it yet, so it can go. Best effort: a leftover
      // file is harmless, and the folder goes when the chat is deleted.
      if (item.path) {
        supabase.storage.from(CHAT_IMAGES_BUCKET).remove([item.path]);
      } else if (item.status === "uploading") {
        removedRef.current.add(id);
      }

      countRef.current = Math.max(0, countRef.current - 1);
      setAttachments((current) => current.filter((a) => a.id !== id));
    },
    [attachments],
  );

  /**
   * Hands the uploaded images over as message file parts and empties the
   * composer. Their object URLs stay alive so the sent message can show
   * them immediately.
   */
  const takeFileParts = useCallback((): FileUIPart[] => {
    const parts = attachments
      .filter((item) => item.status === "done" && item.path)
      .map((item): FileUIPart => {
        sentRef.current.add(item.previewUrl);
        return chatImageFilePart(item.path!, item.name, item.previewUrl);
      });

    attachments
      .filter((item) => !sentRef.current.has(item.previewUrl))
      .forEach((item) => URL.revokeObjectURL(item.previewUrl));

    countRef.current = 0;
    setAttachments([]);
    return parts;
  }, [attachments]);

  // Free the previews of images that were never sent.
  const attachmentsRef = useRef(attachments);
  useEffect(() => {
    attachmentsRef.current = attachments;
  }, [attachments]);
  useEffect(
    () => () => {
      attachmentsRef.current
        .filter((item) => !sentRef.current.has(item.previewUrl))
        .forEach((item) => URL.revokeObjectURL(item.previewUrl));
    },
    [],
  );

  return {
    attachments,
    addFiles,
    remove,
    takeFileParts,
    isUploading: attachments.some((item) => item.status === "uploading"),
    readyCount: attachments.filter((item) => item.status === "done").length,
    canAddMore: attachments.length < MAX_IMAGES_PER_MESSAGE,
  };
}
