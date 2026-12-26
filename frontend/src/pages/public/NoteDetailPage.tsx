import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ArrowLeft } from "lucide-react";

import { MarkdownView } from "@/components/MarkdownView";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="mx-auto w-full max-w-3xl px-4 py-12 md:py-16"
    >
      <Link
        to="/notes"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft size={14} />
        返回公开笔记
      </Link>
      <Card>
        <CardContent className="p-6 sm:p-9">
          <header className="mb-8 space-y-4 border-b border-border/80 pb-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">
              KNOWLEDGE NOTE
            </p>
            <h1 className="text-2xl font-bold leading-snug tracking-tight sm:text-3xl">
              {note.title || "无标题"}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-mono">{formatDate(note.updated_at)}</span>
              {note.tags.map((tag) => (
                <Badge key={tag} variant="secondary">
                  #{tag}
                </Badge>
              ))}
            </div>
          </header>
          <MarkdownView content={note.content_md} />
        </CardContent>
      </Card>
    </motion.article>
  );
}
