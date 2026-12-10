export type Mood =
  | "neutral"
  | "smug"
  | "suspicious"
  | "amused"
  | "annoyed"
  | "shocked"
  | "pleased"
  | "deal";

export type DealStatus = "negotiating" | "accepted" | "walked_away";

export interface ChatMessage {
  id: string;
  role: "shopkeeper" | "user" | "system";
  text: string;
  at: number;
  offer?: number | null;
}

export interface Transaction {
  id: string;
  item: string;
  category: string;
  openingOffer: number;
  finalPrice: number;
  quip: string;
  at: number;
  receiptNo?: string;
}

export interface MemoryDeal {
  item: string;
  category: string;
  paid: number;
  at: number;
}

export interface ShopMemory {
  deals: MemoryDeal[];
  claims: string[];
  negotiations: number;
  suspicion: number;
}

export interface SaveState {
  balance: number;
  transactions: Transaction[];
  memory: ShopMemory;
}

export interface Negotiation {
  sid: string;
  itemName: string;
  itemDescription: string;
  category: string;
  condition: string;
  openingOffer: number;
  currentOffer: number | null;
  status: DealStatus;
  messages: ChatMessage[];
  suspicion: number;
  mood: Mood;
  offerToken: string | null;
  createdAt: number;
  demo?: boolean;
}

export interface OfferPayload {
  v: 1;
  sid: string;
  item: string;
  opening: number;
  cap: number;
  amount: number;
  seq: number;
  exp: number;
  jti: string;
}

export interface AppraiseResponse {
  sid: string;
  item: string;
  category: string;
  condition: string;
  openingOffer: number;
  cap: number;
  reply: string;
  suspicion: number;
  mood: Mood;
  offerToken: string;
  demo?: boolean;
}

export interface NegotiateResponse {
  reply: string;
  offer: number | null;
  status: DealStatus;
  suspicion: number;
  mood: Mood;
  offerToken: string | null;
  demo?: boolean;
}

export interface AcceptResponse {
  amount: number;
  item: string;
  receiptNo: string;
  acceptedAt: number;
}

export interface ApiError {
  error: string;
}
