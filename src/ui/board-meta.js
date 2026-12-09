/* 首屏要显示的盘面计数，不随 boards.js 加载（boards.js 体量大，按需分离）。
 * 25 张盘 = 22 条规则盘 + 3 幅不依规则的图（河图 hetu / 八卦 bagua / 分野 fenye）。
 * ensureBoards() 真正加载后会自检此值，不符则在控制台报错；验收脚本另行核对。 */
export const BOARD_TOTAL = 25;
export const PLATE_TOTAL = 3;
