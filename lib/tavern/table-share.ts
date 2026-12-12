export const tableShareSizes = [3, 4] as const;
export type TableShareSize = (typeof tableShareSizes)[number];

type Participant = {
  customer: string;
  nickname: string;
};

export type TableShareRequest = Participant & {
  table: string;
  size: TableShareSize;
  requestedAt: number;
};

type Member = Participant & {
  table: string;
  reply: "waiting" | "accepted" | "declined";
};

export type TableShareMatch = {
  id: string;
  createdAt: number;
  simulated: boolean;
  members: Member[];
};

type TableShareStore = {
  tableShareRequests: TableShareRequest[];
  tableShareMatches: TableShareMatch[];
  interests: { customer: string; text: string }[];
};

export type TableShareView =
  | { phase: "idle" | "closed" }
  | { phase: "waiting"; size: TableShareSize }
  | {
      phase: "offered" | "accepted";
      id: string;
      simulated: boolean;
      table?: string;
      ready: boolean;
      guests: {
        slot: number;
        nickname: string;
        common: number;
        accepted: boolean;
        interests?: string[];
      }[];
    };

const requestLifetime = 15 * 60_000;
const matchLifetime = 2 * 60 * 60_000;
const minimumGuests = 3;

const simulatedGuests = [
  {
    customer: "mock:yan",
    nickname: "小晏",
    interests: ["爵士乐", "黑胶唱片", "摄影"],
  },
  {
    customer: "mock:zhou",
    nickname: "阿舟",
    interests: ["徒步", "露营", "手冲咖啡"],
  },
  {
    customer: "mock:he",
    nickname: "禾禾",
    interests: ["看电影", "看展", "甜点"],
  },
  {
    customer: "mock:ning",
    nickname: "宁宁",
    interests: ["摄影", "旅行", "逛书店"],
  },
  {
    customer: "mock:lin",
    nickname: "小林",
    interests: ["跑步", "羽毛球", "桌游"],
  },
  {
    customer: "mock:shan",
    nickname: "阿山",
    interests: ["听爵士", "看展", "手冲咖啡"],
  },
  {
    customer: "mock:lu",
    nickname: "小鹿",
    interests: ["做饭", "看电影", "旅行"],
  },
  {
    customer: "mock:yue",
    nickname: "月白",
    interests: ["科幻小说", "桌游", "黑胶唱片"],
  },
] as const;

const aliases: Record<string, string> = {
  爵士: "爵士乐",
  jazz: "爵士乐",
  拍照: "摄影",
  拍街景: "摄影",
  街拍: "摄影",
  观影: "电影",
  展: "看展",
  展览: "看展",
  美术馆: "看展",
  远足: "徒步",
  慢跑: "跑步",
  手冲: "手冲咖啡",
};

function topics(interests: readonly string[]) {
  return new Set(
    interests.flatMap((text) => {
      if (/^不(?:太)?喜欢/u.test(text)) return [];
      return text
        .normalize("NFKC")
        .toLowerCase()
        .split(/[、/，,]|以及|和|还有/u)
        .map((part) =>
          part.replace(/\s+/gu, "").replace(/^(?:喜欢|热爱)?(?:看|听)?/u, ""),
        )
        .filter(Boolean)
        .map((part) => (Object.hasOwn(aliases, part) ? aliases[part] : part));
    }),
  );
}

export function commonInterests(
  first: readonly string[],
  second: readonly string[],
) {
  const other = topics(second);
  return [...topics(first)].filter((topic) => other.has(topic)).length;
}

function interestsOf(store: TableShareStore, customer: string): string[] {
  const simulated = simulatedGuests.find(
    (guest) => guest.customer === customer,
  );
  return simulated
    ? [...simulated.interests]
    : store.interests
        .filter((entry) => entry.customer === customer)
        .map((entry) => entry.text);
}

function recentMatch(store: TableShareStore, customer: string) {
  return store.tableShareMatches
    .filter((match) =>
      match.members.some((member) => member.customer === customer),
    )
    .at(-1);
}

function activeMembers(match: TableShareMatch) {
  return match.members.filter((member) => member.reply !== "declined");
}

function complete(members: Member[]) {
  return (
    members.length >= minimumGuests &&
    members.every((member) => member.reply === "accepted")
  );
}

