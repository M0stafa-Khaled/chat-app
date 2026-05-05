import { useEffect, useRef } from "react";
import MessageBubble from "./message-bubble";
import type { IMessage } from "@/types";

export const MessageList = ({
  messages,
  hasMore = false,
  isLoadingMore = false,
  onLoadMore,
  onDeleteMessage,
}: {
  messages: IMessage[];
  hasMore?: boolean;
  isLoadingMore?: boolean;
  onLoadMore?: () => void;
  onDeleteMessage?: (messageId: string) => void;
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const previousMessagesRef = useRef<IMessage[]>([]);

  const isPrependedHistory = (currentMessages: IMessage[]) => {
    const previousMessages = previousMessagesRef.current;

    if (
      previousMessages.length === 0 ||
      currentMessages.length <= previousMessages.length
    ) {
      return false;
    }

    const offset = currentMessages.length - previousMessages.length;

    return previousMessages.every(
      (message, index) => currentMessages[index + offset]?._id === message._id
    );
  };

  useEffect(() => {
    const viewport = viewportRef.current;

    if (!viewport) return;

    if (isPrependedHistory(messages)) {
      previousMessagesRef.current = messages;
      return;
    }

    if (isLoadingMore) {
      previousMessagesRef.current = messages;
      return;
    }

    viewport.scrollTo({ top: viewport.scrollHeight, behavior: "smooth" });
    previousMessagesRef.current = messages;
  }, [messages, isLoadingMore]);

  return (
    <div ref={viewportRef} className="min-h-0 flex-1 overflow-y-auto p-6">
      <div className="flex flex-col gap-3">
        {hasMore ? (
          <button
            type="button"
            onClick={onLoadMore}
            disabled={isLoadingMore}
            className="border-border bg-background text-foreground hover:bg-muted mx-auto mb-2 rounded-full border px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoadingMore
              ? "Loading older messages..."
              : "Load older messages"}
          </button>
        ) : null}
        {messages.map((m) => (
          <MessageBubble
            key={m._id}
            message={m}
            onDelete={onDeleteMessage}
          />
        ))}
      </div>
    </div>
  );
};

export default MessageList;
