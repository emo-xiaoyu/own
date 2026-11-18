import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ArrowLeft } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { MarkdownView } from "@/components/MarkdownView";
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
            ← 返回博客列表
          </Link>
        </div>
      </div>
    );
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-3xl px-4 py-14 md:py-16"
    >
      <Link
        to="/blog"
        className="mb-10 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft size={15} />
        返回博客
      </Link>
      <header className="mb-10 space-y-5">
        <h1 className="font-display text-3xl font-bold leading-snug tracking-wide md:text-4xl">
          {post.title}
        </h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span className="tracking-wide">{formatDate(post.published_at ?? post.created_at)}</span>
          {post.tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="bg-jade-soft/60 text-secondary-foreground">
              {tag}
            </Badge>
          ))}
        </div>
        {post.summary && (
          <p className="border-l-2 border-jade/50 pl-4 leading-relaxed text-muted-foreground">
            {post.summary}
          </p>
        )}
      </header>
      <MarkdownView content={post.content_md} />
    </motion.article>
  );
}
