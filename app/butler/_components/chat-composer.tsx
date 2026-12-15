"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { FileUIPart } from "ai";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { AlertCircle, ArrowUp, ImagePlus, Square, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { MAX_CHAT_MESSAGE_CHARS } from "@/lib/chat/limits";
import { useAuth } from "@/components/Providers/AllProviders";
import { useChatAttachments } from "@/hooks/use-chat-attachments";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/Shad-UI/input-group";
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentGroup,
  AttachmentMedia,
} from "@/components/Shad-UI/attachment";
import { Spinner } from "@/components/Shad-UI/spinner";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/Shad-UI/tooltip";

export type ComposerMessage = { text: string; files: FileUIPart[] };

export type ChatComposerHandle = {
  focus: () => void;
  openFilePicker: () => void;
};

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

// The send arrow lifts off when a message goes; every other swap (stop back
// to send, send greying out) is a quick blurred crossfade.
const iconVariants: Variants = {
  initial: { opacity: 0, scale: 0.6, filter: "blur(4px)" },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.18, ease: EASE_OUT },
  },
  exit: (launching: boolean) =>
    launching
      ? {
          opacity: 0,
          y: -14,
          filter: "blur(2px)",
          transition: { duration: 0.16, ease: EASE_OUT },
        }
      : {
          opacity: 0,
          scale: 0.6,
          filter: "blur(4px)",
          transition: { duration: 0.12, ease: EASE_OUT },
        },
};

function hasFiles(event: DragEvent) {
  return Array.from(event.dataTransfer?.types ?? []).includes("Files");
}

/**
 * Where people write to Butler: a growing text box, photos (picked, pasted
 * or dropped anywhere on the page), and one button that sends, or stops
 * the reply while Butler is writing.
 */