export function tableShareView(
  store: TableShareStore,
  customer: string,
  now: number,
): TableShareView {
  const request = store.tableShareRequests.find(
    (entry) =>
      entry.customer === customer && now - entry.requestedAt < requestLifetime,
  );
  if (request) return { phase: "waiting", size: request.size };

  const match = recentMatch(store, customer);
  if (!match) return { phase: "idle" };
  const members = activeMembers(match);
  const ready = complete(members);
  const mine = members.find((member) => member.customer === customer);
  if (
    !mine ||
    members.length < minimumGuests ||
    now - match.createdAt >= (ready ? matchLifetime : requestLifetime)
  )
    return { phase: "closed" };

  const accepted = mine.reply === "accepted";
  const myInterests = interestsOf(store, customer);
  return {
    phase: accepted ? "accepted" : "offered",
    id: match.id,
    simulated: match.simulated,
    table: accepted ? members[0].table : undefined,
    ready,
    guests: match.members.flatMap((member, slot) => {
      if (member.customer === customer || member.reply === "declined")
        return [];
      const interests = interestsOf(store, member.customer);
      return [
        {
          slot,
          nickname: member.nickname,
          common: commonInterests(myInterests, interests),
          accepted: member.reply === "accepted",
          ...(accepted && { interests }),
        },
      ];
    }),
  };
}

export function startTableShare(
  store: TableShareStore,
  request: TableShareRequest,
  simulated: boolean,
  id: string,
): TableShareView {
  const now = request.requestedAt;
  const current = tableShareView(store, request.customer, now);
  if (
    current.phase === "offered" ||
    current.phase === "accepted" ||
    (current.phase === "waiting" && !simulated)
  )
    return current;

  const previous = recentMatch(store, request.customer);
  const previousGuests = new Set(
    previous?.members.map((entry) => entry.customer),
  );
  store.tableShareRequests = store.tableShareRequests.filter(
    (entry) =>
      entry.customer !== request.customer &&
      now - entry.requestedAt < requestLifetime,
  );
  store.tableShareMatches = store.tableShareMatches.filter(
    (match) => now - match.createdAt < matchLifetime,
  );

  const waiting = store.tableShareRequests.filter(
    (entry) => entry.size === request.size,
  );
  const candidates: readonly Participant[] = simulated
    ? simulatedGuests
    : waiting;
  const wanted = request.size - 1;
  const ownInterests = interestsOf(store, request.customer);
  const chosen = candidates
    .map((candidate) => ({
      candidate,
      seen: simulated && previousGuests.has(candidate.customer),
      common: commonInterests(
        ownInterests,
        interestsOf(store, candidate.customer),
      ),
    }))
    .filter((entry) => simulated || entry.common > 0)
    .sort((a, b) => Number(a.seen) - Number(b.seen) || b.common - a.common)
    .slice(0, wanted)
    .map(({ candidate }) => candidate);
  if (chosen.length < wanted) {
    store.tableShareRequests.push(request);
    return { phase: "waiting", size: request.size };
  }

  const ids = new Set(chosen.map((entry) => entry.customer));
  store.tableShareRequests = store.tableShareRequests.filter(
    (entry) => !ids.has(entry.customer),
  );
  store.tableShareMatches.push({
    id,
    createdAt: now,
    simulated,
    members: [
      ...(simulated
        ? chosen.map(({ customer, nickname }) => ({
            customer,
            nickname,
            table: request.table,
            reply: "accepted" as const,
          }))
        : waiting
            .filter((entry) => ids.has(entry.customer))
            .map(({ customer, nickname, table }) => ({
              customer,
              nickname,
              table,
              reply: "waiting" as const,
            }))),
      {
        customer: request.customer,
        nickname: request.nickname,
        table: request.table,
        reply: "waiting",
      },
    ],
  });
  return tableShareView(store, request.customer, now);
}

export function answerTableShare(
  store: TableShareStore,
  customer: string,
  id: string,
  accept: boolean,
  now: number,
): TableShareView {
  const current = tableShareView(store, customer, now);
  if (
    (current.phase !== "offered" && current.phase !== "accepted") ||
    current.id !== id
  )
    return current;
  const member = recentMatch(store, customer)?.members.find(
    (entry) => entry.customer === customer,
  );
  if (member) member.reply = accept ? "accepted" : "declined";
  return tableShareView(store, customer, now);
}

export function cancelTableShareRequest(
  store: TableShareStore,
  customer: string,
  now: number,
) {
  const current = tableShareView(store, customer, now);
  if (current.phase === "offered")
    return answerTableShare(store, customer, current.id, false, now);
  store.tableShareRequests = store.tableShareRequests.filter(
    (entry) => entry.customer !== customer,
  );
  return tableShareView(store, customer, now);
}
