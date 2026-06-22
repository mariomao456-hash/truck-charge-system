"use client";

import { useCallback, useEffect, useState } from "react";

type ReceiptImageGalleryProps = {
  images: string[];
  thumbnailClassName?: string;
  emptyText?: string;
};

function normalizeImageUrl(url: string) {
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("/")) {
    return url;
  }
  return `/${url}`;
}

export function ReceiptImageGallery({
  images,
  thumbnailClassName = "h-28 w-28",
  emptyText = "暂无凭证图片",
}: ReceiptImageGalleryProps) {
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const normalizedImages = images.map(normalizeImageUrl);

  const closePreview = useCallback(() => {
    setPreviewIndex(null);
  }, []);

  const showPrevious = useCallback(() => {
    setPreviewIndex((current) => {
      if (current === null) {
        return null;
      }
      return (current - 1 + normalizedImages.length) % normalizedImages.length;
    });
  }, [normalizedImages.length]);

  const showNext = useCallback(() => {
    setPreviewIndex((current) => {
      if (current === null) {
        return null;
      }
      return (current + 1) % normalizedImages.length;
    });
  }, [normalizedImages.length]);

  useEffect(() => {
    if (previewIndex === null) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closePreview();
      }
      if (event.key === "ArrowLeft") {
        showPrevious();
      }
      if (event.key === "ArrowRight") {
        showNext();
      }
    }

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [previewIndex, closePreview, showPrevious, showNext]);

  if (normalizedImages.length === 0) {
    return <p className="text-sm text-zinc-500">{emptyText}</p>;
  }

  return (
    <>
      <div className="flex flex-wrap gap-3">
        {normalizedImages.map((url, index) => (
          <button
            key={`${url}-${index}`}
            type="button"
            onClick={() => setPreviewIndex(index)}
            className={`group relative overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 transition hover:border-emerald-400 hover:shadow-md ${thumbnailClassName}`}
            aria-label={`预览凭证图片 ${index + 1}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={`充电凭证 ${index + 1}`}
              className="h-full w-full object-cover"
              loading="lazy"
            />
            <span className="absolute inset-x-0 bottom-0 bg-black/55 py-1 text-center text-xs text-white opacity-0 transition group-hover:opacity-100">
              点击预览
            </span>
          </button>
        ))}
      </div>

      {previewIndex !== null ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4"
          onClick={closePreview}
          role="dialog"
          aria-modal="true"
          aria-label="凭证图片预览"
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-3 text-white">
              <p className="text-sm">
                凭证预览 {previewIndex + 1} / {normalizedImages.length}
              </p>
              <div className="flex items-center gap-2">
                <a
                  href={normalizedImages[previewIndex]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-white/10 px-3 py-1.5 text-sm transition hover:bg-white/20"
                >
                  新窗口打开
                </a>
                <button
                  type="button"
                  onClick={closePreview}
                  className="rounded-lg bg-white/10 px-3 py-1.5 text-sm transition hover:bg-white/20"
                >
                  关闭
                </button>
              </div>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center rounded-2xl bg-black/40">
              {normalizedImages.length > 1 ? (
                <button
                  type="button"
                  onClick={showPrevious}
                  className="absolute left-2 z-10 rounded-full bg-black/50 px-3 py-2 text-white transition hover:bg-black/70 md:left-4"
                  aria-label="上一张"
                >
                  ←
                </button>
              ) : null}

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={normalizedImages[previewIndex]}
                alt={`充电凭证 ${previewIndex + 1}`}
                className="max-h-[78vh] max-w-full rounded-xl object-contain"
              />

              {normalizedImages.length > 1 ? (
                <button
                  type="button"
                  onClick={showNext}
                  className="absolute right-2 z-10 rounded-full bg-black/50 px-3 py-2 text-white transition hover:bg-black/70 md:right-4"
                  aria-label="下一张"
                >
                  →
                </button>
              ) : null}
            </div>

            {normalizedImages.length > 1 ? (
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {normalizedImages.map((url, index) => (
                  <button
                    key={`thumb-${url}-${index}`}
                    type="button"
                    onClick={() => setPreviewIndex(index)}
                    className={`h-14 w-14 overflow-hidden rounded-lg border-2 ${
                      index === previewIndex
                        ? "border-emerald-400"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={`缩略图 ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
