import { useCallback, useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { getSocket } from "@/lib/socket";
import { useAuth } from "./useAuth";
import type { IMessage } from "@/types";

type SendPayload = { text?: string; imageFile?: File };

type MessagePagination = {
  total: number;
  limit: number;
  skip: number;
  hasMore: boolean;
  nextSkip: number;
};

type MessagesResponse = {
  messages: IMessage[];
  pagination: MessagePagination;
};

const PAGE_SIZE = 20;

export default function useMessages(conversationId: string | null) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const socket = getSocket();

  const [messages, setMessages] = useState<IMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);

  const clearUnreadCount = useCallback(() => {
    if (!conversationId) return;

    queryClient.setQueryData(["conversations"], (old: any[] | undefined) => {
      return (old ?? []).map((conversation) =>
        conversation._id === conversationId
          ? { ...conversation, unreadCount: 0 }
          : conversation
      );
    });
    queryClient.invalidateQueries({ queryKey: ["conversations"] });
  }, [conversationId, queryClient]);

  const markMessageAsRead = useCallback(
    async (messageId: string) => {
      if (!messageId) return;
      try {
        await api.patch(`/messages/${messageId}/read`);
        clearUnreadCount();
      } catch (error) {
        console.error("Failed to mark message as read:", error);
      }
    },
    [clearUnreadCount]
  );

  const fetchMessagesPage = useCallback(
    async (skip = 0): Promise<MessagesResponse> => {
      if (!conversationId) {
        return {
          messages: [],
          pagination: {
            total: 0,
            limit: PAGE_SIZE,
            skip: 0,
            hasMore: false,
            nextSkip: 0,
          },
        };
      }

      const res = await api.get("/messages", {
        params: { conversationId, limit: PAGE_SIZE, skip },
      });

      return res.data.data as MessagesResponse;
    },
    [conversationId]
  );

  useEffect(() => {
    let cancelled = false;

    const loadInitialMessages = async () => {
      if (!conversationId || !user) {
        setMessages([]);
        setHasMore(false);
        return;
      }

      setIsLoading(true);
      setIsLoadingMore(false);
      setMessages([]);

      try {
        const page = await fetchMessagesPage(0);
        if (cancelled) return;

        setMessages(page.messages);
        setHasMore(page.pagination.hasMore);
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to load messages:", error);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    loadInitialMessages();

    return () => {
      cancelled = true;
    };
  }, [conversationId, user, fetchMessagesPage]);

  // Mark all messages in the conversation as read when it opens.
  useEffect(() => {
    if (!conversationId || !user) return;

    const markAsRead = async () => {
      try {
        await api.patch(`/messages/conversation/${conversationId}/read`);
        clearUnreadCount();
      } catch (error) {
        console.error("Failed to mark conversation as read:", error);
      }
    };

    markAsRead();
  }, [conversationId, user, clearUnreadCount, queryClient]);

  const loadMoreMessages = useCallback(async () => {
    if (!conversationId || !hasMore || isLoadingMore) return;

    setIsLoadingMore(true);

    try {
      const page = await fetchMessagesPage(messages.length);
      setMessages((previousMessages) => [
        ...page.messages,
        ...previousMessages,
      ]);
      setHasMore(page.pagination.hasMore);
    } catch (error) {
      console.error("Failed to load more messages:", error);
    } finally {
      setIsLoadingMore(false);
    }
  }, [
    conversationId,
    hasMore,
    isLoadingMore,
    fetchMessagesPage,
    messages.length,
  ]);

  const sendMessageMutation = useMutation({
    mutationFn: async (payload: SendPayload) => {
      if (!conversationId) throw new Error("No conversation selected");

      const form = new FormData();
      form.append("conversationId", conversationId);
      if (payload.text) form.append("text", payload.text);
      if (payload.imageFile) form.append("image", payload.imageFile);

      const res = await api.post("/messages/send", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      return res.data.data as IMessage;
    },
    onMutate: async (payload) => {
      if (!conversationId || !user) return;

      await queryClient.cancelQueries({
        queryKey: ["messages", conversationId],
      });

      const previousMessages = messages;

      const temp: IMessage = {
        _id: `temp-${Date.now()}`,
        sender: user,
        text: payload.text ?? null,
        image: payload.imageFile
          ? URL.createObjectURL(payload.imageFile)
          : null,
        seen: false,
        conversation: conversationId,
        createdAt: null,
        updatedAt: new Date().toISOString(),
        isMe: true,
      } as IMessage;

      setMessages((currentMessages) => [...currentMessages, temp]);

      return { previousMessages, tempId: temp._id };
    },
    onError: (_error, _payload, context: any) => {
      if (context?.previousMessages) {
        setMessages(context.previousMessages);
      }
    },
    onSuccess: (data, _payload, context: any) => {
      if (!conversationId) return;

      setMessages((currentMessages) =>
        currentMessages.map((message) =>
          message._id === context?.tempId ? { ...data, isMe: true } : message
        )
      );

      queryClient.setQueryData(["conversations"], (old: any[] | undefined) => {
        return (old ?? []).map((conversation) =>
          conversation._id === data.conversation
            ? {
                ...conversation,
                lastMessage: data.text ?? (data.image ? "[Image]" : ""),
                lastMessageAt: data.createdAt,
              }
            : conversation
        );
      });

      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });

  const deleteMessageMutation = useMutation({
    mutationFn: async (messageId: string) => {
      if (!messageId) throw new Error("Message ID is required");

      const res = await api.delete(`/messages/${messageId}`);
      return res.data.data as {
        messageId: string;
        conversationId: string;
      };
    },
    onMutate: async (messageId) => {
      const previousMessages = messages;
      setMessages((currentMessages) =>
        currentMessages.filter((message) => message._id !== messageId)
      );
      return { previousMessages };
    },
    onError: (_error, _messageId, context: any) => {
      if (context?.previousMessages) {
        setMessages(context.previousMessages);
      }
    },
    onSuccess: (data) => {
      if (!conversationId || data.conversationId !== conversationId) return;

      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });

  // Keep the open conversation in sync with socket events.
  useEffect(() => {
    if (!socket) return;

    const handler = (payload: { message: IMessage }) => {
      const message = payload.message;
      if (
        !message ||
        !conversationId ||
        message.conversation !== conversationId
      ) {
        return;
      }

      setMessages((currentMessages) => {
        if (currentMessages.some((item) => item._id === message._id)) {
          return currentMessages;
        }

        return [
          ...currentMessages,
          { ...message, isMe: message.sender._id === user?._id },
        ];
      });

      // If chat is open and message is from the other user, mark it as read immediately.
      if (message.sender && message.sender._id !== user?._id) {
        void markMessageAsRead(message._id);
      }
    };

    socket.on("newMessage", handler);

    const readHandler = (payload: {
      messageId: string;
      conversationId: string;
      seen: boolean;
    }) => {
      if (!payload?.messageId || !payload?.conversationId) return;
      if (conversationId && payload.conversationId !== conversationId) return;

      setMessages((currentMessages) =>
        currentMessages.map((message) =>
          message._id === payload.messageId
            ? { ...message, seen: payload.seen }
            : message
        )
      );
    };

    socket.on("message:read", readHandler);

    const deletedHandler = (payload: {
      messageId: string;
      conversationId: string;
    }) => {
      if (!payload?.messageId || !payload?.conversationId) return;
      if (conversationId && payload.conversationId !== conversationId) return;

      setMessages((currentMessages) =>
        currentMessages.filter((message) => message._id !== payload.messageId)
      );
    };

    socket.on("message:deleted", deletedHandler);

    return () => {
      socket.off("newMessage", handler);
      socket.off("message:read", readHandler);
      socket.off("message:deleted", deletedHandler);
    };
  }, [socket, conversationId, user?._id, markMessageAsRead]);

  const refetch = useCallback(async () => {
    if (!conversationId) return;
    setIsLoading(true);
    try {
      const page = await fetchMessagesPage(0);
      setMessages(page.messages);
      setHasMore(page.pagination.hasMore);
    } finally {
      setIsLoading(false);
    }
  }, [conversationId, fetchMessagesPage]);

  return {
    messages,
    isLoading,
    isLoadingMore,
    hasMore,
    loadMoreMessages,
    sendMessage: sendMessageMutation.mutate,
    deleteMessage: deleteMessageMutation.mutate,
    refetch,
  };
}
