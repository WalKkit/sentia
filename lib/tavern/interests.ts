export const interestLength = 64;

export type InterestProfile = {
  interests: string[];
  taste: string;
};

const statements =
  /^我(?:自己|个人|平时|平常|平日|一直|平素|最|很|挺|比较|特别|非常|也|更|还)*(不太喜欢|不喜欢|喜欢|热爱|爱好是|的兴趣是|的爱好是|兴趣是|爱)(.+)$/u;
const interested =
  /^我(?:平时|一直|也)?对(.+?)(?:很|挺|特别|比较|非常)?感兴趣$/u;
const privateDetails =
  /小时候|那次|那天|以前那|经历|难过|伤心|失恋|分手|离婚|去世|离世|病史|确诊|诊断|遭遇|受伤|家庭住址|身份证|手机号|微信号|\d{6,}|https?:|@/u;
const drinkTaste =
  /喝|酒感|酒精|低度|烈酒|基酒|鸡尾酒|无醇|威士忌|威士奇|金酒|伏特加|朗姆|龙舌兰|啤酒|起泡|气泡|草本|果香|花香|木香|茶香|柑橘|烟熏|清爽|清淡|浓烈|酸甜|少糖|低糖|太[酸甜苦]|[偏微少不][酸甜苦]|[酸甜苦](?:的|味|一点)|不过甜/u;
const temporaryTaste =
  /今天|今晚|今夜|现在|刚才|这次|这会儿|这一杯|这杯|此刻|暂时/u;

export function isDrinkPreference(text: string) {
  return (
    drinkTaste.test(text) &&
    !temporaryTaste.test(text) &&
    !privateDetails.test(text)
  );
}

export function onlyAlcoholFree(preferences: string[]) {
  return preferences.some((text) =>
    /只喝(?:无酒精|不含酒精|无醇)|不碰酒精|不喝酒[。！!]?$/u.test(text),
  );
}

export function chatProfileEntries(message: string, modelQuotes: unknown) {
  const clauses = message
    .split(/[。！!?？；;，,\r\n]/u)
    .map((part) => part.trim());
  const direct = clauses.filter((part) =>
    /^(?:我(?:平时|一直|通常|一般|向来)?)(?:只喝|不喝|从不喝|喝不惯|喝不了|不碰|偏爱)/u.test(
      part,
    ),
  );
  const quoted = Array.isArray(modelQuotes) ? modelQuotes.slice(0, 4) : [];
  const known = new Set(statedInterests(message));
  for (const value of [...direct, ...quoted]) {
    if (typeof value !== "string") continue;
    const text = value.trim();
    if (
      !text ||
      text.length > interestLength ||
      !clauses.includes(text) ||
      !isDrinkPreference(text) ||
      !/喜欢|偏爱|爱喝|爱点|习惯|平时|通常|一向|一般|一直|只喝|不喝|不太喝|少喝|喝不惯|喝不了|不碰/u.test(
        text,
      )
    )
      continue;
    known.add(statedInterests(text)[0] ?? text);
  }
  return [...known];
}

export function statedInterests(message: string): string[] {
  const found = new Set<string>();
  let continuing = false;
  for (const sentence of message.split(/[。！!?？；;，,\r\n]/u)) {
    const text = sentence.trim();
    const match = statements.exec(
      continuing && /^(也|还)/u.test(text) ? `我${text}` : text,
    );
    const about = interested.exec(text);
    continuing = Boolean(match || about);
    const subject = (match?.[2] ?? about?.[1])
      ?.split(/但是|但|不过|因为|只是|虽然|尽管/u, 1)[0]
      .trim();
    if (
      !subject ||
      /^(你|您|他|她|他们|她们|我的(?:家人|父母|孩子))$/u.test(subject) ||
      privateDetails.test(subject)
    )
      continue;

    const lead = match?.[1] ?? "喜欢";
    const label = lead.endsWith("是")
      ? subject
      : `${lead === "爱" ? "喜欢" : lead}${subject}`;
    if (label.length <= interestLength) found.add(label);
  }
  return [...found];
}
