import { Link } from "react-router-dom";

import { flowerColorFor, latinName } from "@/lib/botany";
import type { Post } from "@/lib/api";
import { formatDate } from "@/lib/format";

/** 纸面上的装饰纹样：三种手绘小景，按标题哈希取一种 */
function PatternStrip({ seed, color }: { seed: string; color: string }) {
  const variant = [...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) % 3;
  const flowerFill =
    color === "c-sky" ? "var(--gh-sky)" : color === "c-gold" ? "var(--gh-gold)" : "var(--gh-bloom)";
  return (
    <svg width="220" height="34" viewBox="0 0 220 34" preserveAspectRatio="none" aria-hidden>
      <g stroke="var(--gh-leaf-deep)" fill="none" strokeWidth="2">
        {variant === 0 && (
          <>
            <path d="M4 17 C 16 5 28 5 40 17 C 52 29 64 29 76 17 C 88 5 100 5 112 17 C 124 29 136 29 148 17 C 160 5 172 5 184 17 C 196 29 208 29 216 20" />
            <path d="M4 27 C 16 15 28 15 40 27 C 52 39 64 39 76 27" opacity=".45" />
            <circle cx="40" cy="8" r="3" fill={flowerFill} stroke="none" />
            <circle cx="148" cy="8" r="3" fill={flowerFill} stroke="none" />
          </>
        )}
        {variant === 1 && (
          <>
            <path d="M4 17 Q 22 -6 40 17 T 76 17 T 112 17 T 148 17 T 184 17 T 216 13" />
            <path d="M4 26 Q 22 6 40 26 T 76 26" opacity=".45" />
            <rect x="106" y="12" width="10" height="10" fill={flowerFill} stroke="none" transform="rotate(45 111 17)" />
          </>
        )}
        {variant === 2 && (
          <>
            <path d="M4 22 C 40 22 60 8 96 8 C 132 8 150 24 190 24 C 202 24 210 20 216 16" />
            <path d="M4 28 C 46 28 70 14 110 14" opacity=".45" />
            <circle cx="96" cy="8" r="3.4" fill={flowerFill} stroke="none" />
            <path d="M88 30 l8 -5 l8 5" opacity=".6" />
          </>
        )}
      </g>
    </svg>
  );
}

/** 文章 = 装裱立轴标本：学名、采集日期、原产畦俱全 */
export function SpecimenCard({ post, index }: { post: Post; index: number }) {
  const color = flowerColorFor(post.tags[0] ?? post.title);
  const bed = post.tags[0]?.trim();

  return (
    <Link to={`/blog/${post.slug}`} className="group block h-full" aria-label={`阅读文章：${post.title}`}>
      <article className="gh-scroll h-full">
        <div className="painting flex h-full flex-col">
          <span className="float-right text-xs tracking-wider text-muted-foreground">
            No.{String(index + 1).padStart(3, "0")}
          </span>
          <div className="latin-name text-[13px]" style={{ color: "var(--gh-sky)" }}>
            {latinName(post.title)}
          </div>
          <h3 className="font-display mt-1 mb-2 text-lg font-semibold transition-colors group-hover:text-primary">
            {post.title}
          </h3>
          <div className="my-1 flex h-[72px] items-center justify-center overflow-hidden rounded-lg"
            style={{ background: "var(--gh-leaf-soft)" }}>
            <PatternStrip seed={post.title} color={color} />
          </div>
          <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{post.summary || "点击阅读全文…"}</p>
          <div className="mt-auto flex flex-wrap gap-3 pt-3 text-xs text-muted-foreground">
            <span>采集于 {formatDate(post.published_at ?? post.created_at)}</span>
            {bed && <span>原产畦 · {bed}</span>}
          </div>
        </div>
        <span className="gh-stamp font-display leading-tight">
          暖房
          <br />
          藏书
        </span>
      </article>
    </Link>
  );
}
