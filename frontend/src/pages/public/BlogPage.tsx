import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";

import { Badge } from "@/components/ui/badge";
import { api, type Post } from "@/lib/api";
import { formatDate } from "@/lib/format";

export function BlogPage() {
  const { data: posts, isLoading } = useQuery({
    queryKey: ["posts"],
    queryFn: async () => (await api.get<Post[]>("/posts")).data,
  });

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-16 md:py-20">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="mb-12 text-center"
      >
        <p className="text-xs tracking-[0.35em] text-muted-foreground">WRITING</p>
        <h1 className="font-display mt-3 text-3xl font-bold tracking-wide md:text-4xl">博客</h1>
      </motion.div>

      {isLoading ? (
        <p className="text-center text-sm text-muted-foreground">加载中…</p>
      ) : !posts?.length ? (
        <p className="rounded-2xl border border-dashed border-border bg-card/50 p-14 text-center text-sm text-muted-foreground">
          还没有发布文章
        </p>
      ) : (
        <ul className="space-y-5">
          {posts.map((post, i) => (
            <motion.li
              key={post.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.55, delay: (i % 4) * 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              <Link to={`/blog/${post.slug}`} className="group block">
                <div className="rounded-2xl border border-border/80 bg-card/80 p-6 shadow-sm backdrop-blur transition-all group-hover:-translate-y-1 group-hover:border-jade/50 group-hover:shadow-lg group-hover:shadow-jade/10 md:p-7">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl font-semibold group-hover:text-primary">
                      {post.title}
                    </h2>
                    {post.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="bg-jade-soft/60 text-secondary-foreground">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  {post.summary && (
                    <p className="mt-2.5 leading-relaxed text-muted-foreground">{post.summary}</p>
                  )}
                  <p className="mt-4 text-xs tracking-wide text-muted-foreground/80">
                    {formatDate(post.published_at ?? post.created_at)}
                  </p>
                </div>
              </Link>
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  );
}
