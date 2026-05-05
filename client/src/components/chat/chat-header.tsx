import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Phone, MoreHorizontal, ArrowLeft } from "lucide-react";

interface ChatHeaderProps {
  name: string;
  status?: string;
  avatarUrl?: string | null;
  onBack?: () => void;
}

export const ChatHeader = ({
  name,
  status,
  avatarUrl,
  onBack,
}: ChatHeaderProps) => {
  return (
    <header className="border-border bg-background flex items-center justify-between gap-4 border-b px-4 py-3">
      <div className="flex items-center gap-3">
        {onBack ? (
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={onBack}
            aria-label="Back to chats"
          >
            <ArrowLeft />
          </Button>
        ) : null}
        <Avatar>
          <AvatarImage src={avatarUrl || undefined} alt={name} />
          <AvatarFallback>{name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <div className="truncate font-semibold">{name}</div>
          {status ? (
            <div className="text-muted-foreground truncate text-sm">
              {status}
            </div>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon-lg" disabled>
          <Phone className="size-5" />
        </Button>
        <Button variant="ghost" size="icon-lg">
          <MoreHorizontal className="size-5" />
        </Button>
      </div>
    </header>
  );
};

export default ChatHeader;
