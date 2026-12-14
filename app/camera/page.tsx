"use client";

import CameraComponent from "@/app/camera/camera-component";
import { Icons } from "@/components/Custom-UI/icons";
import { useCustomerProfile } from "@/components/Providers/UserProvider";
import { toast } from "sonner";
import { base64ToFile } from "@/lib/utils";
import { supabase } from "@/lib/supabase/client";
import { CAMERA_PICTURES_BUCKET } from "@/lib/data/mutations";
import { Check, Download, Share, X } from "lucide-react";
import Image from "next/image";
import React from "react";
import { useTransitionRouter } from "next-view-transitions";
import { Dialog, DialogContent } from "@/components/Shad-UI/dialog";
import { useQueryClient } from "@tanstack/react-query";

/**
 * What to tell someone whose photo didn't save. Supabase's own messages
 * ("Bucket not found", "new row violates row-level security policy") mean
 * nothing to a customer, so they go to the console instead.
 */
function saveErrorMessage(message: string | undefined) {
  if (/row-level security|unauthori[sz]ed|jwt/i.test(message ?? "")) {
    return "Your session has expired. Log in again to save photos.";
  }
  if (/too large|exceeded the maximum/i.test(message ?? "")) {
    return "That photo is too large to save.";
  }
  if (/bucket not found/i.test(message ?? "")) {
    return "Saving photos isn't available right now. Please try again later.";
  }
  return "We couldn't save your photo. Check your connection and try again.";
}

const Camera = () => {
  const customerProfile = useCustomerProfile();
  const [file, setFile] = React.useState<File | null>(null);
  const [savingPicture, setSavingPicture] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [capturedImage, setCapturedImage] = React.useState("");
  const queryClient = useQueryClient();
  const router = useTransitionRouter();

  const handleCapture = (imageData: string) => {
    setCapturedImage(imageData);

    // Convert Base64 string to a File object
    const file = base64ToFile(imageData, `IMG_${Date.now()}.jpg`);
    setFile(file);
  };

  const handleDirectShare = async () => {
    if (!file) {
      setSavingPicture(false);
      toast.error("Take a photo first.");
      return;
    }

    // Check if Web Share API is available
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: "Check out this image!",
          text: "Here's an image I captured.",
          files: [file],
        });
        return;
      } catch {
        // Closing the share sheet rejects too; nothing to tell them.
      }
    } else {
      toast.info("Sharing isn't available on this device. Use download instead.");
    }
  };

  const handleSave = async () => {
    // Some relevant checks
    if (!customerProfile) {
      setSavingPicture(false);
      toast.info("Log in to save photos to your gallery.", {
        action: {
          label: "Log in",
          onClick: () => router.push("/auth/login"),
        },
      });
      return;
    }

    if (saved) {
      toast.info("This photo is already in your gallery.");
      return;
    }

    if (!file) {
      setSavingPicture(false);
      toast.error("Take a photo first.");
      return;
    }

    setSavingPicture(true);

    // Define storage path
    const filePath = `${customerProfile.id}/${file.name}`;

    // Upload the image to a supabase storage bucket
    const { data, error } = await supabase.storage
      .from(CAMERA_PICTURES_BUCKET)
      .upload(filePath, file, { contentType: file.type });

    if (error) {
      console.error("camera: upload failed", error.message);
      toast.error(saveErrorMessage(error.message));
    } else {
      // Get the public url of the image
      const { data: urlData } = supabase.storage
        .from(CAMERA_PICTURES_BUCKET)
        .getPublicUrl(data.path);

      // Insert the details & public url of the image in a database table
      const { error } = await supabase.from("camera_pictures").insert({
        id: data.id,
        image_url: urlData.publicUrl,
        full_path: data.fullPath,
        path: data.path,
      });

      // If there is an error in the insertion, remove the image from the
      // storage bucket (this used the table name before, so it never ran).
      if (error) {
        await supabase.storage.from(CAMERA_PICTURES_BUCKET).remove([data.path]);

        console.error("camera: saving the picture record failed", error.message);
        toast.error(saveErrorMessage(error.message));
      } else {
        toast.success("Saved to your gallery", {
          action: { label: "View", onClick: () => router.push("/profile/gallery") },
        });
        setSaved(true);

        // Simply invalidate all image queries
        queryClient.invalidateQueries({
          predicate: (query) =>
            Array.isArray(query.queryKey) &&
            query.queryKey.includes("camera_pictures"),
        });
      }
    }

    setSavingPicture(false);
  };

  return capturedImage !== "" ? (
    <>
      <div className="absolute inset-0 w-full z-30">

        <Image
          src={capturedImage}
          alt="Captured image"
          width={300}
          height={300}
          className="w-full h-full object-cover"
        />

        <div className="absolute w-full bottom-0 p-6 pb-8 flex items-center justify-center gap-16 text-white">
          <a
            href={capturedImage}
            download={file?.name ?? "IMG.jpg"}
            aria-label="Download photo"
            className="hidden transition-transform active:scale-90 xl:block"
          >
            <Download size={26} />
          </a>
          <button
            type="button"
            aria-label="Download photo"
            onClick={handleDirectShare}
            className="transition-transform active:scale-90 xl:hidden"
          >
            <Download size={26} />
          </button>
          <button
            type="button"
            className="flex h-12 min-w-32 items-center justify-center gap-2 rounded-full bg-white px-6 text-lg font-medium text-black transition-transform duration-150 ease-out active:scale-95 disabled:opacity-70"
            onClick={handleSave}
            disabled={savingPicture}
          >
            {saved ? (
              <>
                <Check key="saved" className="size-5 animate-count-bump" /> Saved
              </>
            ) : savingPicture ? (
              <>
                <Icons.spinner className="size-5 animate-spin" /> Saving
              </>
            ) : (
              "Save"
            )}
          </button>
          <button
            type="button"
            aria-label="Share photo"
            onClick={handleDirectShare}
            className="transition-transform active:scale-90"
          >
            <Share size={26} />
          </button>
        </div>
      </div>

      <button
        type="button"
        aria-label="Discard photo and retake"
        className="absolute top-20 z-40 right-4 flex size-10 items-center justify-center rounded-full bg-black/50 text-white transition-transform active:scale-90"
        onClick={() => {
          setSaved(false);
          setCapturedImage("");
        }}
      >
        <X size={22} />
      </button>
    </>
  ) : (
    <>
      {deleting && (
        <Dialog open={deleting} onOpenChange={setDeleting}>
          <DialogContent
            className="bg-transparent dark:bg-transparent border-none flex items-center justify-center"
            showX={false}
          >
            <p className="flex gap-2 text-xl">
              <Icons.spinner className="animate-spin" />
              Deleting
            </p>
          </DialogContent>
        </Dialog>
      )}

      <CameraComponent
        handleCapture={handleCapture}
        setDeleting={setDeleting}
      />
    </>
  );
};

export default Camera;
