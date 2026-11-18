import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ArrowLeft } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { MarkdownView } from "@/components/MarkdownView";
import { api, type Note } from "@/lib/api";
import { formatDate } from "@/lib/format";

export function NoteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: note, error, isLoading } = useQuery({
    queryKey: ["note", id],
    queryFn: async () => (await api.get<Note>(`/notes/public/${id}`)).data,
    enabled: !!id,
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-muted-foreground">
        加载中…
      </div>
    );
  }
  if (error || !note) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <p className="rounded-2xl border border-dashed border-border bg-card/50 p-14 text-center text-sm text-muted-foreground">
          笔记不存在或未公开
        </p>
        <div className="mt-5 text-center">
          <Link to="/notes" className="text-sm text-primary hover:underline">
            ← 返回笔记列表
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
        to="/notes"
        className="mb-10 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft size={15} />
        返回笔记
      </Link>
      <header className="mb-10 space-y-4">
        <p className="text-xs tracking-[0.35em] text-muted-foreground">NOTE</p>
        <h1 className="font-display text-3xl font-bold leading-snug tracking-wide md:text-4xl">
          {note.title || "无标题"}
        </h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span className="tracking-wide">{formatDate(note.updated_at)}</span>
          {note.tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="bg-jade-soft/60 text-secondary-foreground">
              {tag}
            </Badge>
          ))}
        </div>
      </header>
      <MarkdownView content={note.content_md} />
    </motion.article>
  );
}
