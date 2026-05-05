import type { IChatUser } from "@/types";
import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Avatar,
  AvatarImage,
  AvatarFallback,
  AvatarBadge,
} from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EllipsisVertical } from "lucide-react";
import { ToggleTheme } from "../toggle-theme";
import { Link } from "react-router";
import { useConversations } from "@/hooks/useConversations";
import { useAuth } from "@/hooks/useAuth";
import { useSearchUsers } from "@/hooks/useUsers";
import { useDebounce } from "@/hooks/useDebounce";

interface ISidebarProps {
  selectedUser: IChatUser | null;
  setSelectedUser: Dispatch<SetStateAction<IChatUser | null>>;
}

export const Sidebar = ({ selectedUser, setSelectedUser }: ISidebarProps) => {
  const { conversations, isLoading, createConversation } = useConversations();
  const [q, setQ] = useState("");

  const debouncedQ = useDebounce(q, 300);

  const { users, isLoading: isSearchLoading } = useSearchUsers(debouncedQ);

  const { logout, onlineUsers } = useAuth();
  const scrollRootRef = useRef<HTMLDivElement | null>(null);

  const handleStartNewChat = async (user: IChatUser) => {
    setQ("");
    const conversation = await createConversation({ receiverId: user._id });
    setSelectedUser({
      ...user,
      conversationId: conversation?._id,
    });
  };

  return (
    <div className="bg-background border-border flex h-full min-h-0 flex-col overflow-hidden border-r">
      {/* Header */}
      <div className="px-3 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold">WhatsApp</h1>
          <div className="flex items-center gap-2">
            <ToggleTheme />
            <div className="group relative py-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size={"icon"}>
                    <EllipsisVertical />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-58 rounded-xl" align="start">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>My Account</DropdownMenuLabel>
                    <DropdownMenuItem asChild className="rounded-lg py-2">
                      <Link to="/profile" className="w-full">
                        Profile
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem
                      variant="destructive"
                      className="rounded-lg py-2"
                      onClick={logout}
                    >
                      Log out
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </div>

      <Separator />
      {/* Search */}
      <div className="px-3 py-3">
        <Input
          placeholder="Search or start new chat"
          className="dark:bg-input/60 placeholder:text-muted-foreground border-border h-11 rounded-full border text-base!"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <Separator />

      {/* Conversations list */}
      <div ref={scrollRootRef} className="min-h-0 flex-1 px-1 pb-2">
        <ScrollArea className="h-full">
          <div className="flex flex-col gap-1 p-2">
            {isLoading ? (
              <div className="text-muted-foreground p-4 text-sm">
                Loading...
              </div>
            ) : (conversations || []).length === 0 ? (
              <div className="text-muted-foreground p-4 text-sm">
                No conversations yet
              </div>
            ) : (
              <>
                {q && (
                  <div className="text-muted-foreground px-2 text-xs font-semibold uppercase">
                    Search Results
                  </div>
                )}
                {users && users?.length > 0 ? (
                  users.map((user) => (
                    <div
                      key={user._id}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        handleStartNewChat(user);
                      }}
                      className={`relative flex items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-[#f6f5f4] focus:outline-none dark:hover:bg-[#2e2f2f]`}
                    >
                      <Avatar>
                        {user.avatar ? (
                          <AvatarImage src={user.avatar} />
                        ) : (
                          <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                        )}
                        {onlineUsers?.includes(user._id) && (
                          <AvatarBadge className="bg-green-500" />
                        )}
                      </Avatar>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <p className={`line-clamp-1 font-medium`}>
                            {user.name}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : isSearchLoading ? (
                  <div className="text-muted-foreground p-4 text-sm">
                    Searching...
                  </div>
                ) : (
                  q && (
                    <div className="text-muted-foreground p-4 text-sm">
                      No users found
                    </div>
                  )
                )}

                {q && <Separator />}

                {(conversations || []).map((c) => {
                  const isSelected = selectedUser?._id === c.otherUser?._id;
                  return (
                    <div
                      key={c._id}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        if (c.otherUser) {
                          setSelectedUser({
                            ...c.otherUser,
                            conversationId: c._id,
                          });
                        }
                      }}
                      className={`relative flex items-center gap-3 rounded-lg px-3 py-2 transition-colors focus:outline-none ${
                        isSelected
                          ? "bg-[#f6f5f4] dark:bg-[#2e2f2f]"
                          : "hover:bg-[#f6f5f4] dark:hover:bg-[#2e2f2f]"
                      }`}
                    >
                      <Avatar>
                        {c.otherUser?.avatar ? (
                          <AvatarImage src={c.otherUser?.avatar} />
                        ) : (
                          <AvatarFallback>
                            {c.otherUser?.name.charAt(0)}
                          </AvatarFallback>
                        )}
                        {onlineUsers?.includes(c.otherUser?._id || "") && (
                          <AvatarBadge className="bg-green-500" />
                        )}
                      </Avatar>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <p className={`line-clamp-1 font-medium`}>
                            {c.otherUser?.name}
                          </p>
                          <span className="text-muted-foreground ml-2 text-xs">
                            {c.lastMessageAt
                              ? new Date(c.lastMessageAt).toLocaleTimeString(
                                  [],
                                  {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  }
                                )
                              : ""}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between">
                          <p className="text-muted-foreground line-clamp-1 text-sm">
                            {c.lastMessage}
                          </p>
                          {c?.unreadCount && c.unreadCount > 0 ? (
                            <span className="text-primary-foreground ml-2 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-green-500 px-2 text-xs font-medium">
                              {c.unreadCount}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};
