import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DataConnection } from 'peerjs';
import { GameTableView } from './components/GameTableView';
import { LeaveConfirmModal } from './components/LeaveConfirmModal';
import { LobbyView } from './components/LobbyView';
import { RulesModal } from './components/RulesModal';
import { TitleScreen } from './components/TitleScreen';
import { WinnersAndSeriesModal } from './components/WinnersAndSeriesModal';
import {
  ConnectionStatus,
  getRoomCodeFromUrl,
  setBrowserUrlRoom,
  TambolaGuestPeer,
  TambolaHostPeer,
} from './game/peerSync';
import { soundFX } from './game/sound';
import {
  clearHostSessionSnapshot,
  getOrCreatePlayerId,
  getSavedPlayerName,
  loadHostSessionSnapshot,
  loadMarkedNumbers,
  loadSeriesHistory,
  saveHostSessionSnapshot,
  saveMarkedNumbers,
  savePlayerName,
  saveSeriesHistory,
} from './game/storage';
import {
  calculateCurrentPot,
  calculatePrizePayouts,
  DEFAULT_ROOM_SETTINGS,
  evaluatePrizeOnTicket,
  formatCurrencyExact,
  generateRoomCode,
  generateTambolaTickets,
  getPlayerTicketCountForLobby,
  PRIZE_MAP,
} from './game/tambolaEngine';
import {
  ClaimRecord,
  ClientToHostMessage,
  HostToClientMessage,
  PlayerInfo,
  PrizeId,
  RoomSettings,
  RoomState,
  RoundRecord,
} from './game/types';

function archiveRoundIfNeeded(state: RoomState): RoundRecord[] {
  const alreadySaved = state.seriesHistory.some((r) => r.roundNumber === state.roundNumber);
  if (alreadySaved) return state.seriesHistory;
  if (state.claims.length === 0 && state.calledNumbers.length === 0) return state.seriesHistory;

  const { totalPot, buyIns } = calculateCurrentPot(state);
  const payouts = calculatePrizePayouts(
    totalPot,
    state.settings.enabledPrizes,
    state.settings.prizePercentages,
  );

  return [
    ...state.seriesHistory,
    {
      roundNumber: state.roundNumber,
      completedAt: Date.now(),
      totalNumbersCalled: state.calledNumbers.length,
      ticketPrice: state.settings.ticketPrice,
      totalPot,
      buyIns,
      claims: state.claims.map((c) => ({
        ...c,
        payoutAmount: payouts[c.prizeId] ?? c.payoutAmount ?? 0,
      })),
    },
  ];
}

