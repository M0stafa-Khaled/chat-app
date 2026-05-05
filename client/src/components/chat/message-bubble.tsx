import { cn } from "@/lib/utils";
import type { IMessage } from "@/types";
import { CheckCheck, Clock, Reply, Trash } from "lucide-react";
import ImagePreview from "../image-preview";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";

interface MessageBubbleProps {
  message: IMessage;
  onDelete?: (messageId: string) => void;
}

export const MessageBubble = ({
  message: { _id, text, image, createdAt, isMe, seen },
  onDelete,
}: MessageBubbleProps) => {
  return (
    <div className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
      <ContextMenu>
        <ContextMenuTrigger
          className={`max-w-[75%] px-3 py-2 wrap-break-word shadow-sm ${
            isMe
              ? "text-foreground rounded-xl rounded-tr-none bg-[#d9fdd3] dark:bg-[#144d37]"
              : "bg-background text-card-foreground rounded-xl rounded-tl-none"
          }`}
        >
          {image ? (
            <ImagePreview
              src={image}
              alt="Attachment"
              className="mt-2 max-h-72 rounded-lg object-cover"
              height={300}
              width={300}
            />
          ) : null}
          <div className="mt-1">{text}</div>

          <div className="text-muted-foreground mt-1 flex justify-end text-xs opacity-70">
            {createdAt ? (
              <div className="flex w-full items-center justify-between gap-1">
                {isMe ? (
                  <CheckCheck
                    className={cn(
                      "h-4 w-4",
                      seen ? "text-blue-500" : "text-muted-foreground"
                    )}
                  />
                ) : null}
                <div>
                  {new Date(createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
            ) : (
              <Clock className="h-3 w-3" />
            )}
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuGroup>
            <ContextMenuLabel>Message Actions</ContextMenuLabel>
            <ContextMenuItem disabled>
              <Reply />
              Reply
            </ContextMenuItem>
            {isMe && (
              <ContextMenuItem
                variant="destructive"
                disabled={!isMe}
                onClick={() => onDelete?.(_id)}
              >
                <Trash />
                Delete
              </ContextMenuItem>
            )}
          </ContextMenuGroup>
        </ContextMenuContent>
      </ContextMenu>
    </div>
  );
};

export default MessageBubble;
