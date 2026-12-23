import {
  ClaimRecord,
  PlayerInfo,
  PrizeDefinition,
  PrizeId,
  RoomSettings,
  RoomState,
  RoundBuyIn,
  RoundRecord,
  Ticket,
} from './types';

export const PRIZE_CATALOG: PrizeDefinition[] = [
  {
    id: 'early_five',
    name: 'Early Five',
    shortLabel: 'Early 5',
    description: 'First ticket to strike off any 5 called numbers.',
    isDefault: true,
    category: 'core',
    order: 1,
  },
  {
    id: 'top_line',
    name: 'Top Line',
    shortLabel: 'Top Line',
    description: 'All 5 numbers in the top row of a ticket.',
    isDefault: true,
    category: 'core',
    order: 2,
  },
  {
    id: 'middle_line',
    name: 'Middle Line',
    shortLabel: 'Mid Line',
    description: 'All 5 numbers in the middle row of a ticket.',
    isDefault: true,
    category: 'core',
    order: 3,
  },
  {
    id: 'bottom_line',
    name: 'Bottom Line',
    shortLabel: 'Bot Line',
    description: 'All 5 numbers in the bottom row of a ticket.',
    isDefault: true,
    category: 'core',
    order: 4,
  },
  {
    id: 'full_house',
    name: 'Full House',
    shortLabel: 'Full House',
    description: 'All 15 numbers on a single ticket.',
    isDefault: true,
    category: 'core',
    order: 5,
  },
  {
    id: 'second_full_house',
    name: 'Second Full House',
    shortLabel: '2nd House',
    description: 'Second ticket to complete all 15 numbers after Full House.',
    isDefault: false,
    category: 'bonus',
    order: 6,
  },
  {
    id: 'four_corners',
    name: 'Four Corners',
    shortLabel: '4 Corners',
    description: 'First and last numbers of the top row and bottom row (4 numbers).',
    isDefault: false,
    category: 'bonus',
    order: 7,
  },
  {
    id: 'star',
    name: 'Star',
    shortLabel: 'Star',
    description: 'Four Corners plus the center (3rd) number of the middle row (5 numbers).',
    isDefault: false,
    category: 'bonus',
    order: 8,
  },
  {
    id: 'early_seven',
    name: 'Early Seven',
    shortLabel: 'Early 7',
    description: 'First ticket to strike off any 7 called numbers.',
    isDefault: false,
    category: 'bonus',
    order: 9,
  },
  {
    id: 'bamboo',
    name: 'Bamboo',
    shortLabel: 'Bamboo',
    description: 'The center (3rd) number of each of the 3 rows (3 numbers).',
    isDefault: false,
    category: 'bonus',
    order: 10,
  },
  {
    id: 'breakfast',
    name: 'Breakfast',
    shortLabel: 'Breakfast',
    description: 'All numbers in columns 1 to 3 (1–29) on a ticket.',
    isDefault: false,
    category: 'bonus',
    order: 11,
  },
  {
    id: 'lunch',
    name: 'Lunch',
    shortLabel: 'Lunch',
    description: 'All numbers in columns 4 to 6 (30–59) on a ticket.',
    isDefault: false,
    category: 'bonus',
    order: 12,
  },
  {
    id: 'dinner',
    name: 'Dinner',
    shortLabel: 'Dinner',
    description: 'All numbers in columns 7 to 9 (60–90) on a ticket.',
    isDefault: false,
    category: 'bonus',
    order: 13,
  },
];

export const PRIZE_MAP: Record<PrizeId, PrizeDefinition> = PRIZE_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<PrizeId, PrizeDefinition>,
);

const PRIZE_WEIGHTS: Record<PrizeId, number> = {
  full_house: 40,
  second_full_house: 22,
  early_five: 15,
  top_line: 15,
  middle_line: 15,
  bottom_line: 15,
  four_corners: 12,
  star: 12,
  early_seven: 12,
  bamboo: 10,
  breakfast: 12,
  lunch: 12,
  dinner: 12,
};

/**
 * Generates clean integer percentages summing to exactly 100% for the enabled prizes.
 */