export function ChatComposer({
  chatId,
  busy = false,
  onSubmit,
  onStop,
  autoFocus = false,
  placeholder = "Ask Butler anything",
  className,
  ref,
}: {
  /** Uploads are filed under the chat they belong to. */
  chatId: string;
  /** Butler is replying: the button stops it instead of sending. */
  busy?: boolean;
  onSubmit: (message: ComposerMessage) => void;
  onStop?: () => void;
  autoFocus?: boolean;
  placeholder?: string;
  className?: string;
  ref?: React.Ref<ChatComposerHandle>;
}) {
  const userId = useAuth()?.id;
  const [text, setText] = useState("");
  const [dragging, setDragging] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    attachments,
    addFiles,
    remove,
    takeFileParts,
    isUploading,
    readyCount,
    canAddMore,
  } = useChatAttachments({ userId, chatId });

  useImperativeHandle(
    ref,
    () => ({
      focus: () => textareaRef.current?.focus(),
      openFilePicker: () => fileInputRef.current?.click(),
    }),
    [],
  );

  // Grow with the text, up to the max height set in CSS.
  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [text]);

  // Photos can be dropped anywhere on the page.
  useEffect(() => {
    let depth = 0;

    const onDragEnter = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth += 1;
      setDragging(true);
    };
    const onDragLeave = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDragging(false);
    };
    const onDragOver = (event: DragEvent) => {
      if (hasFiles(event)) event.preventDefault();
    };
    const onDrop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth = 0;
      setDragging(false);
      if (event.dataTransfer?.files.length) {
        addFiles(event.dataTransfer.files);
        textareaRef.current?.focus();
      }
    };

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("drop", onDrop);
    };
  }, [addFiles]);

  const trimmed = text.trim();
  const canSend = (trimmed.length > 0 || readyCount > 0) && !isUploading;

  const submit = useCallback(() => {
    if (busy) return;
    if (isUploading) {
      toast.info("Your photos are still uploading.");
      return;
    }
    if (!canSend) return;

    onSubmit({ text: trimmed, files: takeFileParts() });
    setText("");
  }, [busy, isUploading, canSend, onSubmit, trimmed, takeFileParts]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) {
      return;
    }
    // On touch keyboards Enter makes a new line; the button sends.
    if (window.matchMedia("(pointer: coarse)").matches) return;
    event.preventDefault();
    submit();
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const images = Array.from(event.clipboardData.files).filter((file) =>
      file.type.startsWith("image/"),
    );
    if (images.length === 0) return;
    if (!event.clipboardData.getData("text/plain")) event.preventDefault();
    addFiles(images);
  };

  const nearLimit = text.length > MAX_CHAT_MESSAGE_CHARS * 0.85;

  return (
    <TooltipProvider delayDuration={400}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className={cn("relative w-full", className)}
      >
        <InputGroup
          data-dragging={dragging || undefined}
          className="rounded-[26px] border-neutral-300 bg-lightSurface shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.18)] transition-[border-color,box-shadow] duration-200 data-dragging:border-brandLight dark:border-neutral-800 dark:bg-darkSurface dark:shadow-none dark:data-dragging:border-brandDark has-[[data-slot=input-group-control]:focus-visible]:border-neutral-400 dark:has-[[data-slot=input-group-control]:focus-visible]:border-neutral-600"
        >
          {attachments.length > 0 && (
            <InputGroupAddon
              align="block-start"
              className="cursor-default px-3 pt-3 pb-0"
            >
              <AttachmentGroup className="py-0">
                <AnimatePresence initial={false} mode="popLayout">
                  {attachments.map((item) => (
                    <motion.div
                      key={item.id}
                      layout
                      className="shrink-0"
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.2, ease: EASE_OUT }}
                    >
                      <Attachment
                        state={item.status}
                        orientation="vertical"
                        className="w-16 border-0 bg-transparent has-data-[slot=attachment-media]:p-0 dark:bg-transparent"
                      >
                        <AttachmentMedia variant="image" className="rounded-xl">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={item.previewUrl} alt={item.name} />
                          {item.status === "uploading" && (
                            <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                              <Spinner className="size-5 text-white" />
                            </span>
                          )}
                          {item.status === "error" && (
                            <span className="absolute inset-0 flex items-center justify-center bg-red-600/60 text-white">
                              <AlertCircle className="size-5" />
                            </span>
                          )}
                        </AttachmentMedia>
                        <AttachmentActions>
                          <AttachmentAction
                            aria-label={`Remove ${item.name}`}
                            onClick={() => remove(item.id)}
                          >
                            <X />
                          </AttachmentAction>
                        </AttachmentActions>
                      </Attachment>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </AttachmentGroup>
            </InputGroupAddon>
          )}

          <InputGroupTextarea
            ref={textareaRef}
            rows={1}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={placeholder}
            maxLength={MAX_CHAT_MESSAGE_CHARS}
            autoFocus={autoFocus}
            enterKeyHint="send"
            aria-label="Message Butler"
            className="max-h-52 min-h-13 px-5 pt-4 pb-1 text-base leading-6 placeholder:text-neutral-500 md:text-[15px] dark:placeholder:text-neutral-500"
          />

          <InputGroupAddon
            align="block-end"
            className="cursor-default gap-1 px-2.5 pt-1 pb-2.5"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(event) => {
                if (event.target.files?.length) addFiles(event.target.files);
                event.target.value = "";
              }}
            />
            <Tooltip>
              <TooltipTrigger asChild>
                <InputGroupButton
                  size="icon-sm"
                  aria-label="Add photos"
                  disabled={!canAddMore}
                  onClick={() => fileInputRef.current?.click()}
                  className="size-9 rounded-full text-neutral-600 transition-[background-color,color,transform,scale] duration-150 ease-out hover:text-neutral-900 active:scale-[0.94] dark:text-neutral-400 dark:hover:text-white [&_svg]:size-[18px]"
                >
                  <ImagePlus />
                </InputGroupButton>
              </TooltipTrigger>
              <TooltipContent side="top">Add photos</TooltipContent>
            </Tooltip>

            <span
              className={cn(
                "ml-auto pr-2 text-xs tabular-nums text-neutral-500 transition-opacity duration-200",
                nearLimit ? "opacity-100" : "opacity-0",
                text.length >= MAX_CHAT_MESSAGE_CHARS && "text-red-600 dark:text-red-400",
              )}
            >
              {nearLimit &&
                `${text.length.toLocaleString()} / ${MAX_CHAT_MESSAGE_CHARS.toLocaleString()}`}
            </span>

            <InputGroupButton
              type={busy ? "button" : "submit"}
              size="icon-sm"
              variant="default"
              onClick={busy ? onStop : undefined}
              disabled={!busy && !canSend}
              aria-label={busy ? "Stop Butler" : "Send message"}
              className="size-9 overflow-hidden rounded-full transition-[background-color,color,transform,scale] duration-150 ease-out active:scale-[0.92] disabled:bg-neutral-200 disabled:text-neutral-400 disabled:opacity-100 dark:disabled:bg-neutral-800 dark:disabled:text-neutral-500"
            >
              <AnimatePresence initial={false} mode="popLayout" custom={busy}>
                <motion.span
                  key={busy ? "stop" : "send"}
                  custom={busy}
                  variants={iconVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="flex items-center justify-center"
                >
                  {busy ? (
                    <Square className="size-3.5! fill-current" />
                  ) : (
                    <ArrowUp className="size-[18px]!" strokeWidth={2.25} />
                  )}
                </motion.span>
              </AnimatePresence>
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </form>

      <AnimatePresence>
        {dragging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center bg-lightBackground/90 p-6 dark:bg-black/85"
          >
            <motion.div
              initial={{ scale: 0.96 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.96 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className="flex w-full max-w-md flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-brandLight px-8 py-14 text-center dark:border-brandDark"
            >
              <ImagePlus className="size-8 text-brandLight dark:text-brandDark" />
              <p className="text-lg font-semibold tracking-tight">
                Drop photos to show Butler
              </p>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                Outfits, pieces you like, or a look you want to recreate.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </TooltipProvider>
  );
}
