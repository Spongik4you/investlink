/**
 * Numele canalelor și forma evenimentelor de timp real.
 * Comun serverului și clientului — fără dependențe.
 *
 *  chat:conv:<id>    mesaje noi/editate/șterse, citiri, „resincronizează"
 *  chat:user:<id>    „lista ta s-a schimbat" (mesaj nou undeva, notificare, membru nou)
 *  chat:typing:<id>  „X scrie…" — singurul canal pe care clienții publică
 */
import type { ChatMessageDto } from "@/lib/messaging/types";

export const convChannel = (id: string) => `chat:conv:${id}`;
export const userChannel = (id: string) => `chat:user:${id}`;
export const typingChannel = (id: string) => `chat:typing:${id}`;

export type ConvEvents = {
  /** Mesaj nou sau modificat (editare/ștergere): clientul îl înlocuiește după id. */
  message: ChatMessageDto;
  /** Cineva a citit conversația (pentru „Seen"). */
  read: { userId: string; at: string };
  /** S-a schimbat ceva ce nu trimitem ca eveniment (membri, mesaje automate): reîncarcă. */
  resync: Record<string, never>;
};

export type UserEvents = {
  /** Lista de conversații / badge-ul / clopoțelul trebuie reîmprospătate. */
  inbox: { conversationId?: string; notifications?: boolean; membership?: boolean };
};

export const TYPING_EVENT = "typing";
