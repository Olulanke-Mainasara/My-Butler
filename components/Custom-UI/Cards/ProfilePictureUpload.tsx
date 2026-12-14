"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { supabase } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Icons } from "@/components/Custom-UI/icons";
import { User } from "lucide-react";
import { getFileExtension } from "@/lib/utils";
import { removeAvatar } from "@/lib/data/mutations";

interface Props {
  userId: string;
  currentImageUrl?: string;
  onUpload?: (newUrl: string) => void;
}

export const ProfilePictureUpload: React.FC<Props> = ({
  userId,
  currentImageUrl,
  onUpload,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  // What the circle shows: the saved picture until a new one is uploaded.
  const [imageUrl, setImageUrl] = useState(currentImageUrl || "");

  const handleImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);

    // A new name for every upload, so the URL changes and no cache (the
    // Supabase CDN, the browser, Next's image optimizer) keeps serving the
    // old picture. It keeps the `${userId}.` prefix the old fixed name
    // (`${userId}.${ext}`) had, so any name-based storage policy on the
    // avatars bucket still matches.
    const ext = getFileExtension(file);
    const filePath = `${userId}.${Date.now()}${ext ? `.${ext}` : ""}`;

    try {
      const { error } = await supabase.storage
        .from("avatars")
        .upload(filePath, file);

      if (error) {
        throw error;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from("avatars").getPublicUrl(filePath);

      // The saved picture is left alone here: it's only replaced (and its
      // file deleted) once the form is saved. A picture uploaded earlier in
      // this visit but never saved isn't referenced anywhere, so drop it.
      if (imageUrl && imageUrl !== currentImageUrl) {
        void removeAvatar(supabase, imageUrl);
      }

      setImageUrl(publicUrl);
      onUpload?.(publicUrl);
    } catch {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <div
        className="relative w-28 h-28 rounded-full overflow-hidden border shadow cursor-pointer"
        onClick={handleImageClick}
      >
        {uploading ? (
          <div className="flex items-center justify-center h-full w-full bg-gray-100 dark:bg-black">
            <Icons.spinner className="animate-spin" />
          </div>
        ) : !currentImageUrl && !imageUrl ? (
          <div className="flex items-center justify-center bg-darkBackground text-white dark:bg-lightBackground dark:text-black w-full h-full">
            <User size={80} />
          </div>
        ) : (
          <Image
            src={imageUrl}
            alt="Profile Picture"
            fill
            className="object-cover"
          />
        )}
      </div>

      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
      />

      <p className="text-lg opacity-70">Click the picture to update</p>
    </div>
  );
};
