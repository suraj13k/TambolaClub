export type PrizeId =
  | 'early_five'
  | 'early_seven'
  | 'top_line'
  | 'middle_line'
  | 'bottom_line'
  | 'four_corners'
  | 'star'
  | 'bamboo'
  | 'breakfast'
  | 'lunch'
  | 'dinner'
  | 'full_house'
  | 'second_full_house';

export interface PrizeDefinition {
  id: PrizeId;
  name: string;
  shortLabel: string;
  description: string;
  isDefault: boolean;
  category: 'core' | 'bonus';
  order: number;
}

export type CallMode = 'manual' | 'auto';
export type BogeyRule = 'friendly' | 'strict';
export type MarkMode = 'guided' | 'free';
export type RoomPhase = 'LOBBY' | 'PLAYING' | 'PAUSED' | 'ROUND_OVER';

export interface RoomSettings {
  enabledPrizes: PrizeId[];
  ticketsPerPlayer: number; // 1..6
  ticketPrice: number; // USD per ticket (e.g. 5)
  prizePercentages: Partial<Record<PrizeId, number>>; // Percentage of total pot per prize (target sum 100)
  callMode: CallMode;
  autoCallSeconds: number; // 4, 6, 8, 10
  bogeyRule: BogeyRule;
  markMode: MarkMode;
  highlightCalledOnTicket: boolean;
  hostPlays: boolean;
  voiceAnnouncements: boolean;
  showNicknames: boolean;
}

export interface Ticket {
  id: string;
  serial: string;
  /** 3 rows x 9 columns. Null indicates a blank cell. */
  grid: (number | null)[][];
  bogey: boolean;
}

export interface ClaimRecord {
  prizeId: PrizeId;
  prizeName: string;
  playerId: string;
  playerName: string;
  ticketId: string;
  ticketSerial: string;
  calledCount: number;
  winningNumber: number;
  payoutAmount: number;
  claimedAt: number;
}

export interface PlayerInfo {
  id: string;
  name: string;
  isHost: boolean;
  connected: boolean;
  /** Optional lobby override for how many tickets this player buys (1..6). Falls back to settings.ticketsPerPlayer. */
  requestedTickets?: number;
  tickets: Ticket[];
  joinedAt: number;
}

export interface RoundBuyIn {
  playerId: string;
  playerName: string;
  ticketCount: number;
  buyIn: number;
}

export interface RoundRecord {
  roundNumber: number;
  completedAt: number;
  totalNumbersCalled: number;
  ticketPrice: number;
  totalPot: number;
  buyIns: RoundBuyIn[];
  claims: ClaimRecord[];
}

export interface RoomEventNotice {
  id: string;
  kind: 'win' | 'bogey' | 'info';
  message: string;
  timestamp: number;
}

export interface RoomState {
  roomCode: string;
  hostId: string;
  hostName: string;
  phase: RoomPhase;
  roundNumber: number;
  settings: RoomSettings;
  calledNumbers: number[];
  lastCalledAt: number | null;
  players: PlayerInfo[];
  claims: ClaimRecord[];
  seriesHistory: RoundRecord[];
  lastNotice: RoomEventNotice | null;
}

export type ClientToHostMessage =
  | {
      type: 'join';
      playerId: string;
      playerName: string;
    }
  | {
      type: 'claim_prize';
      playerId: string;
      ticketId: string;
      prizeId: PrizeId;
    }
  | {
      type: 'leave';
      playerId: string;
    }
  | {
      type: 'ping';
      timestamp: number;
    };

export type HostToClientMessage =
  | {
      type: 'state_sync';
      state: RoomState;
    }
  | {
      type: 'claim_feedback';
      ok: boolean;
      prizeId: PrizeId;
      ticketId: string;
      message: string;
    }
  | {
      type: 'pong';
      timestamp: number;
    }
  | {
      type: 'room_closed';
      reason: string;
    };
