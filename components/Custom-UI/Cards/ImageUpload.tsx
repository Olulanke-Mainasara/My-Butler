"use client";

import {
  Dropzone,
  DropzoneContent,
  DropzoneEmptyState,
} from "@/components/Shad-UI/dropzone";
import { useSupabaseUpload } from "@/hooks/use-supabase-upload";
import React from "react";

export const ImageUpload = ({
  bucketName,
  path,
  maxFiles,
  maxFileSize,
  onUploadSuccess,
}: {
  bucketName: string;
  path: string;
  maxFiles: number;
  maxFileSize: number;
  /** Receives the stored object names (relative to `path`), in drop order. */
  onUploadSuccess: (imageNames: string[]) => void;
}) => {
  const props = useSupabaseUpload({
    bucketName,
    path,
    allowedMimeTypes: ["image/*"],
    maxFiles,
    maxFileSize,
    upsert: true,
  });

  const { files, successes } = props;

  // Report in the order the files were dropped (the first is used as the
  // cover), not the order the uploads happened to finish.
  const uploadedNames = React.useMemo(
    () =>
      files
        .map((file) => file.objectName)
        .filter((name) => successes.includes(name)),
    [files, successes],
  );

  React.useEffect(() => {
    if (uploadedNames.length > 0) {
      onUploadSuccess(uploadedNames);
    }
  }, [onUploadSuccess, uploadedNames]);

  return (
    <Dropzone
      {...props}
      className="w-full rounded-2xl bg-neutral-50 px-6 py-10 hover:border-neutral-400 dark:bg-neutral-950 dark:hover:border-neutral-500"
    >
      <DropzoneEmptyState />
      <DropzoneContent />
    </Dropzone>
  );
};
