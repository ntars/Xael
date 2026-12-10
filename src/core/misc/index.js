/**
 * src/core/misc/index.js —— 五运太过不及生成数（§26 反推）
 *
 * 规则 ID：12-001
 * 原句：《三命通会》「三阴三阳正化者从本生数对化者，从标成数五运之纪则太过者，其数成不及者其数生各取其数之生成多少以占政令气化者」
 * 抽取：太过/不及 → 成数/生数；正化/对化 → 从本生数/从标成数。
 * 证据档：B（本条为经文明文；生成数的具体数值需与全书「生成数」表互参，故列 B 而非 A）
 */
export function wuYunNumber(excess, transformation) {
  const base = excess === '太过' ? '成数' : (excess === '不及' ? '生数' : null);
  if (!base) return null;
  const source = transformation === '正化' ? '从本生数' : (transformation === '对化' ? '从标成数' : null);
  return source ? { base, source } : { base };
}
export const misc = { wuYunNumber };
