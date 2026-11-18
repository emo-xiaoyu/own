/**
 * 撕口的几何计算。
 *
 * 袋子被一条锯齿线切成上下两片，撕到哪儿、裂口就开到哪儿。
 * 这里只算百分比坐标，真正的裁切由调用方写进 clip-path。
 */

/**
 * 撕口基准高度（占袋子高度的百分比）。
 *
 * 必须比封条下沿（CSS 的 --bb-seal）再低 2 个点：锯齿有 ±1.1 的振幅，
 * 撕口压在封条边界上时，振幅低的地方会把封条的黑边和金虚线带进下片，
 * 撕口线上就长出一排黑钩子。
 */
export const TEAR_BASE = 17;

/** 锯齿采样点密度 */
const JAG_COUNT = 96;

export interface JagPoint {
  x: number;
  y: number;
}

/**
 * 生成一条固定的锯齿线——同一次会话里袋子撕开的边缘必须始终一致，
 * 所以只在挂载时生成一次。
 */
export function createJag(count = JAG_COUNT): JagPoint[] {
  const points: JagPoint[] = [];
  for (let i = 0; i <= count; i++) {
    const x = (i / count) * 100;
    const y =
      TEAR_BASE +
      Math.sin(i * 1.31) * 0.54 +
      Math.sin(i * 2.9 + 0.8) * 0.28 +
      Math.sin(i * 5.7 + 2.1) * 0.15 +
      (Math.random() - 0.5) * 0.3;
    points.push({ x, y });
  }
  return points;
}

/** 锯齿线在 x 处的高度（线性插值） */
export function segmentY(jag: JagPoint[], x: number): number {
  const last = jag.length - 1;
  if (x <= 0) return jag[0].y;
  if (x >= 100) return jag[last].y;

  const f = (x / 100) * last;
  const i = Math.floor(f);
  const t = f - i;
  return jag[i].y * (1 - t) + jag[i + 1].y * t;
}

/** xa -> xb 之间的一串 "x% y%" 点，用于 clip-path */
export function jagPoints(jag: JagPoint[], xa: number, xb: number): string {
  const delta = xb - xa;
  const steps = Math.max(2, Math.round(Math.abs(delta) / 1.15));
  const out: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = xa + (delta * i) / steps;
    out.push(`${x.toFixed(2)}% ${segmentY(jag, x).toFixed(2)}%`);
  }
  return out.join(",");
}

/** 下片（锯齿以下，永远不动）的裁切路径 */
export function bottomClip(jag: JagPoint[]): string {
  return `polygon(0% ${segmentY(jag, 0).toFixed(2)}%,${jagPoints(jag, 0, 100)},100% 100%,0% 100%)`;
}

/**
 * 撕口的白纸边。
 *
 * 不能用「画在裁切边界上的描边」——描边有一半在裁切区外，会被切掉；
 * 也不能用「填充带」——锯齿本身起伏就有 1 个单位，横向偏移出一条带来会自交，
 * 长出一个个黑色小钩子。正确做法是把折线整体往裁切区内偏移半个线宽，再描边，
 * 这样整条线都在区域内，边缘干净。
 *
 * @param offset 垂直偏移（viewBox 单位，正数向下）；配合 strokeWidth 使用
 */
export function tearLine(jag: JagPoint[], from: number, to: number, offset = 0): string {
  const delta = to - from;
  const steps = Math.max(2, Math.round(Math.abs(delta) / 0.8));
  const points: string[] = [];

  for (let i = 0; i <= steps; i++) {
    const x = from + (delta * i) / steps;
    points.push(`${x.toFixed(2)} ${(segmentY(jag, x) + offset).toFixed(2)}`);
  }

  return `M${points.join(" L")}`;
}

/** 白纸边的线宽（viewBox 单位） */
export const EDGE_THICKNESS = 1.7;

/** 半宽，用来把折线推进裁切区 */
export const EDGE_HALF = EDGE_THICKNESS / 2;

/** 上下两片在撕到 progress 时的裁切与提拉 */
export interface RipFrame {
  /** 已撕开的比例 0-1 */
  progress: number;
  /** 1 = 从左往右撕，-1 = 从右往左 */
  direction: 1 | -1;
  /** 撕口当前所在的 x（百分比） */
  edgeX: number;
  /** 被掀起那片的裁切 */
  liftClip: string;
  /** 还贴着的那片的裁切 */
  stillClip: string;
  /** 掀起那片刻口上的白纸边 */
  liftEdge: string;
}

export function ripFrame(jag: JagPoint[], progress: number, direction: 1 | -1): RipFrame {
  const edgeX = direction > 0 ? progress * 100 : (1 - progress) * 100;

  // 撕断处留 2.2% 的斜切，避免露出直角黑块
  const overshoot = Math.min(100, edgeX + 2.2);
  const undershoot = Math.max(0, edgeX - 2.2);

  if (direction > 0) {
    return {
      progress,
      direction,
      edgeX,
      liftClip: `polygon(0% 0%,${overshoot.toFixed(2)}% 0%,${jagPoints(jag, edgeX, 0)})`,
      stillClip:
        `polygon(${edgeX.toFixed(2)}% 0%,100% 0%,` +
        `100% ${segmentY(jag, 100).toFixed(2)}%,${jagPoints(jag, 100, edgeX)})`,
      liftEdge: tearLine(jag, 0, edgeX, -EDGE_HALF),
    };
  }

  return {
    progress,
    direction,
    edgeX,
    liftClip: `polygon(100% 0%,${undershoot.toFixed(2)}% 0%,${jagPoints(jag, edgeX, 100)})`,
    stillClip: `polygon(0% 0%,${edgeX.toFixed(2)}% 0%,${jagPoints(jag, edgeX, 0)})`,
    liftEdge: tearLine(jag, 100, edgeX, -EDGE_HALF),
  };
}
