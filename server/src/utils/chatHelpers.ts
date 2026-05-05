import { Types } from "mongoose";

export function computeMembersKey(
  members: (Types.ObjectId | string)[]
): string {
  const sorted = members.map(String).sort();
  return `${sorted[0]}_${sorted[1]}`;
}

export function getOtherUser<T extends { _id: any }>(
  members: T[] | (string | Types.ObjectId)[],
  currentUserId: string
): T | null {
  if (!members) return null;
  const other = (members as any[]).find((m) => {
    const id = m && m._id ? m._id.toString() : m.toString();
    return id !== currentUserId;
  });
  return (other as T) || null;
}

export function attachIsMe<T extends { sender: any }>(
  messages: T[],
  currentUserId: string
): (T & { isMe: boolean })[] {
  return messages.map((m) => ({
    ...m,
    isMe:
      m.sender && m.sender._id
        ? m.sender._id.toString() === currentUserId
        : m.sender && m.sender.toString
          ? m.sender.toString() === currentUserId
          : false,
  }));
}
