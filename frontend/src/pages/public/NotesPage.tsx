import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { NotebookPen } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { api, type Note } from "@/lib/api";
import { formatDate } from "@/lib/format";

export function NotesPage() {
  const { data: notes, isLoading } = useQuery({
    queryKey: ["notes", "public"],
    queryFn: async () => (await api.get<Note[]>("/notes/public")).data,
  });

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-12 md:py-16">
      <PageHeader
        eyebrow="PUBLIC KNOWLEDGE · NOTES"
        title="公开知识笔记"
        description="从个人工作台知识库中精选公开的技术备忘、速查片段与读书笔记。"
        icon={NotebookPen}
      />

      {isLoading ? (
        <p className="py-12 text-center text-sm text-muted-foreground">加载中…</p>
      ) : !notes?.length ? (
        <p className="rounded-2xl border border-dashed border-border bg-card/50 p-14 text-center text-sm text-muted-foreground">
          还没有公开的笔记
        </p>
      ) : (
        <ul className="space-y-4">
          {notes.map((note, i) => (
            <motion.li
              key={note.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: Math.min(i * 0.05, 0.25), ease: "easeOut" }}
            >
              <Link to={`/notes/${note.id}`} className="group block">
                <div className="rounded-2xl border border-border/90 bg-card p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-md group-hover:shadow-primary/5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-bold tracking-tight text-foreground group-hover:text-primary">
                      {note.title || "无标题"}
                    </h2>
                    <span className="font-mono text-xs text-muted-foreground">
                      {formatDate(note.updated_at)}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                    {note.content_md.replace(/[#*`>\-\[\]]/g, "").slice(0, 140) || "点击查看全文…"}
                  </p>
                  {note.tags.length > 0 && (
                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      {note.tags.map((tag) => (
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
