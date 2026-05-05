import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { getSocket } from "@/lib/socket";
import { useAuth } from "./useAuth";
import type { ApiResponse, IConversation, IUser } from "@/types";

export function useConversations() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const socket = getSocket();

  const fetchConversations = async (): Promise<IConversation[]> => {
    const res = await api.get("/conversations");
    return res.data.data || [];
  };

  const { data: conversations = [], isLoading } = useQuery({
    queryKey: ["conversations"],
    queryFn: fetchConversations,
    enabled: !!user,
  });

  const createConversationMutation = useMutation({
    mutationFn: async (payload: { receiverId: string }) => {
      const res = await api.post<ApiResponse<IConversation>>(
        "/conversations",
        payload
      );
      return res.data.data;
    },
    onMutate: async ({ receiverId }) => {
      await queryClient.cancelQueries({ queryKey: ["conversations"] });
      const previous =
        queryClient.getQueryData<IConversation[]>(["conversations"]) ?? [];

      const otherUser: IUser = { _id: receiverId, name: "", email: "" };

      if (previous.some((c) => c.members.some((m) => m._id === receiverId))) {
        return { previous };
      }
      const temp: IConversation = {
        _id: `temp-${Date.now()}`,
        members: [user as IUser, otherUser],
        lastMessage: null,
        lastMessageAt: null,
        otherUser,
      } as IConversation;

      queryClient.setQueryData(
        ["conversations"],
        (old: IConversation[] | undefined) => [...(old ?? []), temp]
      );
      return { previous };
    },
    onError: (_err, _vars, context: any) => {
      if (context?.previous) {
        queryClient.setQueryData(["conversations"], context.previous);
      }
    },
    onSuccess: (data, _vars) => {
      queryClient.setQueryData(
        ["conversations"],
        (old: IConversation[] | undefined) => {
          const mapped = (old ?? []).map((c) =>
            c._id.startsWith("temp-") ? data : c
          );
          // ensure server value is present
          if (!mapped.find((c) => c?._id === data?._id)) mapped.unshift(data);
          return mapped;
        }
      );
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });

  // Socket listeners: conversation:update and newMessage (update lastMessage)
  useEffect(() => {
    if (!socket) return;

    const onConvUpdate = (payload: {
      conversation: Partial<IConversation>;
    }) => {
      const conv = payload.conversation as IConversation;
      queryClient.setQueryData(
        ["conversations"],
        (old: IConversation[] | undefined) => {
          const arr = old ?? [];
          const exists = arr.find((c) => c._id === conv._id);
          if (exists) {
            return arr.map((c) => (c._id === conv._id ? { ...c, ...conv } : c));
          }
          return [conv as IConversation, ...arr];
        }
      );
    };

    const onNewMessage = (payload: { message: any }) => {
      const msg = payload.message;
      if (!msg?.conversation) return;
      queryClient.setQueryData(
        ["conversations"],
        (old: IConversation[] | undefined) => {
          return (old ?? []).map((c) =>
            c._id === msg.conversation
              ? {
                  ...c,
                  lastMessage: msg.text || (msg.image ? "[Image]" : ""),
                  lastMessageAt: msg.createdAt,
                }
              : c
          );
        }
      );
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    };

    const onUserOffline = (payload: { userId: string; lastOnline: string }) => {
      const { userId, lastOnline } = payload;
      queryClient.setQueryData(
        ["conversations"],
        (old: IConversation[] | undefined) => {
          return (old ?? []).map((conv) => {
            if (conv.otherUser && conv.otherUser._id === userId) {
              return {
                ...conv,
                otherUser: {
                  ...conv.otherUser,
                  isOnline: false,
                  lastOnline,
                },
              };
            }
            return conv;
          });
        }
      );
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    };

    socket.on("conversation:update", onConvUpdate);
    socket.on("newMessage", onNewMessage);
    socket.on("user:offline", onUserOffline);

    return () => {
      socket.off("conversation:update", onConvUpdate);
      socket.off("newMessage", onNewMessage);
      socket.off("user:offline", onUserOffline);
    };
  }, [socket, queryClient]);

  return {
    conversations,
    isLoading,
    createConversation: createConversationMutation.mutateAsync,
  };
}

export default useConversations;