export function buildBalancedPrizePercentages(
  enabledPrizes: PrizeId[],
): Partial<Record<PrizeId, number>> {
  if (enabledPrizes.length === 0) return {};

  // Classic standard 5 preset: 15/15/15/15/40
  const standardFive: PrizeId[] = [
    'early_five',
    'top_line',
    'middle_line',
    'bottom_line',
    'full_house',
  ];
  if (
    enabledPrizes.length === 5 &&
    standardFive.every((id) => enabledPrizes.includes(id))
  ) {
    return {
      early_five: 15,
      top_line: 15,
      middle_line: 15,
      bottom_line: 15,
      full_house: 40,
    };
  }

  const ordered = [...enabledPrizes].sort(
    (a, b) => (PRIZE_MAP[a]?.order ?? 99) - (PRIZE_MAP[b]?.order ?? 99),
  );
  const totalWeight = ordered.reduce((sum, id) => sum + (PRIZE_WEIGHTS[id] ?? 10), 0);
  const raw = ordered.map((id) => {
    const exact = ((PRIZE_WEIGHTS[id] ?? 10) / totalWeight) * 100;
    return { id, floored: Math.floor(exact), frac: exact - Math.floor(exact) };
  });

  let allocated = raw.reduce((s, r) => s + r.floored, 0);
  const remainderOrder = [...raw].sort((a, b) => b.frac - a.frac);
  let idx = 0;
  while (allocated < 100 && remainderOrder.length > 0) {
    remainderOrder[idx % remainderOrder.length].floored += 1;
    allocated += 1;
    idx += 1;
  }

  const result: Partial<Record<PrizeId, number>> = {};
  for (const item of raw) {
    result[item.id] = item.floored;
  }
  return result;
}

export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  enabledPrizes: ['early_five', 'top_line', 'middle_line', 'bottom_line', 'full_house'],
  ticketsPerPlayer: 1,
  ticketPrice: 5,
  prizePercentages: {
    early_five: 15,
    top_line: 15,
    middle_line: 15,
    bottom_line: 15,
    full_house: 40,
  },
  callMode: 'manual',
  autoCallSeconds: 6,
  bogeyRule: 'friendly',
  markMode: 'guided',
  highlightCalledOnTicket: false,
  hostPlays: true,
  voiceAnnouncements: true,
  showNicknames: true,
};

export function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(amount: number): string {
  const safe = roundMoney(amount);
  const abs = Math.abs(safe);
  const formatted = Number.isInteger(abs) ? abs.toFixed(0) : abs.toFixed(2);
  return safe < 0 ? `-$${formatted}` : `$${formatted}`;
}

export function formatCurrencyExact(amount: number): string {
  const safe = roundMoney(amount);
  const abs = Math.abs(safe).toFixed(2);
  return safe < 0 ? `-$${abs}` : `$${abs}`;
}

export function formatSignedCurrency(amount: number): string {
  const safe = roundMoney(amount);
  if (Math.abs(safe) < 0.005) return '$0.00';
  const abs = Math.abs(safe).toFixed(2);
  return safe > 0 ? `+$${abs}` : `-$${abs}`;
}

export function getPlayerTicketCountForLobby(
  player: PlayerInfo,
  settings: RoomSettings,
): number {
  if (player.isHost && !settings.hostPlays) return 0;
  return Math.max(1, Math.min(6, player.requestedTickets ?? settings.ticketsPerPlayer));
}

export function buildCurrentRoundBuyIns(roomState: RoomState): RoundBuyIn[] {
  const price = Math.max(0, roomState.settings.ticketPrice || 0);
  if (roomState.phase === 'LOBBY') {
    return roomState.players
      .map((p) => {
        const count = getPlayerTicketCountForLobby(p, roomState.settings);
        return {
          playerId: p.id,
          playerName: p.name,
          ticketCount: count,
          buyIn: roundMoney(count * price),
        };
      })
      .filter((b) => b.ticketCount > 0);
  }

  return roomState.players
    .map((p) => ({
      playerId: p.id,
      playerName: p.name,
      ticketCount: p.tickets.length,
      buyIn: roundMoney(p.tickets.length * price),
    }))
    .filter((b) => b.ticketCount > 0);
}

export function calculateCurrentPot(roomState: RoomState): {
  totalTickets: number;
  totalPot: number;
  buyIns: RoundBuyIn[];
} {
  const buyIns = buildCurrentRoundBuyIns(roomState);
  const totalTickets = buyIns.reduce((sum, b) => sum + b.ticketCount, 0);
  const totalPot = roundMoney(buyIns.reduce((sum, b) => sum + b.buyIn, 0));
  return { totalTickets, totalPot, buyIns };
}

export function getAllocatedPercentageSum(
  enabledPrizes: PrizeId[],
  prizePercentages: Partial<Record<PrizeId, number>>,
): number {
  return roundMoney(
    enabledPrizes.reduce((sum, id) => sum + Math.max(0, Number(prizePercentages[id] ?? 0)), 0),
  );
}

/**
 * Computes exact cent-accurate dollar payouts for each enabled prize from totalPot.
 */