export default function App() {
  const localPlayerId = useMemo(() => getOrCreatePlayerId(), []);
  const initialJoinCode = useMemo(() => getRoomCodeFromUrl(), []);

  const [role, setRole] = useState<'none' | 'host' | 'guest'>('none');
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('idle');
  const [connectionDetail, setConnectionDetail] = useState<string>('');
  const [titleError, setTitleError] = useState<string | null>(null);

  const [muted, setMuted] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [winnersModalOpen, setWinnersModalOpen] = useState(false);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [recoverableHostRoom, setRecoverableHostRoom] = useState<RoomState | null>(() =>
    loadHostSessionSnapshot(),
  );
  const [autoCountdown, setAutoCountdown] = useState<number | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    kind: 'win' | 'bogey' | 'info';
    text: string;
  } | null>(null);

  // Local ticket marks: ticketId -> Set of stamped numbers
  const [markedMap, setMarkedMap] = useState<Record<string, number[]>>({});

  // Refs for authoritative sync & PeerJS lifecycle
  const roomStateRef = useRef<RoomState | null>(null);
  const hostPeerRef = useRef<TambolaHostPeer | null>(null);
  const guestPeerRef = useRef<TambolaGuestPeer | null>(null);
  const guestTargetRef = useRef<{ roomCode: string; playerName: string } | null>(null);
  const prevCalledCountRef = useRef<number>(0);
  const prevClaimCountRef = useRef<number>(0);
  const prevRoundNumRef = useRef<number>(0);
  const feedbackTimeoutRef = useRef<number | null>(null);

  const showBanner = useCallback((kind: 'win' | 'bogey' | 'info', text: string) => {
    setFeedbackBanner({ kind, text });
    if (feedbackTimeoutRef.current !== null) {
      window.clearTimeout(feedbackTimeoutRef.current);
    }
    feedbackTimeoutRef.current = window.setTimeout(() => {
      setFeedbackBanner(null);
    }, 5500);
  }, []);

  const commitHostState = useCallback((updater: (prev: RoomState) => RoomState) => {
    const current = roomStateRef.current;
    if (!current) return;
    const next = updater(current);
    roomStateRef.current = next;
    setRoomState(next);
    saveSeriesHistory(next.roomCode, next.seriesHistory);
    saveHostSessionSnapshot(next);
    hostPeerRef.current?.broadcastState(next);
  }, []);

  const teardownPeers = useCallback(() => {
    if (hostPeerRef.current) {
      hostPeerRef.current.destroy();
      hostPeerRef.current = null;
    }
    if (guestPeerRef.current) {
      guestPeerRef.current.destroy();
      guestPeerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      teardownPeers();
      if (feedbackTimeoutRef.current !== null) {
        window.clearTimeout(feedbackTimeoutRef.current);
      }
    };
  }, [teardownPeers]);

  // Unlock Web Audio & SpeechSynthesis on first user interaction (needed for joined players receiving async PeerJS calls)
  useEffect(() => {
    const unlockAudio = () => {
      soundFX.unlock();
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, []);

  // Warn before unintentional browser close, tab close, or page refresh while in a room
  useEffect(() => {
    if (role === 'none' || !roomState) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [role, roomState]);

  // Restore saved local ticket marks whenever roomCode or roundNumber changes
  useEffect(() => {
    if (!roomState) return;
    if (prevRoundNumRef.current !== roomState.roundNumber) {
      prevRoundNumRef.current = roomState.roundNumber;
      setMarkedMap(loadMarkedNumbers(roomState.roomCode, roomState.roundNumber));
      prevCalledCountRef.current = roomState.calledNumbers.length;
      prevClaimCountRef.current = roomState.claims.length;
    }
  }, [roomState]);

  // Audio & voice reactions when a new number is drawn or a prize is won
  useEffect(() => {
    if (!roomState) return;

    if (roomState.calledNumbers.length > prevCalledCountRef.current) {
      const latest = roomState.calledNumbers[roomState.calledNumbers.length - 1];
      soundFX.playCoinDraw();
      if (roomState.settings.voiceAnnouncements) {
        soundFX.speakNumber(latest, roomState.settings.showNicknames);
      }
    }
    prevCalledCountRef.current = roomState.calledNumbers.length;

    if (roomState.claims.length > prevClaimCountRef.current) {
      const latestClaim = roomState.claims[roomState.claims.length - 1];
      const isFullHouse =
        latestClaim.prizeId === 'full_house' || latestClaim.prizeId === 'second_full_house';
      soundFX.playPrizeWin(isFullHouse);
      const moneyNote =
        latestClaim.payoutAmount > 0 ? ` (${formatCurrencyExact(latestClaim.payoutAmount)})` : '';
      showBanner(
        'win',
        `${latestClaim.playerName} won ${latestClaim.prizeName}${moneyNote} at #${latestClaim.winningNumber}!`,
      );
    }
    prevClaimCountRef.current = roomState.claims.length;
  }, [roomState, showBanner]);

  // Automatically open Winners modal when a round finishes
  const prevPhaseRef = useRef<string | null>(null);
  useEffect(() => {
    if (!roomState) {
      prevPhaseRef.current = null;
      return;
    }
    if (prevPhaseRef.current !== 'ROUND_OVER' && roomState.phase === 'ROUND_OVER') {
      setWinnersModalOpen(true);
    }
    prevPhaseRef.current = roomState.phase;
  }, [roomState]);

  // Authoritative Host Claim Processing (used for both Host's own claims and Guest Peer claims)
  const processClaimAsHost = useCallback(
    (playerId: string, ticketId: string, prizeId: PrizeId) => {
      const state = roomStateRef.current;
      if (!state || (state.phase !== 'PLAYING' && state.phase !== 'PAUSED')) return;

      const reply = (ok: boolean, message: string) => {
        if (playerId === localPlayerId) {
          if (!ok) {
            soundFX.playBogey();
            showBanner('bogey', message);
          }
        } else {
          hostPeerRef.current?.sendToPlayer(playerId, {
            type: 'claim_feedback',
            ok,
            prizeId,
            ticketId,
            message,
          });
        }
      };

      if (!state.settings.enabledPrizes.includes(prizeId)) {
        reply(false, 'That prize category is not active in this round.');
        return;
      }

      const existing = state.claims.find((c) => c.prizeId === prizeId);
      if (existing) {
        reply(false, `${existing.prizeName} was already won by ${existing.playerName}.`);
        return;
      }

      const player = state.players.find((p) => p.id === playerId);
      const ticket = player?.tickets.find((t) => t.id === ticketId);
      if (!player || !ticket) {
        reply(false, 'Ticket not found for this round.');
        return;
      }

      const calledSet = new Set(state.calledNumbers);
      const result = evaluatePrizeOnTicket(prizeId, ticket, calledSet, state.claims);

      if (!result.valid) {
        if (state.settings.bogeyRule === 'strict') {
          commitHostState((prev) => ({
            ...prev,
            players: prev.players.map((p) =>
              p.id === playerId
                ? {
                    ...p,
                    tickets: p.tickets.map((t) =>
                      t.id === ticketId ? { ...t, bogey: true } : t,
                    ),
                  }
                : p,
            ),
            lastNotice: {
              id: `notice_${Date.now()}`,
              kind: 'bogey',
              message: `${player.name} had a Bogey on ${PRIZE_MAP[prizeId].name} — ticket ${ticket.serial} disqualified.`,
              timestamp: Date.now(),
            },
          }));
          reply(
            false,
            `Bogey! ${result.reason} Ticket ${ticket.serial} is disqualified for this round.`,
          );
        } else {
          reply(false, `Not valid yet for ${PRIZE_MAP[prizeId].name}: ${result.reason}`);
        }
        return;
      }

      const winningNumber =
        state.calledNumbers.length > 0
          ? state.calledNumbers[state.calledNumbers.length - 1]
          : 0;

      const { totalPot } = calculateCurrentPot(state);
      const payouts = calculatePrizePayouts(
        totalPot,
        state.settings.enabledPrizes,
        state.settings.prizePercentages,
      );
      const payoutAmount = payouts[prizeId] ?? 0;

      const claim: ClaimRecord = {
        prizeId,
        prizeName: PRIZE_MAP[prizeId].name,
        playerId: player.id,
        playerName: player.name,
        ticketId: ticket.id,
        ticketSerial: ticket.serial,
        calledCount: state.calledNumbers.length,
        winningNumber,
        payoutAmount,
        claimedAt: Date.now(),
      };

      commitHostState((prev) => {
        const nextClaims = [...prev.claims, claim];
        const allPrizesClaimed = prev.settings.enabledPrizes.every((pid) =>
          nextClaims.some((c) => c.prizeId === pid),
        );

        const nextPhase = allPrizesClaimed ? 'ROUND_OVER' : prev.phase;
        const interimState: RoomState = {
          ...prev,
          phase: nextPhase,
          claims: nextClaims,
          lastNotice: {
            id: `notice_${Date.now()}`,
            kind: 'win',
            message: `${player.name} won ${claim.prizeName}${payoutAmount > 0 ? ` (${formatCurrencyExact(payoutAmount)})` : ''} at #${winningNumber}!`,
            timestamp: Date.now(),
          },
        };

        return {
          ...interimState,
          seriesHistory: allPrizesClaimed
            ? archiveRoundIfNeeded(interimState)
            : prev.seriesHistory,
        };
      });

      reply(
        true,
        `Verified! You won ${claim.prizeName}${payoutAmount > 0 ? ` (${formatCurrencyExact(payoutAmount)})` : ''}!`,
      );
    },
    [commitHostState, localPlayerId, showBanner],
  );

  const handleHostClientMessage = useCallback(
    (_mappedPlayerId: string | null, conn: DataConnection, msg: ClientToHostMessage) => {
      if (msg.type === 'join') {
        const cleanName = msg.playerName.trim().slice(0, 24) || 'Player';
        commitHostState((prev) => {
          const existing = prev.players.find((p) => p.id === msg.playerId);
          if (existing) {
            // Idempotent reconnection: keep exact tickets and mark connected
            const needsTickets =
              (prev.phase === 'PLAYING' || prev.phase === 'PAUSED') &&
              existing.tickets.length === 0;
            const updatedPlayers = prev.players.map((p) =>
              p.id === msg.playerId
                ? {
                    ...p,
                    name: cleanName,
                    connected: true,
                    tickets: needsTickets
                      ? generateTambolaTickets(
                          prev.settings.ticketsPerPlayer,
                          `R${prev.roundNumber}-${p.id.slice(-3)}`,
                        )
                      : p.tickets,
                  }
                : p,
            );
            return { ...prev, players: updatedPlayers };
          }

          const dealNow = prev.phase === 'PLAYING' || prev.phase === 'PAUSED';
          const newPlayer: PlayerInfo = {
            id: msg.playerId,
            name: cleanName,
            isHost: false,
            connected: true,
            tickets: dealNow
              ? generateTambolaTickets(
                  prev.settings.ticketsPerPlayer,
                  `R${prev.roundNumber}-${msg.playerId.slice(-3)}`,
                )
              : [],
            joinedAt: Date.now(),
          };
          return {
            ...prev,
            players: [...prev.players, newPlayer],
            lastNotice: {
              id: `join_${Date.now()}`,
              kind: 'info',
              message: `${cleanName} joined the table.`,
              timestamp: Date.now(),
            },
          };
        });

        // Also send direct sync to this connection immediately
        if (conn.open && roomStateRef.current) {
          conn.send({ type: 'state_sync', state: roomStateRef.current } as HostToClientMessage);
        }
        return;
      }

      if (msg.type === 'claim_prize') {
        processClaimAsHost(msg.playerId, msg.ticketId, msg.prizeId);
        return;
      }

      if (msg.type === 'leave') {
        commitHostState((prev) => ({
          ...prev,
          players: prev.players.map((p) =>
            p.id === msg.playerId ? { ...p, connected: false } : p,
          ),
        }));
      }
    },
    [commitHostState, processClaimAsHost],
  );

  const startHostingWithState = useCallback(
    (initialState: RoomState) => {
      teardownPeers();
      setTitleError(null);
      setRecoverableHostRoom(null);

      roomStateRef.current = initialState;
      setRoomState(initialState);
      setRole('host');
      setBrowserUrlRoom(initialState.roomCode);
      saveHostSessionSnapshot(initialState);

      const hostPeer = new TambolaHostPeer(initialState.roomCode, {
        onReady: () => {
          setConnectionStatus('connected');
          setConnectionDetail('Room live');
        },
        onStatusChange: (status, detail) => {
          setConnectionStatus(status);
          setConnectionDetail(detail || '');
          if (status === 'error' && detail) {
            setTitleError(detail);
          }
        },
        onClientMessage: handleHostClientMessage,
        onClientDisconnected: (playerId) => {
          commitHostState((prev) => ({
            ...prev,
            players: prev.players.map((p) =>
              p.id === playerId ? { ...p, connected: false } : p,
            ),
          }));
        },
      });

      hostPeerRef.current = hostPeer;
      hostPeer.start();
    },
    [commitHostState, handleHostClientMessage, teardownPeers],
  );

  // HOST: Create Room
  const handleHostRoom = useCallback(
    (hostName: string) => {
      savePlayerName(hostName);
      const code = generateRoomCode();
      const savedSeries = loadSeriesHistory(code);
      const initialState: RoomState = {
        roomCode: code,
        hostId: localPlayerId,
        hostName,
        phase: 'LOBBY',
        roundNumber: savedSeries.length + 1,
        settings: { ...DEFAULT_ROOM_SETTINGS },
        calledNumbers: [],
        lastCalledAt: null,
        players: [
          {
            id: localPlayerId,
            name: hostName,
            isHost: true,
            connected: true,
            tickets: [],
            joinedAt: Date.now(),
          },
        ],
        claims: [],
        seriesHistory: savedSeries,
        lastNotice: null,
      };
      startHostingWithState(initialState);
    },
    [localPlayerId, startHostingWithState],
  );

  // HOST: Resume accidentally refreshed room
  const handleResumeHostRoom = useCallback(() => {
    if (!recoverableHostRoom) return;
    const restored: RoomState = {
      ...recoverableHostRoom,
      players: recoverableHostRoom.players.map((p) =>
        p.id === localPlayerId ? { ...p, connected: true } : { ...p, connected: false },
      ),
    };
    startHostingWithState(restored);
    showBanner(
      'info',
      `Resumed Room ${restored.roomCode}. Players can click Reconnect to rejoin with their tickets.`,
    );
  }, [localPlayerId, recoverableHostRoom, showBanner, startHostingWithState]);

  const handleDismissRecoverable = useCallback(() => {
    clearHostSessionSnapshot();
    setRecoverableHostRoom(null);
  }, []);

  // GUEST: Join Room
  const connectGuest = useCallback(
    (roomCode: string, playerName: string) => {
      soundFX.unlock();
      teardownPeers();
      savePlayerName(playerName);
      setTitleError(null);
      guestTargetRef.current = { roomCode, playerName };
      setConnectionStatus('connecting');
      setConnectionDetail(`Connecting to room ${roomCode}…`);

      const guestPeer = new TambolaGuestPeer(roomCode, localPlayerId, playerName, {
        onStatusChange: (status, detail) => {
          setConnectionStatus(status);
          setConnectionDetail(detail || '');
          if (status === 'error' && !roomStateRef.current) {
            setTitleError(detail || 'Unable to connect to room.');
            setRole('none');
          }
        },
        onHostMessage: (msg) => {
          if (msg.type === 'state_sync') {
            roomStateRef.current = msg.state;
            setRoomState(msg.state);
            setRole('guest');
            setBrowserUrlRoom(msg.state.roomCode);
          } else if (msg.type === 'claim_feedback') {
            if (!msg.ok) {
              soundFX.playBogey();
              showBanner('bogey', msg.message);
            }
          } else if (msg.type === 'room_closed') {
            showBanner('info', msg.reason);
            teardownPeers();
            roomStateRef.current = null;
            setRoomState(null);
            setRole('none');
            setBrowserUrlRoom(null);
            setTitleError(msg.reason);
          }
        },
      });

      guestPeerRef.current = guestPeer;
      guestPeer.connect();
    },
    [localPlayerId, showBanner, teardownPeers],
  );

  const handleReconnectGuest = useCallback(() => {
    const target = guestTargetRef.current;
    if (!target) return;
    connectGuest(target.roomCode, target.playerName);
  }, [connectGuest]);

  // HOST: Update Lobby Settings
  const handleUpdateSettings = useCallback(
    (partial: Partial<RoomSettings>) => {
      if (role !== 'host') return;
      commitHostState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...partial },
      }));
    },
    [commitHostState, role],
  );

  // HOST: Update individual player's ticket count in Lobby
  const handleUpdatePlayerTickets = useCallback(
    (playerId: string, count: number) => {
      if (role !== 'host') return;
      const safe = Math.max(1, Math.min(6, count));
      commitHostState((prev) => ({
        ...prev,
        players: prev.players.map((p) =>
          p.id === playerId ? { ...p, requestedTickets: safe } : p,
        ),
      }));
    },
    [commitHostState, role],
  );

  // HOST: Deal Tickets & Start Round
  const handleStartRound = useCallback(() => {
    if (role !== 'host') return;
    setMarkedMap({});
    commitHostState((prev) => {
      const playersWithTickets = prev.players.map((player) => {
        const count = getPlayerTicketCountForLobby(player, prev.settings);
        if (count === 0) {
          return { ...player, tickets: [] };
        }
        return {
          ...player,
          tickets: generateTambolaTickets(
            count,
            `R${prev.roundNumber}-${player.id.slice(-3)}`,
          ),
        };
      });

      return {
        ...prev,
        phase: 'PLAYING',
        calledNumbers: [],
        lastCalledAt: null,
        claims: [],
        players: playersWithTickets,
        lastNotice: {
          id: `start_${Date.now()}`,
          kind: 'info',
          message: `Round ${prev.roundNumber} started — tickets dealt!`,
          timestamp: Date.now(),
        },
      };
    });
    setWinnersModalOpen(false);
  }, [commitHostState, role]);

  // HOST: Draw Next Number
  const handleDrawNumber = useCallback(() => {
    if (role !== 'host') return;
    const state = roomStateRef.current;
    if (!state || state.phase === 'ROUND_OVER' || state.calledNumbers.length >= 90) return;

    const calledSet = new Set(state.calledNumbers);
    const remaining: number[] = [];
    for (let n = 1; n <= 90; n++) {
      if (!calledSet.has(n)) remaining.push(n);
    }
    if (remaining.length === 0) return;

    const picked = remaining[Math.floor(Math.random() * remaining.length)];

    commitHostState((prev) => {
      const nextCalled = [...prev.calledNumbers, picked];
      const allDrawn = nextCalled.length >= 90;
      const interim: RoomState = {
        ...prev,
        phase: allDrawn ? 'ROUND_OVER' : prev.phase === 'PAUSED' ? 'PLAYING' : prev.phase,
        calledNumbers: nextCalled,
        lastCalledAt: Date.now(),
      };
      return {
        ...interim,
        seriesHistory: allDrawn ? archiveRoundIfNeeded(interim) : prev.seriesHistory,
      };
    });

    if (state.settings.callMode === 'auto') {
      setAutoCountdown(state.settings.autoCallSeconds);
    }
  }, [commitHostState, role]);

  // HOST: Toggle Pause / Call Mode
  const handleTogglePause = useCallback(() => {
    if (role !== 'host') return;
    commitHostState((prev) => ({
      ...prev,
      phase: prev.phase === 'PAUSED' ? 'PLAYING' : 'PAUSED',
    }));
  }, [commitHostState, role]);

  const handleToggleCallMode = useCallback(() => {
    if (role !== 'host') return;
    commitHostState((prev) => {
      const nextMode = prev.settings.callMode === 'auto' ? 'manual' : 'auto';
      return {
        ...prev,
        phase: prev.phase === 'PAUSED' ? 'PLAYING' : prev.phase,
        settings: { ...prev.settings, callMode: nextMode },
      };
    });
  }, [commitHostState, role]);

  // HOST: End Round Manually
  const handleEndRound = useCallback(() => {
    if (role !== 'host') return;
    commitHostState((prev) => {
      const next: RoomState = {
        ...prev,
        phase: 'ROUND_OVER',
        lastNotice: {
          id: `end_${Date.now()}`,
          kind: 'info',
          message: `Round ${prev.roundNumber} concluded by Host.`,
          timestamp: Date.now(),
        },
      };
      return {
        ...next,
        seriesHistory: archiveRoundIfNeeded(next),
      };
    });
    setWinnersModalOpen(true);
  }, [commitHostState, role]);

  // HOST: Start Next Round (archives current round & deals new tickets)
  const handleNextRound = useCallback(() => {
    if (role !== 'host') return;
    setMarkedMap({});
    commitHostState((prev) => {
      const archived = archiveRoundIfNeeded(prev);
      const nextRoundNumber = prev.roundNumber + 1;
      const freshPlayers = prev.players.map((player) => {
        const count = getPlayerTicketCountForLobby(player, prev.settings);
        if (count === 0) {
          return { ...player, tickets: [] };
        }
        return {
          ...player,
          tickets: generateTambolaTickets(
            count,
            `R${nextRoundNumber}-${player.id.slice(-3)}`,
          ),
        };
      });

      return {
        ...prev,
        phase: 'PLAYING',
        roundNumber: nextRoundNumber,
        calledNumbers: [],
        lastCalledAt: null,
        claims: [],
        players: freshPlayers,
        seriesHistory: archived,
        lastNotice: {
          id: `round_${Date.now()}`,
          kind: 'info',
          message: `Round ${nextRoundNumber} started — fresh tickets dealt!`,
          timestamp: Date.now(),
        },
      };
    });
    setWinnersModalOpen(false);
    showBanner('info', 'New round started with fresh tickets.');
  }, [commitHostState, role, showBanner]);

  // HOST: Return to Lobby to tweak rules
  const handleReturnToLobby = useCallback(() => {
    if (role !== 'host') return;
    commitHostState((prev) => {
      const archived = archiveRoundIfNeeded(prev);
      const shouldAdvance = prev.claims.length > 0 || prev.calledNumbers.length > 0;
      return {
        ...prev,
        phase: 'LOBBY',
        roundNumber: shouldAdvance ? prev.roundNumber + 1 : prev.roundNumber,
        calledNumbers: [],
        lastCalledAt: null,
        claims: [],
        seriesHistory: archived,
      };
    });
    setWinnersModalOpen(false);
  }, [commitHostState, role]);

  // HOST: Reset Series History
  const handleResetSeries = useCallback(() => {
    if (role !== 'host') return;
    commitHostState((prev) => ({
      ...prev,
      seriesHistory: [],
    }));
    showBanner('info', 'Multi-game series standings reset.');
  }, [commitHostState, role, showBanner]);

  // Auto-Call Interval Effect (Host only)
  useEffect(() => {
    if (
      role !== 'host' ||
      !roomState ||
      roomState.phase !== 'PLAYING' ||
      roomState.settings.callMode !== 'auto' ||
      roomState.calledNumbers.length >= 90
    ) {
      setAutoCountdown(null);
      return;
    }

    let remaining = roomState.settings.autoCallSeconds;
    setAutoCountdown(remaining);

    const timer = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        remaining = roomState.settings.autoCallSeconds;
        setAutoCountdown(remaining);
        handleDrawNumber();
      } else {
        setAutoCountdown(remaining);
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [
    role,
    roomState?.phase,
    roomState?.settings.callMode,
    roomState?.settings.autoCallSeconds,
    roomState?.roundNumber,
    handleDrawNumber,
  ]);

  // Local Ticket Cell Dabbing
  const handleToggleCell = useCallback(
    (ticketId: string, num: number) => {
      if (!roomState || roomState.phase === 'ROUND_OVER') return;
      const calledSet = new Set(roomState.calledNumbers);
      const currentArr = markedMap[ticketId] ?? [];
      const alreadyMarked = currentArr.includes(num);

      if (!alreadyMarked && roomState.settings.markMode === 'guided' && !calledSet.has(num)) {
        return;
      }

      const nextArr = alreadyMarked
        ? currentArr.filter((n) => n !== num)
        : [...currentArr, num];

      soundFX.playTicketDab(!alreadyMarked);

      const nextMap = { ...markedMap, [ticketId]: nextArr };
      setMarkedMap(nextMap);
      saveMarkedNumbers(roomState.roomCode, roomState.roundNumber, nextMap);
    },
    [markedMap, roomState],
  );

  // Claim Prize (Host validates directly; Guest sends PeerJS message)
  const handleClaimPrize = useCallback(
    (ticketId: string, prizeId: PrizeId) => {
      if (!roomState) return;
      if (role === 'host') {
        processClaimAsHost(localPlayerId, ticketId, prizeId);
      } else if (role === 'guest') {
        const sent = guestPeerRef.current?.send({
          type: 'claim_prize',
          playerId: localPlayerId,
          ticketId,
          prizeId,
        });
        if (!sent) {
          showBanner('bogey', 'Not connected to host. Reconnect to submit your claim.');
        }
      }
    },
    [localPlayerId, processClaimAsHost, role, roomState, showBanner],
  );

  // Request Leave Room (opens confirmation modal to avoid accidental exit)
  const handleRequestLeaveRoom = useCallback(() => {
    setLeaveConfirmOpen(true);
  }, []);

  // Confirmed Leave Room
  const handleConfirmLeaveRoom = useCallback(() => {
    setLeaveConfirmOpen(false);
    if (role === 'host') {
      hostPeerRef.current?.closeRoom('The host ended the session.');
      clearHostSessionSnapshot();
      setRecoverableHostRoom(null);
    } else if (role === 'guest') {
      guestPeerRef.current?.leave();
    }
    teardownPeers();
    roomStateRef.current = null;
    prevRoundNumRef.current = 0;
    prevCalledCountRef.current = 0;
    prevClaimCountRef.current = 0;
    setRoomState(null);
    setRole('none');
    setConnectionStatus('idle');
    setConnectionDetail('');
    setWinnersModalOpen(false);
    setFeedbackBanner(null);
    setBrowserUrlRoom(null);
  }, [role, teardownPeers]);

  // Mute toggle
  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFX.setMuted(next);
      return next;
    });
  }, []);

  // Keyboard shortcuts (Space = Draw as Host, M = Mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isInput) return;

      if (e.key.toLowerCase() === 'm') {
        handleToggleMute();
      } else if (
        e.code === 'Space' &&
        role === 'host' &&
        roomState?.phase === 'PLAYING' &&
        !rulesOpen &&
        !winnersModalOpen &&
        !leaveConfirmOpen
      ) {
        e.preventDefault();
        handleDrawNumber();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleDrawNumber,
    handleToggleMute,
    leaveConfirmOpen,
    role,
    roomState?.phase,
    rulesOpen,
    winnersModalOpen,
  ]);

  // Convert markedMap arrays to Sets for Ticket rendering
  const markedByTicketSets = useMemo(() => {
    const result: Record<string, Set<number>> = {};
    for (const [tid, nums] of Object.entries(markedMap)) {
      result[tid] = new Set(nums);
    }
    return result;
  }, [markedMap]);

  const otherConnectedCount = useMemo(() => {
    if (!roomState) return 0;
    return roomState.players.filter((p) => p.id !== localPlayerId && p.connected).length;
  }, [localPlayerId, roomState]);

  return (
    <>
      {!roomState || role === 'none' ? (
        <TitleScreen
          initialName={getSavedPlayerName()}
          initialJoinCode={initialJoinCode}
          recoverableHostRoom={recoverableHostRoom}
          connecting={connectionStatus === 'connecting'}
          errorMessage={titleError}
          muted={muted}
          onToggleMute={handleToggleMute}
          onOpenRules={() => setRulesOpen(true)}
          onHostRoom={handleHostRoom}
          onJoinRoom={connectGuest}
          onResumeHostRoom={handleResumeHostRoom}
          onDismissRecoverable={handleDismissRecoverable}
        />
      ) : roomState.phase === 'LOBBY' ? (
        <LobbyView
          roomState={roomState}
          isHost={role === 'host'}
          localPlayerId={localPlayerId}
          connectionStatus={connectionStatus}
          connectionDetail={connectionDetail}
          muted={muted}
          onToggleMute={handleToggleMute}
          onOpenRules={() => setRulesOpen(true)}
          onOpenSeries={() => setWinnersModalOpen(true)}
          onUpdateSettings={handleUpdateSettings}
          onUpdatePlayerTickets={handleUpdatePlayerTickets}
          onStartRound={handleStartRound}
          onLeaveRoom={handleRequestLeaveRoom}
          onReconnect={role === 'guest' ? handleReconnectGuest : undefined}
        />
      ) : (
        <GameTableView
          roomState={roomState}
          isHost={role === 'host'}
          localPlayerId={localPlayerId}
          markedByTicket={markedByTicketSets}
          connectionStatus={connectionStatus}
          connectionDetail={connectionDetail}
          autoCountdown={autoCountdown}
          muted={muted}
          feedbackBanner={feedbackBanner}
          onToggleMute={handleToggleMute}
          onOpenRules={() => setRulesOpen(true)}
          onOpenWinnersModal={() => setWinnersModalOpen(true)}
          onDrawNumber={handleDrawNumber}
          onTogglePause={handleTogglePause}
          onToggleCallMode={handleToggleCallMode}
          onEndRound={handleEndRound}
          onReturnToLobby={handleReturnToLobby}
          onToggleCell={handleToggleCell}
          onClaimPrize={handleClaimPrize}
          onLeaveRoom={handleRequestLeaveRoom}
          onReconnect={role === 'guest' ? handleReconnectGuest : undefined}
        />
      )}

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />

      {roomState && (
        <>
          <WinnersAndSeriesModal
            open={winnersModalOpen}
            roomState={roomState}
            isHost={role === 'host'}
            isRoundOverBanner={roomState.phase === 'ROUND_OVER'}
            onClose={() => setWinnersModalOpen(false)}
            onNextRound={handleNextRound}
            onResetSeries={handleResetSeries}
          />
          <LeaveConfirmModal
            open={leaveConfirmOpen}
            isHost={role === 'host'}
            roomCode={roomState.roomCode}
            otherConnectedCount={otherConnectedCount}
            onStay={() => setLeaveConfirmOpen(false)}
            onConfirmLeave={handleConfirmLeaveRoom}
          />
        </>
      )}
    </>
  );
}
