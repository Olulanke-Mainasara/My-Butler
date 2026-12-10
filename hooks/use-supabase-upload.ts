import { supabase } from "@/lib/supabase/client";
import { buildStorageObjectName } from "@/lib/utils";
import { useCallback, useMemo, useState } from "react";
import {
  type FileError,
  type FileRejection,
  useDropzone,
} from "react-dropzone";

interface FileWithPreview extends File {
  preview?: string;
  errors: readonly FileError[];
  /**
   * Generated name the file is stored under (see buildStorageObjectName).
   * Also its identity in this hook and the dropzone UI, since two different
   * files can share an original name like "image.jpg".
   */
  objectName: string;
}

// Same file picked twice, as opposed to two different files that just
// happen to share a name.
const isSameFile = (a: File, b: File) =>
  a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;

type UseSupabaseUploadOptions = {
  /**
   * Name of bucket to upload files to in your Supabase project
   */
  bucketName: string;
  /**
   * Folder to upload files to in the specified bucket within your Supabase project.
   *
   * Defaults to uploading files to the root of the bucket
   *
   * e.g If specified path is `test`, your file will be uploaded as `test/file_name`
   */
  path?: string;
  /**
   * Allowed MIME types for each file upload (e.g `image/png`, `text/html`, etc). Wildcards are also supported (e.g `image/*`).
   *
   * Defaults to allowing uploading of all MIME types.
   */
  allowedMimeTypes?: string[];
  /**
   * Maximum upload size of each file allowed in bytes. (e.g 1000 bytes = 1 KB)
   */
  maxFileSize?: number;
  /**
   * Maximum number of files allowed per upload.
   */
  maxFiles?: number;
  /**
   * The number of seconds the asset is cached in the browser and in the Supabase CDN.
   *
   * This is set in the Cache-Control: max-age=<seconds> header. Defaults to 3600 seconds.
   */
  cacheControl?: number;
  /**
   * When set to true, the file is overwritten if it exists.
   *
   * When set to false, an error is thrown if the object already exists. Defaults to `false`
   */
  upsert?: boolean;
};

type UseSupabaseUploadReturn = ReturnType<typeof useSupabaseUpload>;

const useSupabaseUpload = (options: UseSupabaseUploadOptions) => {
  const {
    bucketName,
    path,
    allowedMimeTypes = [],
    maxFileSize = Number.POSITIVE_INFINITY,
    maxFiles = 1,
    cacheControl = 3600,
    upsert = false,
  } = options;

  const [files, setFilesState] = useState<FileWithPreview[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [errors, setErrors] = useState<{ name: string; message: string }[]>([]);
  const [successes, setSuccesses] = useState<string[]>([]);

  // Every change to the file list goes through here. Once the list is back
  // within maxFiles, the "too many files" errors no longer apply; an empty
  // list also clears upload errors.
  const setFiles = useCallback(
    (next: FileWithPreview[]) => {
      const cleaned =
        next.length <= maxFiles
          ? next.map((file) =>
              file.errors.some((e) => e.code === "too-many-files")
                ? Object.assign(file, {
                    errors: file.errors.filter(
                      (e) => e.code !== "too-many-files",
                    ),
                  })
                : file,
            )
          : next;
      setFilesState(cleaned);
      if (next.length === 0) setErrors([]);
    },
    [maxFiles],
  );

  const isSuccess = useMemo(() => {
    if (errors.length === 0 && successes.length === 0) {
      return false;
    }
    if (errors.length === 0 && successes.length === files.length) {
      return true;
    }
    return false;
  }, [errors.length, successes.length, files.length]);

  const onDrop = useCallback(
    (acceptedFiles: File[], fileRejections: FileRejection[]) => {
      const validFiles = acceptedFiles
        .filter((file) => !files.some((x) => isSameFile(x, file)))
        .map((file) => {
          (file as FileWithPreview).preview = URL.createObjectURL(file);
          (file as FileWithPreview).errors = [];
          (file as FileWithPreview).objectName = buildStorageObjectName(file);
          return file as FileWithPreview;
        });

      const invalidFiles = fileRejections.map(({ file, errors }) => {
        (file as unknown as FileWithPreview).preview = URL.createObjectURL(file);
        (file as unknown as FileWithPreview).errors = errors;
        (file as unknown as FileWithPreview).objectName =
          buildStorageObjectName(file);
        return file as unknown as FileWithPreview;
      });

      const newFiles = [...files, ...validFiles, ...invalidFiles];

      setFiles(newFiles);
    },
    [files, setFiles]
  );

  const dropzoneProps = useDropzone({
    onDrop,
    noClick: true,
    accept: allowedMimeTypes.reduce(
      (acc, type) => ({ ...acc, [type]: [] }),
      {}
    ),
    maxSize: maxFileSize,
    maxFiles: maxFiles,
    multiple: maxFiles !== 1,
  });

  const onUpload = useCallback(async () => {
    setLoading(true);

    // Supports partial successes: hitting "Upload" again only uploads the
    // files that haven't succeeded yet (failed ones included), each once.
    const filesToUpload = files.filter(
      (f) => !successes.includes(f.objectName)
    );

    const responses = await Promise.all(
      filesToUpload.map(async (file) => {
        const { error } = await supabase.storage
          .from(bucketName)
          .upload(
            !!path ? `${path}/${file.objectName}` : file.objectName,
            file,
            {
              cacheControl: cacheControl.toString(),
              upsert,
            }
          );
        if (error) {
          return { name: file.objectName, message: error.message };
        } else {
          return { name: file.objectName, message: undefined };
        }
      })
    );

    const responseErrors = responses.filter((x) => x.message !== undefined);
    // if there were errors previously, this function tried to upload the files again so we should clear/overwrite the existing errors.
    setErrors(responseErrors);

    const responseSuccesses = responses.filter((x) => x.message === undefined);
    const newSuccesses = Array.from(
      new Set([...successes, ...responseSuccesses.map((x) => x.name)])
    );
    setSuccesses(newSuccesses);

    setLoading(false);
  }, [files, path, bucketName, successes, cacheControl, upsert]);

  return {
    files,
    setFiles,
    successes,
    isSuccess,
    loading,
    errors,
    setErrors,
    onUpload,
    maxFileSize: maxFileSize,
    maxFiles: maxFiles,
    allowedMimeTypes,
    ...dropzoneProps,
  };
};

export {
  useSupabaseUpload,
  type UseSupabaseUploadOptions,
  type UseSupabaseUploadReturn,
};
