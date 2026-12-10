/**
 * src/core/shushu/index.js —— 术数类七属目录（§26 反推）
 *
 * 规则 ID：12-002
 * 原句：《四库全书总目提要》「子部术数类，数学之属、占候之属、相宅相墓之属、占卜之属、命书相书之属、阴阳五行之属、杂技术之属」
 * 抽取：四库子部术数类七属框架。
 * 证据档：A（原书明文，照文可实现）
 */
const SEVEN = ['数学之属','占候之属','相宅相墓之属','占卜之属','命书相书之属','阴阳五行之属','杂技术之属'];
export function sevenBranches() { return [...SEVEN]; }
export const shushu = { sevenBranches, SEVEN };
