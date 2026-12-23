import Peer, { DataConnection } from 'peerjs';
import { ClientToHostMessage, HostToClientMessage, RoomState } from './types';

const PEER_PREFIX = 'tambola-club-v1-';

const PEER_CONFIG = {
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
    ],
  },
};

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'error';

export function getRoomCodeFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const searchParams = new URLSearchParams(window.location.search);
  const fromQuery = searchParams.get('room');
  if (fromQuery && fromQuery.trim().length >= 4) {
    return fromQuery.trim().toUpperCase();
  }
  const hash = window.location.hash || '';
  const match = hash.match(/room=([A-Za-z0-9]+)/i);
  if (match?.[1]) {
    return match[1].toUpperCase();
  }
  return null;
}

export function buildInviteUrl(roomCode: string): string {
  if (typeof window === 'undefined') return `?room=${roomCode}`;
  const cleanCode = roomCode.trim().toUpperCase();
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?room=${encodeURIComponent(cleanCode)}`;
}

export function setBrowserUrlRoom(roomCode: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (roomCode) {
      url.searchParams.set('room', roomCode.toUpperCase());
    } else {
      url.searchParams.delete('room');
    }
    window.history.replaceState({}, '', url.toString());
  } catch {
    // Ignore history API restrictions in sandboxed iframes
  }
}

export interface HostCallbacks {
  onReady: (peerId: string) => void;
  onStatusChange: (status: ConnectionStatus, detail?: string) => void;
  onClientMessage: (playerId: string | null, conn: DataConnection, msg: ClientToHostMessage) => void;
  onClientDisconnected: (playerId: string) => void;
}

export class TambolaHostPeer {
  private peer: Peer | null = null;
  private connectionsByPlayer = new Map<string, DataConnection>();
  private playerByPeerId = new Map<string, string>();
  private destroyed = false;

  constructor(
    private roomCode: string,
    private callbacks: HostCallbacks,
  ) {}

  public start(): void {
    this.destroyed = false;
    this.callbacks.onStatusChange('connecting', 'Opening PeerJS room…');

    const peerId = `${PEER_PREFIX}${this.roomCode.toUpperCase()}`;
    const peer = new Peer(peerId, PEER_CONFIG);
    this.peer = peer;

    peer.on('open', (id) => {
      if (this.destroyed) return;
      this.callbacks.onStatusChange('connected', 'Room live');
      this.callbacks.onReady(id);
    });

    peer.on('connection', (conn) => {
      if (this.destroyed) {
        conn.close();
        return;
      }

      conn.on('data', (raw) => {
        const msg = raw as ClientToHostMessage;
        if (!msg || typeof msg !== 'object' || !('type' in msg)) return;

        if (msg.type === 'ping') {
          if (conn.open) {
            const pong: HostToClientMessage = { type: 'pong', timestamp: msg.timestamp };
            conn.send(pong);
          }
          return;
        }

        if (msg.type === 'join') {
          this.connectionsByPlayer.set(msg.playerId, conn);
          this.playerByPeerId.set(conn.peer, msg.playerId);
        }

        const mappedPlayerId = this.playerByPeerId.get(conn.peer) ?? null;
        this.callbacks.onClientMessage(mappedPlayerId, conn, msg);
      });

      conn.on('close', () => {
        const playerId = this.playerByPeerId.get(conn.peer);
        if (playerId) {
          if (this.connectionsByPlayer.get(playerId) === conn) {
            this.connectionsByPlayer.delete(playerId);
          }
          this.playerByPeerId.delete(conn.peer);
          this.callbacks.onClientDisconnected(playerId);
        }
      });

      conn.on('error', () => {
        const playerId = this.playerByPeerId.get(conn.peer);
        if (playerId) {
          this.callbacks.onClientDisconnected(playerId);
        }
      });
    });

    peer.on('disconnected', () => {
      if (this.destroyed) return;
      this.callbacks.onStatusChange('reconnecting', 'Reconnecting signaling…');
      setTimeout(() => {
        if (!this.destroyed && this.peer && !this.peer.destroyed && this.peer.disconnected) {
          this.peer.reconnect();
        }
      }, 1500);
    });

    peer.on('error', (err) => {
      if (this.destroyed) return;
      const errType = (err as { type?: string })?.type;
      if (errType === 'unavailable-id') {
        this.callbacks.onStatusChange(
          'error',
          `Room code ${this.roomCode} is already in use. Try creating a fresh room.`,
        );
      } else if (errType === 'network' || errType === 'server-error') {
        this.callbacks.onStatusChange(
          'reconnecting',
          'PeerJS signaling interrupted. Retrying…',
        );
      } else {
        this.callbacks.onStatusChange('error', err.message || 'Peer connection error.');
      }
    });
  }

  public broadcastState(state: RoomState): void {
    const payload: HostToClientMessage = { type: 'state_sync', state };
    this.connectionsByPlayer.forEach((conn) => {
      if (conn.open) {
        try {
          conn.send(payload);
        } catch {
          // Ignore broken pipe; close event will clean up
        }
      }
    });
  }

  public sendToPlayer(playerId: string, msg: HostToClientMessage): void {
    const conn = this.connectionsByPlayer.get(playerId);
    if (conn && conn.open) {
      try {
        conn.send(msg);
      } catch {
        // Ignore send failure
      }
    }
  }

  public closeRoom(reason = 'Host closed the room.'): void {
    const msg: HostToClientMessage = { type: 'room_closed', reason };
    this.connectionsByPlayer.forEach((conn) => {
      if (conn.open) {
        try {
          conn.send(msg);
        } catch {
          // Ignore
        }
      }
    });
    this.destroy();
  }

  public destroy(): void {
    this.destroyed = true;
    this.connectionsByPlayer.forEach((conn) => {
      try {
        conn.close();
      } catch {
        // Ignore
      }
    });
    this.connectionsByPlayer.clear();
    this.playerByPeerId.clear();
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // Ignore
      }
      this.peer = null;
    }
  }
}

export interface GuestCallbacks {
  onStatusChange: (status: ConnectionStatus, detail?: string) => void;
  onHostMessage: (msg: HostToClientMessage) => void;
}

export class TambolaGuestPeer {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private pingTimer: number | null = null;
  private connectTimeout: number | null = null;
  private destroyed = false;

  constructor(
    private roomCode: string,
    private playerId: string,
    private playerName: string,
    private callbacks: GuestCallbacks,
  ) {}

  public connect(): void {
    this.destroyed = false;
    this.clearTimers();
    this.callbacks.onStatusChange('connecting', `Connecting to room ${this.roomCode}…`);

    const peer = new Peer(PEER_CONFIG);
    this.peer = peer;

    this.connectTimeout = window.setTimeout(() => {
      if (!this.destroyed && (!this.conn || !this.conn.open)) {
        this.callbacks.onStatusChange(
          'error',
          `Could not reach room ${this.roomCode}. Make sure the host has the room open and the code matches.`,
        );
      }
    }, 12000);

    peer.on('open', () => {
      if (this.destroyed) return;
      const targetPeerId = `${PEER_PREFIX}${this.roomCode.toUpperCase()}`;
      const conn = peer.connect(targetPeerId, { reliable: true });
      this.conn = conn;

      conn.on('open', () => {
        if (this.destroyed) return;
        this.clearConnectTimeout();
        this.callbacks.onStatusChange('connected', 'Connected to host');
        this.send({
          type: 'join',
          playerId: this.playerId,
          playerName: this.playerName,
        });
        this.startHeartbeat();
      });

      conn.on('data', (raw) => {
        if (this.destroyed) return;
        const msg = raw as HostToClientMessage;
        if (!msg || typeof msg !== 'object' || !('type' in msg)) return;
        if (msg.type === 'pong') return;
        this.callbacks.onHostMessage(msg);
      });

      conn.on('close', () => {
        if (this.destroyed) return;
        this.clearTimers();
        this.callbacks.onStatusChange('error', 'Disconnected from host. Click Reconnect to rejoin.');
      });

      conn.on('error', (err) => {
        if (this.destroyed) return;
        this.clearTimers();
        this.callbacks.onStatusChange(
          'error',
          err?.message || 'Connection to host was interrupted.',
        );
      });
    });

    peer.on('error', (err) => {
      if (this.destroyed) return;
      this.clearTimers();
      const errType = (err as { type?: string })?.type;
      if (errType === 'peer-unavailable') {
        this.callbacks.onStatusChange(
          'error',
          `Room ${this.roomCode} was not found. Ask the host to verify the link or code.`,
        );
      } else {
        this.callbacks.onStatusChange('error', err.message || 'Unable to connect via PeerJS.');
      }
    });
  }

  public send(msg: ClientToHostMessage): boolean {
    if (!this.conn || !this.conn.open) return false;
    try {
      this.conn.send(msg);
      return true;
    } catch {
      return false;
    }
  }

  public leave(): void {
    this.send({ type: 'leave', playerId: this.playerId });
    this.destroy();
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.pingTimer = window.setInterval(() => {
      this.send({ type: 'ping', timestamp: Date.now() });
    }, 15000);
  }

  private stopHeartbeat(): void {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private clearConnectTimeout(): void {
    if (this.connectTimeout !== null) {
      window.clearTimeout(this.connectTimeout);
      this.connectTimeout = null;
    }
  }

  private clearTimers(): void {
    this.stopHeartbeat();
    this.clearConnectTimeout();
  }

  public destroy(): void {
    this.destroyed = true;
    this.clearTimers();
    if (this.conn) {
      try {
        this.conn.close();
      } catch {
        // Ignore
      }
      this.conn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // Ignore
      }
      this.peer = null;
    }
  }
}
