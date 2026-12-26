import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { FileText } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { api, type Post } from "@/lib/api";
import { formatDate } from "@/lib/format";

export function BlogPage() {
  const { data: posts, isLoading } = useQuery({
    queryKey: ["posts"],
    queryFn: async () => (await api.get<Post[]>("/posts")).data,
  });

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-12 md:py-16">
      <PageHeader
        eyebrow="PUBLIC ARCHIVE · WRITING"
        title="公开文章与长文复盘"
        description="系统架构思考、工程实践总结与阶段性复盘归档。"
        icon={FileText}
      />

      {isLoading ? (
        <p className="py-12 text-center text-sm text-muted-foreground">加载中…</p>
      ) : !posts?.length ? (
        <p className="rounded-2xl border border-dashed border-border bg-card/50 p-14 text-center text-sm text-muted-foreground">
          还没有发布公开文章
        </p>
      ) : (
        <ul className="space-y-4">
          {posts.map((post, i) => (
            <motion.li
              key={post.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: Math.min(i * 0.05, 0.25), ease: "easeOut" }}
            >
              <Link to={`/blog/${post.slug}`} className="group block">
                <div className="rounded-2xl border border-border/90 bg-card p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-md group-hover:shadow-primary/5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-bold tracking-tight text-foreground group-hover:text-primary">
                      {post.title}
                    </h2>
                    <span className="font-mono text-xs text-muted-foreground">
                      {formatDate(post.published_at ?? post.created_at)}
                    </span>
                  </div>
                  {post.summary && (
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{post.summary}</p>
                  )}
                  {post.tags.length > 0 && (
                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      {post.tags.map((tag) => (
                        <Badge key={tag} variant="secondary">
                          #{tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </Link>
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  );
}
