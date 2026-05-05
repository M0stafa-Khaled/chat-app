import { useTheme } from "next-themes";
import ChatHeader from "./chat-header";
import MessageList from "./message-list";
import MessageInput from "./message-input";
import type { IChatUser } from "@/types";
import type { Dispatch, SetStateAction } from "react";
import { cn } from "@/lib/utils";
import { formatDistance } from "date-fns";
import useMessages from "../../hooks/useMessages";
import { useAuth } from "@/hooks/useAuth";
import { getSocket } from "@/lib/socket";
import { useEffect } from "react";
import type { IMessage } from "@/types";

export const ChatContainer = ({
  selectedUser,
  setSelectedUser,
}: {
  selectedUser: IChatUser | null;
  setSelectedUser: Dispatch<SetStateAction<IChatUser | null>>;
}) => {
  const { theme } = useTheme();
  const socket = getSocket();
  const {
    messages,
    sendMessage,
    deleteMessage,
    isLoading,
    isLoadingMore,
    hasMore,
    loadMoreMessages,
  } = useMessages(selectedUser?.conversationId || null);
  const { onlineUsers } = useAuth();

  useEffect(() => {
    if (!socket || !selectedUser) return;

    const handleUserOffline = (payload: {
      userId: string;
      lastOnline: string;
    }) => {
      if (payload.userId === selectedUser._id) {
        setSelectedUser((prev) =>
          prev
            ? { ...prev, isOnline: false, lastOnline: payload.lastOnline }
            : null
        );
      }
    };

    socket.on("user:offline", handleUserOffline);

    return () => {
      socket.off("user:offline", handleUserOffline);
    };
  }, [socket, selectedUser?._id, setSelectedUser, selectedUser]);

  const handleSend = (payload: { text?: string; imageFile?: File }) => {
    sendMessage(payload);
  };

  const handleDeleteMessage = (messageId: IMessage["_id"]) => {
    deleteMessage(messageId);
  };

  const userStatus = onlineUsers?.includes(selectedUser?._id || "")
    ? "online"
    : formatDistance(
        new Date(selectedUser?.lastOnline || new Date()),
        new Date(),
        {
          addSuffix: true,
          includeSeconds: true,
        }
      );

  if (!selectedUser) {
    return (
      <div
        className={cn(
          "flex h-full min-h-0 flex-col items-center justify-center gap-4",
          theme === "dark"
            ? "bg-[url('/chat-bg-dark.jpg')]"
            : "bg-[url('/chat-bg-light.jpg')]"
        )}
      >
        <h2 className="text-2xl font-semibold">Select a chat to start</h2>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col",
        theme === "dark"
          ? "bg-[url('/chat-bg-dark.jpg')]"
          : "bg-[url('/chat-bg-light.jpg')]"
      )}
    >
      <ChatHeader
        name={selectedUser ? selectedUser.name : "Chat"}
        status={userStatus}
        avatarUrl={selectedUser ? selectedUser.avatar : undefined}
        onBack={() => setSelectedUser && setSelectedUser(null)}
      />
      {isLoading ? (
        <div className="flex-1 animate-pulse p-6">
          <div className="mb-4 h-4 w-1/3 rounded bg-gray-300 dark:bg-gray-700"></div>
          <div className="mb-4 h-4 w-1/2 rounded bg-gray-300 dark:bg-gray-700"></div>
          <div className="mb-4 h-4 w-full rounded bg-gray-300 dark:bg-gray-700"></div>
        </div>
      ) : (
        <MessageList
          messages={messages}
          hasMore={hasMore}
          isLoadingMore={isLoadingMore}
          onLoadMore={loadMoreMessages}
          onDeleteMessage={handleDeleteMessage}
        />
      )}

      <div className="flex-none px-4 pb-3">
        <MessageInput onSend={handleSend} />
      </div>
    </div>
  );
};
