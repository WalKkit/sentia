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
