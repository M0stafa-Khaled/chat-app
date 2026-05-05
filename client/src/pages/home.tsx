import { ChatContainer } from "@/components/chat/chat-container";
import { RightSidebar } from "@/components/chat/right-sidebar";
import { Sidebar } from "@/components/chat/sidebar";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import type { IUser } from "@/types";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

const Home = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [selectedUser, setSelectedUser] = useState<IUser | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
    }
  }, [isAuthenticated, navigate]);

  return (
    <div className="text-foreground h-full w-full overflow-hidden">
      <div
        className={cn(
          "relative grid h-full min-h-0 grid-cols-1 overflow-hidden",
          // Desktop: left 280px, center flexible, right 320px when user selected
          selectedUser
            ? "lg:grid-cols-[500px_1fr_320px]"
            : "lg:grid-cols-[500px_1fr]"
        )}
      >
        {/* Sidebar: show on mobile when no chat selected, always on md+ */}
        <div
          className={cn(
            "min-h-0 overflow-hidden",
            selectedUser ? "hidden lg:block" : "block lg:block"
          )}
        >
          <Sidebar
            selectedUser={selectedUser}
            setSelectedUser={setSelectedUser}
          />
        </div>

        {/* Chat area: show on mobile when chat is selected, always on md+ */}
        <div
          className={cn(
            "min-h-0 overflow-hidden",
            selectedUser ? "block lg:block" : "hidden lg:block"
          )}
        >
          <ChatContainer
            selectedUser={selectedUser}
            setSelectedUser={setSelectedUser}
          />
        </div>

        {/* Right sidebar: only on md+ and when user selected */}
        {selectedUser && (
          <div className="hidden min-h-0 overflow-hidden lg:block">
            <RightSidebar selectedUser={selectedUser} />
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;
