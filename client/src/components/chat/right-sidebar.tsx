import type { IChatUser } from "@/types";
import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface IRightSidebarProps {
  selectedUser: IChatUser;
}

export const RightSidebar = ({ selectedUser }: IRightSidebarProps) => {
  return (
    <aside className="border-border hidden h-full min-h-0 flex-col gap-4 overflow-hidden border-l px-4 py-6 lg:flex">
      <div className="flex flex-col items-center justify-center gap-4 text-center">
        <Avatar size="lg" className="h-30! w-30!">
          <AvatarImage
            src={selectedUser.avatar || ""}
            alt={selectedUser.name}
          />
          <AvatarFallback>{selectedUser.name.charAt(0)}</AvatarFallback>
          {selectedUser.isOnline && <AvatarBadge className="bg-green-500" />}
        </Avatar>
        <div>
          <h3 className="text-lg font-semibold">{selectedUser.name}</h3>
          <p className="text-muted-foreground text-sm">{selectedUser.email}</p>
          <p className="text-muted-foreground text-sm">{selectedUser.bio}</p>
        </div>
      </div>

      <Separator />

      <div className="flex flex-col gap-3">
        <Button variant="ghost">Message</Button>
        <Button variant="outline" disabled>
          Call
        </Button>
      </div>

      <div className="text-muted-foreground mt-auto text-sm">
        <p>Last seen recently</p>
      </div>
    </aside>
  );
};