export function calculatePrizePayouts(
  totalPot: number,
  enabledPrizes: PrizeId[],
  prizePercentages: Partial<Record<PrizeId, number>>,
): Record<PrizeId, number> {
  const payouts = {} as Record<PrizeId, number>;
  if (totalPot <= 0 || enabledPrizes.length === 0) {
    for (const id of enabledPrizes) payouts[id] = 0;
    return payouts;
  }

  const ordered = [...enabledPrizes].sort(
    (a, b) => (PRIZE_MAP[a]?.order ?? 99) - (PRIZE_MAP[b]?.order ?? 99),
  );

  const totalPct = getAllocatedPercentageSum(ordered, prizePercentages);
  const targetCents = Math.round(totalPot * Math.min(totalPct, 100)); // totalPot * pct (in cents)
  const raw = ordered.map((id) => {
    const pct = Math.max(0, Number(prizePercentages[id] ?? 0));
    const exactCents = totalPot * pct; // (totalPot * pct / 100) * 100
    return {
      id,
      cents: Math.floor(exactCents),
      frac: exactCents - Math.floor(exactCents),
    };
  });

  // If totalPct === 100, distribute rounding cents cleanly so payouts sum to exact totalPot
  if (Math.abs(totalPct - 100) < 0.001) {
    const totalPotCents = Math.round(totalPot * 100);
    let sumCents = raw.reduce((s, r) => s + r.cents, 0);
    const byFrac = [...raw].sort((a, b) => {
      if (b.frac !== a.frac) return b.frac - a.frac;
      return (PRIZE_MAP[b.id]?.order ?? 0) - (PRIZE_MAP[a.id]?.order ?? 0);
    });
    let idx = 0;
    while (sumCents < totalPotCents && byFrac.length > 0) {
      byFrac[idx % byFrac.length].cents += 1;
      sumCents += 1;
      idx += 1;
    }
  } else {
    let sumCents = raw.reduce((s, r) => s + r.cents, 0);
    const byFrac = [...raw].sort((a, b) => b.frac - a.frac);
    let idx = 0;
    while (sumCents < targetCents && byFrac.length > 0) {
      byFrac[idx % byFrac.length].cents += 1;
      sumCents += 1;
      idx += 1;
    }
  }

  for (const r of raw) {
    payouts[r.id] = roundMoney(r.cents / 100);
  }
  return payouts;
}

export interface PlayerFinancialEntry {
  playerName: string;
  gamesPlayed: number;
  ticketsBought: number;
  totalBuyIn: number;
  totalWon: number;
  net: number;
  winCount: number;
  fullHouses: number;
  prizes: string[];
}

export interface SettlementTransfer {
  from: string;
  to: string;
  amount: number;
}

export function computeRoundFinancialLedger(params: {
  buyIns: RoundBuyIn[];
  claims: ClaimRecord[];
  payouts?: Partial<Record<PrizeId, number>>;
}): PlayerFinancialEntry[] {
  const { buyIns, claims, payouts } = params;
  const map = new Map<string, PlayerFinancialEntry>();

  for (const b of buyIns) {
    const key = b.playerName.trim().toLowerCase();
    const existing = map.get(key) ?? {
      playerName: b.playerName,
      gamesPlayed: 1,
      ticketsBought: 0,
      totalBuyIn: 0,
      totalWon: 0,
      net: 0,
      winCount: 0,
      fullHouses: 0,
      prizes: [],
    };
    existing.ticketsBought += b.ticketCount;
    existing.totalBuyIn = roundMoney(existing.totalBuyIn + b.buyIn);
    map.set(key, existing);
  }

  for (const claim of claims) {
    const key = claim.playerName.trim().toLowerCase();
    const existing = map.get(key) ?? {
      playerName: claim.playerName,
      gamesPlayed: 1,
      ticketsBought: 0,
      totalBuyIn: 0,
      totalWon: 0,
      net: 0,
      winCount: 0,
      fullHouses: 0,
      prizes: [],
    };
    const amount =
      payouts && payouts[claim.prizeId] !== undefined
        ? payouts[claim.prizeId]!
        : claim.payoutAmount ?? 0;
    existing.totalWon = roundMoney(existing.totalWon + amount);
    existing.winCount += 1;
    if (claim.prizeId === 'full_house' || claim.prizeId === 'second_full_house') {
      existing.fullHouses += 1;
    }
    existing.prizes.push(claim.prizeName);
    map.set(key, existing);
  }

  return Array.from(map.values())
    .map((entry) => ({
      ...entry,
      net: roundMoney(entry.totalWon - entry.totalBuyIn),
    }))
    .sort((a, b) => {
      if (b.net !== a.net) return b.net - a.net;
      if (b.totalWon !== a.totalWon) return b.totalWon - a.totalWon;
      return a.playerName.localeCompare(b.playerName);
    });
}

