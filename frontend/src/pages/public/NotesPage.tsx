import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";

import { Badge } from "@/components/ui/badge";
import { api, type Note } from "@/lib/api";
import { formatDate } from "@/lib/format";

export function NotesPage() {
  const { data: notes, isLoading } = useQuery({
    queryKey: ["notes", "public"],
    queryFn: async () => (await api.get<Note[]>("/notes/public")).data,
  });

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-16 md:py-20">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="mb-12 text-center"
      >
        <p className="text-xs tracking-[0.35em] text-muted-foreground">NOTES</p>
        <h1 className="font-display mt-3 text-3xl font-bold tracking-wide md:text-4xl">公开笔记</h1>
        <p className="mt-2 text-sm text-muted-foreground">随手记下的东西，觉得值得就分享出来</p>
      </motion.div>

      {isLoading ? (
        <p className="text-center text-sm text-muted-foreground">加载中…</p>
      ) : !notes?.length ? (
        <p className="rounded-2xl border border-dashed border-border bg-card/50 p-14 text-center text-sm text-muted-foreground">
          还没有公开的笔记
        </p>
      ) : (
        <ul className="space-y-5">
          {notes.map((note, i) => (
            <motion.li
              key={note.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.55, delay: (i % 4) * 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              <Link to={`/notes/${note.id}`} className="group block">
                <div className="rounded-2xl border border-border/80 bg-card/80 p-6 shadow-sm backdrop-blur transition-all group-hover:-translate-y-1 group-hover:border-jade/50 group-hover:shadow-lg group-hover:shadow-jade/10 md:p-7">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl font-semibold group-hover:text-primary">
                      {note.title || "无标题"}
                    </h2>
                    {note.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="bg-jade-soft/60 text-secondary-foreground">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  <p className="mt-2.5 line-clamp-2 leading-relaxed text-muted-foreground">
                    {note.content_md.replace(/[#*`>\-\[\]]/g, "").slice(0, 120) || "点击查看…"}
                  </p>
                  <p className="mt-4 text-xs tracking-wide text-muted-foreground/80">
                    {formatDate(note.updated_at)}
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
