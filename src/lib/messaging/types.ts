/** Tipurile trimise de API-ul de mesagerie către UI (fără cod de runtime). */

export type ChatMessageDto = {
  id: string;
  kind: "USER" | "SYSTEM";
  body: string | null;
  deleted: boolean;
  createdAt: string;
  editedAt: string | null;
  sender: { id: string; name: string; initials: string } | null;
};

export type { ConversationListItem, ConversationHeader } from "./server";