export function computeSeriesFinancialLedger(
  seriesHistory: RoundRecord[],
  activeRound?: {
    roundNumber: number;
    buyIns: RoundBuyIn[];
    claims: ClaimRecord[];
    payouts?: Partial<Record<PrizeId, number>>;
    includeIfActive: boolean;
  },
): {
  entries: PlayerFinancialEntry[];
  totalSeriesPot: number;
  totalSeriesPaidOut: number;
  gamesCount: number;
} {
  const allRounds: {
    buyIns: RoundBuyIn[];
    claims: ClaimRecord[];
    payouts?: Partial<Record<PrizeId, number>>;
  }[] = seriesHistory.map((r) => ({
    buyIns: r.buyIns ?? [],
    claims: r.claims ?? [],
  }));

  if (
    activeRound &&
    activeRound.includeIfActive &&
    !seriesHistory.some((r) => r.roundNumber === activeRound.roundNumber)
  ) {
    allRounds.push({
      buyIns: activeRound.buyIns,
      claims: activeRound.claims,
      payouts: activeRound.payouts,
    });
  }

  const map = new Map<string, PlayerFinancialEntry>();
  let totalSeriesPot = 0;
  let totalSeriesPaidOut = 0;

  for (const round of allRounds) {
    const seenInRound = new Set<string>();

    for (const b of round.buyIns) {
      const key = b.playerName.trim().toLowerCase();
      seenInRound.add(key);
      const existing = map.get(key) ?? {
        playerName: b.playerName,
        gamesPlayed: 0,
        ticketsBought: 0,
        totalBuyIn: 0,
        totalWon: 0,
        net: 0,
        winCount: 0,
        fullHouses: 0,
        prizes: [],
      };
      existing.ticketsBought += b.ticketCount;
      existing.totalBuyIn = roundMoney(existing.totalBuyIn + b.buyIn);
      totalSeriesPot = roundMoney(totalSeriesPot + b.buyIn);
      map.set(key, existing);
    }

    for (const claim of round.claims) {
      const key = claim.playerName.trim().toLowerCase();
      seenInRound.add(key);
      const existing = map.get(key) ?? {
        playerName: claim.playerName,
        gamesPlayed: 0,
        ticketsBought: 0,
        totalBuyIn: 0,
        totalWon: 0,
        net: 0,
        winCount: 0,
        fullHouses: 0,
        prizes: [],
      };
      const amount =
        round.payouts && round.payouts[claim.prizeId] !== undefined
          ? round.payouts[claim.prizeId]!
          : claim.payoutAmount ?? 0;
      existing.totalWon = roundMoney(existing.totalWon + amount);
      totalSeriesPaidOut = roundMoney(totalSeriesPaidOut + amount);
      existing.winCount += 1;
      if (claim.prizeId === 'full_house' || claim.prizeId === 'second_full_house') {
        existing.fullHouses += 1;
      }
      existing.prizes.push(claim.prizeName);
      map.set(key, existing);
    }

    seenInRound.forEach((key) => {
      const entry = map.get(key);
      if (entry) entry.gamesPlayed += 1;
    });
  }

  const entries = Array.from(map.values())
    .map((entry) => ({
      ...entry,
      net: roundMoney(entry.totalWon - entry.totalBuyIn),
    }))
    .sort((a, b) => {
      if (b.net !== a.net) return b.net - a.net;
      if (b.winCount !== a.winCount) return b.winCount - a.winCount;
      return a.playerName.localeCompare(b.playerName);
    });

  return {
    entries,
    totalSeriesPot,
    totalSeriesPaidOut,
    gamesCount: allRounds.length,
  };
}

/**
 * Computes minimal peer-to-peer transfers to settle net balances cleanly.
 */
export function computeSuggestedSettlements(
  entries: PlayerFinancialEntry[],
): SettlementTransfer[] {
  const debtors = entries
    .filter((e) => e.net < -0.005)
    .map((e) => ({ name: e.playerName, amount: roundMoney(-e.net) }))
    .sort((a, b) => b.amount - a.amount);

  const creditors = entries
    .filter((e) => e.net > 0.005)
    .map((e) => ({ name: e.playerName, amount: roundMoney(e.net) }))
    .sort((a, b) => b.amount - a.amount);

  const transfers: SettlementTransfer[] = [];
  let d = 0;
  let c = 0;

  while (d < debtors.length && c < creditors.length) {
    const pay = roundMoney(Math.min(debtors[d].amount, creditors[c].amount));
    if (pay >= 0.01) {
      transfers.push({
        from: debtors[d].name,
        to: creditors[c].name,
        amount: pay,
      });
    }
    debtors[d].amount = roundMoney(debtors[d].amount - pay);
    creditors[c].amount = roundMoney(creditors[c].amount - pay);
    if (debtors[d].amount < 0.01) d += 1;
    if (creditors[c].amount < 0.01) c += 1;
  }

  return transfers;
}

