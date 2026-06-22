"use client";

import { useState } from "react";
import { ReceiptImageGallery } from "@/components/receipt-image-gallery";

type ImageUploaderProps = {
  value: string[];
  onChange: (urls: string[]) => void;
  maxFiles?: number;
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: string;
};

export function ImageUploader({
  value,
  onChange,
  maxFiles = 3,
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (!files || files.length === 0) {
      return;
    }

    if (value.length + files.length > maxFiles) {
      setError(`最多上传 ${maxFiles} 张图片`);
      event.target.value = "";
      return;
    }

    setUploading(true);
    setError("");

    try {
      const formData = new FormData();
      Array.from(files).forEach((file) => formData.append("files", file));

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const result = (await response.json()) as ApiResponse<{ urls: string[] }>;
      if (!result.ok || !result.data?.urls) {
        throw new Error(result.error ?? "上传失败");
      }

      onChange([...value, ...result.data.urls]);
    } catch (uploadError) {
      setError(
        uploadError instanceof Error ? uploadError.message : "上传失败",
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  function removeImage(url: string) {
    onChange(value.filter((item) => item !== url));
  }

  return (
    <div className="space-y-3">
      {value.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs text-zinc-500">点击图片可预览，确认无误后再提交</p>
          <ReceiptImageGallery images={value} thumbnailClassName="h-24 w-24" />
          <div className="flex flex-wrap gap-2">
            {value.map((url, index) => (
              <button
                key={url}
                type="button"
                onClick={() => removeImage(url)}
                className="rounded-lg border border-zinc-200 px-2 py-1 text-xs text-red-600 transition hover:bg-red-50"
              >
                删除第 {index + 1} 张
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {value.length < maxFiles ? (
        <label className="inline-flex cursor-pointer items-center rounded-xl border border-dashed border-zinc-300 px-4 py-3 text-sm text-zinc-600 transition hover:border-emerald-400 hover:text-emerald-700">
          <input
            type="file"
            accept="image/jpeg,image/jpg,image/png"
            multiple
            className="hidden"
            disabled={uploading}
            onChange={(event) => void handleUpload(event)}
          />
          {uploading ? "上传中..." : `上传凭证（${value.length}/${maxFiles}）`}
        </label>
      ) : null}

      <p className="text-xs text-zinc-500">
        支持 JPG / PNG / JPEG，单张不超过 10MB，最多 {maxFiles} 张。
      </p>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
