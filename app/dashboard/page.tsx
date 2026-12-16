"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { FileText, Upload, X, CheckCircle2, Loader2 } from "lucide-react";

type UploadedFile = {
  id: string;
  file: File;
  status: "uploading" | "done" | "error";
  progress: number;
};

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export default function Dashboard() {
  const [files, setFiles] = useState<UploadedFile[]>([]);

  const simulateUpload = useCallback((id: string) => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 25 + 10;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        setFiles((prev) =>
          prev.map((f) =>
            f.id === id ? { ...f, status: "done", progress: 100 } : f
          )
        );
      } else {
        setFiles((prev) =>
          prev.map((f) => (f.id === id ? { ...f, progress } : f))
        );
      }
    }, 200);
  }, []);

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const newFiles: UploadedFile[] = acceptedFiles.map((file) => ({
        id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        status: "uploading",
        progress: 0,
      }));

      setFiles((prev) => [...newFiles, ...prev]);
      newFiles.forEach((f) => simulateUpload(f.id));
    },
    [simulateUpload]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
    },
    multiple: true,
  });

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const clearAll = () => setFiles([]);

  return (
    <div className="min-h-dvh bg-gray-50">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="font-display text-4xl tracking-tight text-zinc-900 sm:text-5xl">
          Dashboard
        </h1>
        <p className="mt-2 text-zinc-600">
          Upload documenten als basis voor uw duurzaamheidsrapportage.
        </p>

        {/* Dropzone */}
        <div
          {...getRootProps()}
          className={`mt-8 cursor-pointer rounded-2xl border-2 border-dashed p-10 text-center transition-colors ${
            isDragActive
              ? "border-primary bg-primary/5"
              : "border-gray-300 bg-white hover:border-zinc-400 hover:bg-gray-50"
          }`}
        >
          <input {...getInputProps()} />
          <div className="flex flex-col items-center gap-3">
            <div
              className={`flex size-14 items-center justify-center rounded-full ${
                isDragActive
                  ? "bg-primary/10 text-primary"
                  : "bg-gray-100 text-zinc-500"
              }`}
            >
              <Upload className="size-6" />
            </div>
            {isDragActive ? (
              <p className="text-sm text-primary">
                Bestanden loslaten om te uploaden
              </p>
            ) : (
              <div className="space-y-1">
                <p className="text-sm text-zinc-600">
                  Wij accepteren enkel documenten in PDF-formaat.
                </p>
                <p className="text-sm text-zinc-600">
                  Sleep ze hierheen of selecteer ze handmatig door te klikken!
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Bestandenlijst */}
        {files.length > 0 && (
          <div className="mt-8">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-800">
                Geüploade documenten ({files.length})
              </h2>
              <button
                type="button"
                onClick={clearAll}
                className="text-xs font-medium text-muted-foreground underline-offset-2 hover:text-zinc-900 hover:underline"
              >
                Alles verwijderen
              </button>
            </div>

            <ul className="space-y-2">
              {files.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm"
                >
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-zinc-600">
                    <FileText className="size-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-900">
                      {item.file.name}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{formatBytes(item.file.size)}</span>
                      {item.status === "uploading" && (
                        <>
                          <span>·</span>
                          <span className="flex items-center gap-1">
                            <Loader2 className="size-3 animate-spin" />
                            {Math.round(item.progress)}%
                          </span>
                        </>
                      )}
                      {item.status === "done" && (
                        <>
                          <span>·</span>
                          <span className="flex items-center gap-1 text-green-600">
                            <CheckCircle2 className="size-3.5" />
                            Geüpload
                          </span>
                        </>
                      )}
                    </div>

                    {item.status === "uploading" && (
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-200"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFile(item.id)}
                    aria-label={`${item.file.name} verwijderen`}
                    className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-gray-100 hover:text-red-600"
                  >
                    <X className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}