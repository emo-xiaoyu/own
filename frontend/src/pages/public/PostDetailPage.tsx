import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ArrowLeft } from "lucide-react";

import { MarkdownView } from "@/components/MarkdownView";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { api, type Post } from "@/lib/api";
import { formatDate } from "@/lib/format";

export function PostDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: post, error, isLoading } = useQuery({
    queryKey: ["post", slug],
    queryFn: async () => (await api.get<Post>(`/posts/${slug}`)).data,
    enabled: !!slug,
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-muted-foreground">
        加载中…
      </div>
    );
  }
  if (error || !post) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <p className="rounded-2xl border border-dashed border-border bg-card/50 p-14 text-center text-sm text-muted-foreground">
          文章不存在或未公开
        </p>
        <div className="mt-5 text-center">
          <Link to="/blog" className="text-sm text-primary hover:underline">
            ← 返回文章列表
          </Link>
        </div>
      </div>
    );
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="mx-auto w-full max-w-3xl px-4 py-12 md:py-16"
    >
      <Link
        to="/blog"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft size={14} />
        返回文章列表
      </Link>
      <Card>
        <CardContent className="p-6 sm:p-9">
          <header className="mb-8 space-y-4 border-b border-border/80 pb-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">
              ARTICLE
            </p>
            <h1 className="text-2xl font-bold leading-snug tracking-tight sm:text-3xl">
              {post.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-mono">{formatDate(post.published_at ?? post.created_at)}</span>
              {post.tags.map((tag) => (
                <Badge key={tag} variant="secondary">
                  #{tag}
                </Badge>
              ))}
            </div>
            {post.summary && (
              <p className="border-l-2 border-primary/50 pl-3.5 text-sm leading-relaxed text-muted-foreground">
                {post.summary}
              </p>
            )}
          </header>
          <MarkdownView content={post.content_md} />
        </CardContent>
      </Card>
    </motion.article>
  );
}