export const TAMBOLA_CALLS: Record<number, string> = {
  1: "Kelly's Eye",
  2: 'One Little Duck',
  3: 'Cup of Tea',
  4: 'Knock at the Door',
  5: 'Man Alive',
  6: 'Half a Dozen',
  7: 'Lucky Seven',
  8: 'Garden Gate',
  9: "Doctor's Orders",
  10: 'A Big Fat Hen',
  11: 'Legs Eleven',
  12: 'One Dozen',
  13: 'Unlucky for Some',
  14: "Valentine's Day",
  15: 'Young and Keen',
  16: 'Sweet Sixteen',
  17: 'Dancing Queen',
  18: 'Coming of Age',
  19: 'Goodbye Teens',
  20: 'One Score',
  21: 'Key of the Door',
  22: 'Two Little Ducks',
  23: 'Thee and Me',
  24: 'Two Dozen',
  25: 'Quarter Century',
  26: 'Pick and Mix',
  27: 'Gateway to Heaven',
  28: 'Overweight',
  29: 'Rise and Shine',
  30: 'Dirty Gertie',
  31: 'Get Up and Run',
  32: 'Buckle My Shoe',
  33: 'All the Threes',
  34: 'Ask for More',
  35: 'Jump and Jive',
  36: 'Three Dozen',
  37: 'More Than Eleven',
  38: 'Christmas Cake',
  39: 'Steps to Heaven',
  40: 'Life Begins',
  41: 'Time for Fun',
  42: 'Winnie the Pooh',
  43: 'Down on Your Knees',
  44: 'Droopy Drawers',
  45: 'Halfway There',
  46: 'Up to Tricks',
  47: 'Four and Seven',
  48: 'Four Dozen',
  49: 'Rise and Shine Again',
  50: 'Half a Century',
  51: 'Tweak of the Thumb',
  52: 'Weeks in a Year',
  53: 'Stuck in the Tree',
  54: 'Clean the Floor',
  55: 'Snakes Alive',
  56: 'Was She Worth It',
  57: 'Heinz Varieties',
  58: 'Make Them Wait',
  59: 'Brighton Line',
  60: 'Five Dozen',
  61: "Baker's Bun",
  62: 'Turn the Screw',
  63: 'Tickle Me',
  64: 'Red Raw',
  65: 'Old Age Pension',
  66: 'Clickety Click',
  67: 'Made in Heaven',
  68: 'Saving Grace',
  69: 'Either Way Up',
  70: 'Three Score and Ten',
  71: 'Bang on the Drum',
  72: 'Six Dozen',
  73: 'Queen Bee',
  74: 'Candy Store',
  75: 'Strive and Strive',
  76: 'Trombones',
  77: 'Sunset Strip',
  78: "Heaven's Gate",
  79: 'One More Time',
  80: 'Eight and Blank',
  81: 'Stop and Run',
  82: 'Straight on Through',
  83: 'Time for Tea',
  84: 'Seven Dozen',
  85: 'Staying Alive',
  86: 'Between the Sticks',
  87: 'Torquay in Devon',
  88: 'Two Fat Ladies',
  89: 'Nearly There',
  90: 'Top of the House',
};

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getColumnPool(col: number): number[] {
  if (col === 0) return [1, 2, 3, 4, 5, 6, 7, 8, 9];
  if (col === 8) return [80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90];
  const start = col * 10;
  return Array.from({ length: 10 }, (_, idx) => start + idx);
}

/**
 * Generates a mathematically valid strip of 6 Tambola tickets (covering 1..90 once each)
 * and returns the requested count (1..6) of tickets.
 */
