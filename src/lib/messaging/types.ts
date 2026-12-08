/** Tipurile trimise de API-ul de mesagerie către UI (fără cod de runtime). */

export type ChatAttachmentDto = {
  id: string;
  name: string;
  size: number;
  contentType: string;
  isImage: boolean;
  /** Ruta noastră: verifică accesul, apoi redirect spre un URL semnat. */
  url: string;
};

export type ChatMessageDto = {
  id: string;
  kind: "USER" | "SYSTEM";
  /** null dacă mesajul e șters. Poate fi "" dacă mesajul are doar fișiere. */
  body: string | null;
  deleted: boolean;
  createdAt: string;
  editedAt: string | null;
  sender: { id: string; name: string; initials: string } | null;
  /** Nonce-ul trimis de client — leagă mesajul optimist de cel salvat. */
  clientNonce: string | null;
  /** Utilizatorii menționați, cu numele curent (pentru evidențiere în text). */
  mentions: Array<{ id: string; name: string }>;
  attachments: ChatAttachmentDto[];
};

export type { ConversationListItem, ConversationHeader } from "./server";
