"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Smile, Paperclip, Mic, Send, X } from "lucide-react";

interface MessageInputProps {
  onSend: (payload: { text?: string; imageFile?: File }) => void;
  disabled?: boolean;
}

export const MessageInput = ({ onSend, disabled }: MessageInputProps) => {
  const [text, setText] = React.useState("");
  const [imageFile, setImageFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const onPickImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const submit = () => {
    if (disabled) return;
    const t = text.trim();
    if (!t && !imageFile) return;

    onSend({
      text: t || undefined,
      imageFile: imageFile ?? undefined,
    });

    setText("");
    clearImage();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="bg-background mx-4 mb-3 rounded-3xl p-3">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onPickImage}
        disabled={disabled}
      />

      {previewUrl ? (
        <div className="mb-3 flex items-center gap-3 rounded-xl border p-2">
          <img
            src={previewUrl}
            alt="Selected"
            className="h-16 w-16 rounded-lg object-cover"
          />
          <div className="min-w-0 flex-1 text-sm">{imageFile?.name}</div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={clearImage}
            aria-label="Remove image"
            disabled={disabled}
          >
            <X className="size-4" />
          </Button>
        </div>
      ) : null}

      <div className="flex items-center gap-2 rounded-full">
        <Button
          variant="ghost"
          size="icon-lg"
          className="rounded-full"
          aria-label="emoji"
          disabled
        >
          <Smile className="size-5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          className="rounded-full"
          aria-label="attach image"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled}
        >
          <Paperclip className="size-5" />
        </Button>
        <div className="flex-1">
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Type a message"
            aria-label="Type a message"
            disabled={disabled}
            className="border-none bg-transparent text-lg! focus:ring-0 focus-visible:ring-0 focus-visible:ring-transparent dark:bg-transparent"
          />
        </div>
        {text.trim() === "" && !imageFile ? (
          <Button
            variant="ghost"
            className="rounded-full"
            size="icon-lg"
            aria-label="record"
            disabled
          >
            <Mic className="size-5" />
          </Button>
        ) : (
          <Button
            variant="default"
            size="icon-lg"
            onClick={submit}
            aria-label="send"
            className="rounded-full bg-green-500 hover:bg-green-600"
            disabled={disabled}
          >
            <Send className="size-5" />
          </Button>
        )}
      </div>
    </div>
  );
};

export default MessageInput;