export function generateTambolaTickets(count: number, seedPrefix = 'T'): Ticket[] {
  const safeCount = Math.max(1, Math.min(6, count));
  const colSizes = [9, 10, 10, 10, 10, 10, 10, 10, 11];
  const ticketCount = 6;

  const counts: number[][] = Array.from({ length: ticketCount }, () => Array(9).fill(1));
  const ticketTotals = Array(ticketCount).fill(9);

  const colOrder = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).sort(
    (a, b) => colSizes[b] - colSizes[a],
  );

  for (const col of colOrder) {
    let remaining = colSizes[col] - ticketCount;
    while (remaining > 0) {
      const eligible = [0, 1, 2, 3, 4, 5].filter(
        (t) => ticketTotals[t] < 15 && counts[t][col] < 3,
      );
      if (eligible.length === 0) {
        return generateTambolaTickets(safeCount, seedPrefix);
      }
      const minTotal = Math.min(...eligible.map((t) => ticketTotals[t]));
      const topCandidates = eligible.filter((t) => ticketTotals[t] === minTotal);
      const preferOnes = topCandidates.filter((t) => counts[t][col] === 1);
      const pool = preferOnes.length > 0 ? preferOnes : topCandidates;
      const chosen = pool[Math.floor(Math.random() * pool.length)];

      counts[chosen][col] += 1;
      ticketTotals[chosen] += 1;
      remaining -= 1;
    }
  }

  const colPools = Array.from({ length: 9 }, (_, col) => shuffle(getColumnPool(col)));
  const colCursors = Array(9).fill(0);
  const strip: Ticket[] = [];

  for (let t = 0; t < ticketCount; t++) {
    const grid: (number | null)[][] = [
      Array(9).fill(null),
      Array(9).fill(null),
      Array(9).fill(null),
    ];

    const rowRemaining = [5, 5, 5];
    const rowMaskPerCol: number[][] = Array.from({ length: 9 }, () => []);

    for (let col = 0; col < 9; col++) {
      if (counts[t][col] === 3) {
        rowMaskPerCol[col] = [0, 1, 2];
        rowRemaining[0] -= 1;
        rowRemaining[1] -= 1;
        rowRemaining[2] -= 1;
      }
    }

    const twoCols = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8].filter((c) => counts[t][c] === 2));
    for (const col of twoCols) {
      const rowsByNeed = shuffle([0, 1, 2]).sort((a, b) => rowRemaining[b] - rowRemaining[a]);
      const chosenRows = rowsByNeed.slice(0, 2).sort((a, b) => a - b);
      rowMaskPerCol[col] = chosenRows;
      rowRemaining[chosenRows[0]] -= 1;
      rowRemaining[chosenRows[1]] -= 1;
    }

    const oneCols = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8].filter((c) => counts[t][c] === 1));
    for (const col of oneCols) {
      const rowsByNeed = shuffle([0, 1, 2]).sort((a, b) => rowRemaining[b] - rowRemaining[a]);
      const chosenRow = rowsByNeed[0];
      rowMaskPerCol[col] = [chosenRow];
      rowRemaining[chosenRow] -= 1;
    }

    if (rowRemaining[0] !== 0 || rowRemaining[1] !== 0 || rowRemaining[2] !== 0) {
      return generateTambolaTickets(safeCount, seedPrefix);
    }

    for (let col = 0; col < 9; col++) {
      const need = counts[t][col];
      const nums = colPools[col]
        .slice(colCursors[col], colCursors[col] + need)
        .sort((a, b) => a - b);
      colCursors[col] += need;

      const targetRows = rowMaskPerCol[col];
      for (let i = 0; i < need; i++) {
        grid[targetRows[i]][col] = nums[i];
      }
    }

    const serialNum = String(Math.floor(100 + Math.random() * 900));
    strip.push({
      id: `${seedPrefix}-${t + 1}-${Math.random().toString(36).slice(2, 7)}`,
      serial: `#${serialNum}-${t + 1}`,
      grid,
      bogey: false,
    });
  }

  return strip.slice(0, safeCount);
}

export function getTicketNumbers(ticket: Ticket): number[] {
  const nums: number[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 9; c++) {
      const v = ticket.grid[r][c];
      if (v !== null) nums.push(v);
    }
  }
  return nums;
}

function getRowEntries(ticket: Ticket, row: number): { num: number; col: number }[] {
  const entries: { num: number; col: number }[] = [];
  for (let c = 0; c < 9; c++) {
    const val = ticket.grid[row][c];
    if (val !== null) entries.push({ num: val, col: c });
  }
  return entries;
}

export function getPrizeRequiredNumbers(prizeId: PrizeId, ticket: Ticket): number[] | null {
  const row0 = getRowEntries(ticket, 0);
  const row1 = getRowEntries(ticket, 1);
  const row2 = getRowEntries(ticket, 2);

  switch (prizeId) {
    case 'early_five':
    case 'early_seven':
      return null;
    case 'top_line':
      return row0.map((e) => e.num);
    case 'middle_line':
      return row1.map((e) => e.num);
    case 'bottom_line':
      return row2.map((e) => e.num);
    case 'full_house':
    case 'second_full_house':
      return getTicketNumbers(ticket);
    case 'four_corners':
      return [
        row0[0].num,
        row0[row0.length - 1].num,
        row2[0].num,
        row2[row2.length - 1].num,
      ];
    case 'star':
      return [
        row0[0].num,
        row0[row0.length - 1].num,
        row1[2].num,
        row2[0].num,
        row2[row2.length - 1].num,
      ];
    case 'bamboo':
      return [row0[2].num, row1[2].num, row2[2].num];
    case 'breakfast': {
      const nums: number[] = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c <= 2; c++) {
          const v = ticket.grid[r][c];
          if (v !== null) nums.push(v);
        }
      }
      return nums;
    }
    case 'lunch': {
      const nums: number[] = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 3; c <= 5; c++) {
          const v = ticket.grid[r][c];
          if (v !== null) nums.push(v);
        }
      }
      return nums;
    }
    case 'dinner': {
      const nums: number[] = [];
      for (let r = 0; r < 3; r++) {
        for (let c = 6; c <= 8; c++) {
          const v = ticket.grid[r][c];
          if (v !== null) nums.push(v);
        }
      }
      return nums;
    }
  }
}

