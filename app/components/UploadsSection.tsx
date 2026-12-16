"use client";

import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  ImagePlus,
  Images,
  LoaderCircle,
  Play,
  Upload,
  X,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

const BUCKET_NAME = "uploads";
const GALLERY_FOLDER = "gallery";
const MAX_FILE_SIZE = 50 * 1024 * 1024;
const PAGE_SIZE = 100;

const MIME_TYPES_BY_EXTENSION: Record<string, string> = {
  avif: "image/avif",
  gif: "image/gif",
  heic: "image/heic",
  heif: "image/heif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  mov: "video/quicktime",
  mp4: "video/mp4",
  png: "image/png",
  webm: "video/webm",
  webp: "image/webp",
};

const IMAGE_MIME_TYPES = new Set([
  "image/avif",
  "image/gif",
  "image/heic",
  "image/heif",
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const VIDEO_MIME_TYPES = new Set([
  "video/3gpp",
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/x-m4v",
]);

type MediaKind = "image" | "video";

type UploadMedia = {
  name: string;
  url: string;
  kind: MediaKind;
};

function getMediaKind(mimeType: string, fileName: string): MediaKind | null {
  const normalizedMimeType = mimeType.toLowerCase();
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  const resolvedMimeType =
    normalizedMimeType || MIME_TYPES_BY_EXTENSION[extension] || "";

  if (IMAGE_MIME_TYPES.has(resolvedMimeType)) {
    return "image";
  }

  if (VIDEO_MIME_TYPES.has(resolvedMimeType)) {
    return "video";
  }

  return null;
}

function getUploadMimeType(file: File): string | null {
  const mimeType =
    (
      file.type ||
      MIME_TYPES_BY_EXTENSION[
        file.name.split(".").pop()?.toLowerCase() ?? ""
      ] ||
      ""
    ).toLowerCase();

  return getMediaKind(mimeType, file.name) ? mimeType : null;
}

export function UploadsSection() {
  const [media, setMedia] = useState<UploadMedia[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const loadMedia = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      setError("Configure o Supabase para carregar as mídias.");
      return;
    }

    setLoading(true);

    try {
      const storage = supabase.storage.from(BUCKET_NAME);
      const files: UploadMedia[] = [];

      for (let offset = 0; ; offset += PAGE_SIZE) {
        const { data, error: listError } = await storage.list(GALLERY_FOLDER, {
          limit: PAGE_SIZE,
          offset,
          sortBy: { column: "created_at", order: "desc" },
        });

        if (listError) {
          throw listError;
        }

        for (const file of data) {
          const kind = file.id
            ? getMediaKind(file.metadata?.mimetype ?? "", file.name)
            : null;

          if (kind) {
            files.push({
              name: file.name,
              url: storage.getPublicUrl(`${GALLERY_FOLDER}/${file.name}`).data
                .publicUrl,
              kind,
            });
          }
        }

        if (data.length < PAGE_SIZE) {
          break;
        }
      }

      setMedia(files);
    } catch (loadError) {
      console.error(loadError);
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Não foi possível carregar as mídias.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadMedia);
  }, [loadMedia]);

  useEffect(() => {
    if (selectedIndex === null) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelectedIndex(null);
      } else if (event.key === "ArrowRight") {
        setSelectedIndex((index) =>
          index === null ? null : (index + 1) % media.length,
        );
      } else if (event.key === "ArrowLeft") {
        setSelectedIndex((index) =>
          index === null ? null : (index - 1 + media.length) % media.length,
        );
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [media.length, selectedIndex]);

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";

    if (!files.length) {
      return;
    }

    setError("");
    setMessage("");

    if (!supabase) {
      setError("Configure o Supabase antes de enviar mídias.");
      return;
    }

    const invalidFile = files.find(
      (file) =>
        !getUploadMimeType(file) || file.size > MAX_FILE_SIZE,
    );

    if (invalidFile) {
      setError(
        invalidFile.size > MAX_FILE_SIZE
          ? "Cada arquivo pode ter no máximo 50 MB."
          : "Selecione apenas fotos ou vídeos compatíveis.",
      );
      return;
    }

    setUploading(true);

    try {
      const storage = supabase.storage.from(BUCKET_NAME);

      for (const file of files) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
        const { error: uploadError } = await storage.upload(
          `${GALLERY_FOLDER}/${crypto.randomUUID()}-${safeName}`,
          file,
          {
            contentType: getUploadMimeType(file) ?? undefined,
            upsert: false,
          },
        );

        if (uploadError) {
          throw uploadError;
        }
      }

      setMessage(
        files.length === 1
          ? "Mídia enviada com sucesso!"
          : "Mídias enviadas com sucesso!",
      );
    } catch (uploadError) {
      console.error(uploadError);
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Não foi possível enviar as mídias.",
      );
    } finally {
      setUploading(false);
      await loadMedia();
    }
  }

  const selectedMedia =
    selectedIndex === null ? null : media[selectedIndex] ?? null;
  const currentIndex = selectedIndex ?? 0;

  return (
    <section
      id="uploads"
      className="flex min-h-screen w-full scroll-mt-6 flex-col items-center justify-center px-4 pb-20 pt-16"
    >
      <div className="w-full max-w-3xl rounded-3xl border border-white/20 bg-white/10 p-6 shadow-2xl backdrop-blur-xl md:p-10">
        <div className="mb-8 text-center">
          <div className="mb-4 flex justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-white/10">
              <Images className="h-7 w-7" aria-hidden="true" />
            </div>
          </div>
          <h2 className="text-4xl font-bold drop-shadow-md">Uploads</h2>
          <p className="mt-3 text-lg">
            Compartilhe as fotos e os vídeos da festa!
          </p>
        </div>

        <label className="mx-auto mb-8 flex w-full max-w-sm cursor-pointer items-center justify-center gap-3 rounded-2xl bg-white px-6 py-4 font-semibold text-black shadow-lg transition hover:scale-[1.01] hover:shadow-xl has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-70">
          {uploading ? (
            <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" />
          ) : (
            <Upload className="h-5 w-5" aria-hidden="true" />
          )}
          {uploading ? "Enviando..." : "Selecionar fotos e vídeos"}
          <input
            type="file"
            accept="image/*,video/*"
            multiple
            disabled={uploading}
            onChange={handleUpload}
            className="sr-only"
            aria-label="Selecionar fotos e vídeos para enviar"
          />
        </label>

        {uploading ? (
          <div
            role="status"
            className="mx-auto mb-6 flex max-w-sm items-center gap-3 rounded-2xl border border-cyan-200/30 bg-cyan-200/10 p-4 text-left"
          >
            <LoaderCircle
              className="h-6 w-6 shrink-0 animate-spin text-cyan-100"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">Enviando suas mídias...</p>
              <p className="text-sm text-white/80">
                Isso pode levar alguns instantes.
              </p>
            </div>
          </div>
        ) : null}
        {error ? (
          <div
            role="alert"
            className="mx-auto mb-6 flex max-w-sm items-center gap-3 rounded-2xl border border-red-200/30 bg-red-200/10 p-4 text-left text-red-100"
          >
            <CircleAlert className="h-6 w-6 shrink-0" aria-hidden="true" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        ) : null}
        {message ? (
          <div
            role="status"
            className="mx-auto mb-6 flex max-w-sm items-center gap-3 rounded-2xl border border-green-200/30 bg-green-200/10 p-4 text-left text-green-100"
          >
            <CircleCheck className="h-6 w-6 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Envio concluído!</p>
              <p className="text-sm">{message}</p>
            </div>
          </div>
        ) : null}

        {loading ? (
          <div className="flex justify-center py-12" role="status">
            <LoaderCircle className="h-8 w-8 animate-spin" aria-label="Carregando mídias" />
          </div>
        ) : media.length ? (
          <div className="grid grid-cols-4 gap-1 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10">
            {media.map((item, index) => (
              <button
                key={item.name}
                type="button"
                onClick={() => setSelectedIndex(index)}
                className="group relative aspect-square cursor-pointer overflow-hidden border border-white/20 bg-black/20 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
                aria-label={`Abrir ${item.kind === "video" ? "vídeo" : "foto"} ${index + 1}`}
              >
                {item.kind === "video" ? (
                  <>
                    <video
                      src={item.url}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      muted
                      playsInline
                      preload="metadata"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <Play className="h-10 w-10 fill-white drop-shadow-lg" aria-hidden="true" />
                    </span>
                  </>
                ) : (
                  <img
                    src={item.url}
                    alt={`Foto ${index + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 py-12 text-center text-white/80">
            <ImagePlus className="h-10 w-10" aria-hidden="true" />
            <p>Ainda não há mídias por aqui. Seja o primeiro a compartilhar!</p>
          </div>
        )}
      </div>

      {selectedMedia ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visualizador de mídias"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedIndex(null);
            }
          }}
        >
          <button
            type="button"
            onClick={() => setSelectedIndex(null)}
            className="absolute right-4 top-4 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20"
            aria-label="Fechar visualizador"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>

          {media.length > 1 ? (
            <>
              <button
                type="button"
                onClick={() =>
                  setSelectedIndex(
                    (currentIndex - 1 + media.length) % media.length,
                  )
                }
                className="absolute left-2 z-10 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20 sm:left-6"
                aria-label="Mídia anterior"
              >
                <ChevronLeft className="h-7 w-7" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setSelectedIndex((currentIndex + 1) % media.length)
                }
                className="absolute right-2 z-10 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20 sm:right-6"
                aria-label="Próxima mídia"
              >
                <ChevronRight className="h-7 w-7" aria-hidden="true" />
              </button>
            </>
          ) : null}

          <div className="flex max-h-full max-w-full items-center justify-center">
            {selectedMedia.kind === "video" ? (
              <video
                src={selectedMedia.url}
                className="max-h-[85vh] max-w-full rounded-xl"
                controls
                autoPlay
                playsInline
              />
            ) : (
              <img
                src={selectedMedia.url}
                alt="Mídia selecionada"
                className="max-h-[85vh] max-w-full rounded-xl object-contain"
              />
            )}
          </div>

          <p className="absolute bottom-4 text-sm text-white/80">
            {currentIndex + 1} de {media.length}
          </p>
        </div>
      ) : null}
    </section>
  );
}