export function evaluatePrizeOnTicket(
  prizeId: PrizeId,
  ticket: Ticket,
  calledSet: Set<number>,
  existingClaims: ClaimRecord[] = [],
): { valid: boolean; reason?: string; progress: number; total: number } {
  if (ticket.bogey) {
    return { valid: false, reason: 'This ticket is disqualified (Bogey).', progress: 0, total: 1 };
  }

  if (prizeId === 'second_full_house') {
    const firstFullHouse = existingClaims.find((c) => c.prizeId === 'full_house');
    if (!firstFullHouse) {
      return {
        valid: false,
        reason: 'Full House must be claimed before Second Full House.',
        progress: 0,
        total: 15,
      };
    }
    if (firstFullHouse.ticketId === ticket.id) {
      return {
        valid: false,
        reason: 'This ticket already won Full House.',
        progress: 15,
        total: 15,
      };
    }
  }

  if (prizeId === 'early_five' || prizeId === 'early_seven') {
    const target = prizeId === 'early_five' ? 5 : 7;
    const matched = getTicketNumbers(ticket).filter((n) => calledSet.has(n)).length;
    if (matched >= target) {
      return { valid: true, progress: target, total: target };
    }
    return {
      valid: false,
      reason: `Only ${matched} of ${target} numbers have been called on this ticket.`,
      progress: matched,
      total: target,
    };
  }

  const required = getPrizeRequiredNumbers(prizeId, ticket) ?? [];
  const matched = required.filter((n) => calledSet.has(n)).length;
  if (required.length > 0 && matched === required.length) {
    return { valid: true, progress: matched, total: required.length };
  }

  const missing = required.filter((n) => !calledSet.has(n));
  return {
    valid: false,
    reason: `Missing ${missing.length} uncalled number${missing.length === 1 ? '' : 's'} (${missing.slice(0, 3).join(', ')}${missing.length > 3 ? '…' : ''}).`,
    progress: matched,
    total: required.length,
  };
}

export function formatRoundShareMessage(params: {
  roomState: RoomState;
}): string {
  const { roomState } = params;
  const { roomCode, roundNumber, claims, settings, calledNumbers, seriesHistory } = roomState;
  const { totalTickets, totalPot, buyIns } = calculateCurrentPot(roomState);
  const payouts = calculatePrizePayouts(
    totalPot,
    settings.enabledPrizes,
    settings.prizePercentages,
  );
  const hasMoney = totalPot > 0;

  const lines: string[] = [
    `Tambola Club — Round ${roundNumber} Winners (Room: ${roomCode})`,
    hasMoney
      ? `Pot: ${formatCurrencyExact(totalPot)} (${totalTickets} ticket${totalTickets === 1 ? '' : 's'} × ${formatCurrency(settings.ticketPrice)}) · Calls: ${calledNumbers.length}/90`
      : `Numbers Called: ${calledNumbers.length}/90`,
    '',
    'Prizes:',
  ];

  const orderedPrizes = [...settings.enabledPrizes].sort(
    (a, b) => (PRIZE_MAP[a]?.order ?? 99) - (PRIZE_MAP[b]?.order ?? 99),
  );

  for (const prizeId of orderedPrizes) {
    const def = PRIZE_MAP[prizeId];
    const claim = claims.find((c) => c.prizeId === prizeId);
    const amount = payouts[prizeId] ?? claim?.payoutAmount ?? 0;
    const prizeTag = hasMoney ? ` (${formatCurrencyExact(amount)})` : '';
    if (claim) {
      lines.push(`• ${def.name}${prizeTag}: ${claim.playerName} (at #${claim.winningNumber})`);
    } else {
      lines.push(`• ${def.name}${prizeTag}: Unclaimed`);
    }
  }

  if (hasMoney && buyIns.length > 0) {
    const roundLedger = computeRoundFinancialLedger({ buyIns, claims, payouts });
    lines.push('');
    lines.push(`Round ${roundNumber} Balance (Buy-In / Won / Net):`);
    for (const entry of roundLedger) {
      const status =
        entry.net > 0.005 ? 'Receive' : entry.net < -0.005 ? 'Owes' : 'Even';
      lines.push(
        `• ${entry.playerName}: Bought ${formatCurrencyExact(entry.totalBuyIn)} · Won ${formatCurrencyExact(entry.totalWon)} · Net ${formatSignedCurrency(entry.net)} (${status})`,
      );
    }
  }

  const seriesData = computeSeriesFinancialLedger(seriesHistory, {
    roundNumber,
    buyIns,
    claims,
    payouts,
    includeIfActive: roomState.phase !== 'LOBBY' && (claims.length > 0 || buyIns.length > 0),
  });

  if (seriesData.entries.length > 0 && seriesData.gamesCount > 1) {
    lines.push('');
    lines.push(`Cumulative Series (${seriesData.gamesCount} Games Played):`);
    seriesData.entries.forEach((entry, idx) => {
      if (seriesData.totalSeriesPot > 0) {
        const status =
          entry.net > 0.005 ? 'Receive' : entry.net < -0.005 ? 'Owes' : 'Even';
        lines.push(
          `${idx + 1}. ${entry.playerName} — ${formatSignedCurrency(entry.net)} (${status}) · ${entry.winCount} win${entry.winCount === 1 ? '' : 's'}`,
        );
      } else {
        lines.push(
          `${idx + 1}. ${entry.playerName} — ${entry.winCount} win${entry.winCount === 1 ? '' : 's'}${entry.fullHouses > 0 ? ` (${entry.fullHouses} Full House)` : ''}`,
        );
      }
    });
  }

  return lines.join('\n');
}

export function formatFullSeriesShareMessage(params: {
  roomState: RoomState;
}): string {
  const { roomState } = params;
  const { roomCode, seriesHistory, roundNumber, claims, calledNumbers, settings } = roomState;
  const { totalPot, buyIns } = calculateCurrentPot(roomState);
  const payouts = calculatePrizePayouts(
    totalPot,
    settings.enabledPrizes,
    settings.prizePercentages,
  );

  const includeCurrent =
    roomState.phase !== 'LOBBY' &&
    !seriesHistory.some((r) => r.roundNumber === roundNumber) &&
    (claims.length > 0 || calledNumbers.length > 0);

  const allRounds: RoundRecord[] = [...seriesHistory];
  if (includeCurrent) {
    allRounds.push({
      roundNumber,
      completedAt: Date.now(),
      totalNumbersCalled: calledNumbers.length,
      ticketPrice: settings.ticketPrice,
      totalPot,
      buyIns,
      claims: claims.map((c) => ({
        ...c,
        payoutAmount: payouts[c.prizeId] ?? c.payoutAmount,
      })),
    });
  }
  allRounds.sort((a, b) => a.roundNumber - b.roundNumber);

  const { entries, totalSeriesPot } = computeSeriesFinancialLedger(allRounds);
  const hasMoney = totalSeriesPot > 0;

  const lines: string[] = [
    `Tambola Club — Series Summary (Room: ${roomCode})`,
    hasMoney
      ? `Games Played: ${allRounds.length} · Total Pot Collected: ${formatCurrencyExact(totalSeriesPot)}`
      : `Total Rounds Recorded: ${allRounds.length}`,
    '',
  ];

  if (entries.length > 0) {
    lines.push(hasMoney ? 'Cumulative Money Ledger:' : 'Overall Standings:');
    entries.forEach((entry, idx) => {
      if (hasMoney) {
        const status =
          entry.net > 0.005 ? 'Receive' : entry.net < -0.005 ? 'Owes' : 'Even';
        lines.push(
          `${idx + 1}. ${entry.playerName}: Net ${formatSignedCurrency(entry.net)} (${status}) · Bought ${formatCurrencyExact(entry.totalBuyIn)} · Won ${formatCurrencyExact(entry.totalWon)} · ${entry.winCount} win${entry.winCount === 1 ? '' : 's'}`,
        );
      } else {
        lines.push(
          `${idx + 1}. ${entry.playerName} — ${entry.winCount} win${entry.winCount === 1 ? '' : 's'}${entry.fullHouses > 0 ? ` (${entry.fullHouses} Full House)` : ''}`,
        );
      }
    });

    if (hasMoney) {
      const transfers = computeSuggestedSettlements(entries);
      if (transfers.length > 0) {
        lines.push('');
        lines.push('Suggested Settlements:');
        for (const t of transfers) {
          lines.push(`• ${t.from} pays ${t.to} ${formatCurrencyExact(t.amount)}`);
        }
      }
    }
    lines.push('');
  }

  for (const round of allRounds) {
    const potText =
      round.totalPot > 0 ? ` · Pot ${formatCurrencyExact(round.totalPot)}` : '';
    lines.push(`Round ${round.roundNumber} (${round.totalNumbersCalled} calls${potText}):`);
    if (round.claims.length === 0) {
      lines.push('  • No claims recorded');
    } else {
      for (const claim of round.claims) {
        const moneyTag =
          claim.payoutAmount > 0 ? ` (${formatCurrencyExact(claim.payoutAmount)})` : '';
        lines.push(
          `  • ${claim.prizeName}${moneyTag}: ${claim.playerName} (#${claim.winningNumber})`,
        );
      }
    }
  }

  return lines.join('\n');
}

export function generateRoomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}
