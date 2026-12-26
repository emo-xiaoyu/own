import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Globe, Lock, NotebookPen, Pin, PinOff, Plus, Save, Search, Trash2 } from "lucide-react";

import { MarkdownView } from "@/components/MarkdownView";
import { TagInput } from "@/components/TagInput";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Textarea } from "@/components/ui/textarea";
import { api, errMessage, type Note } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Draft {
  title: string;
  content_md: string;
  tags: string[];
  pinned: boolean;
  is_public: boolean;
}

const EMPTY_DRAFT: Draft = { title: "", content_md: "", tags: [], pinned: false, is_public: false };

function toDraft(note: Note): Draft {
  return {
    title: note.title,
    content_md: note.content_md,
    tags: [...note.tags],
    pinned: note.pinned,
    is_public: note.is_public,
  };
}

export function NotesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");

  const { data: notes } = useQuery({
    queryKey: ["notes", search],
    queryFn: async () =>
      (await api.get<Note[]>("/notes", { params: search ? { q: search } : {} })).data,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["notes"] });
    queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
  };

  useEffect(() => {
    const note = notes?.find((n) => n.id === selectedId);
    if (note && !dirty) {
      setDraft(toDraft(note));
      setPreview(false);
    }
    if (selectedId !== null && notes && !notes.some((n) => n.id === selectedId)) {
      setSelectedId(null);
      setDraft(EMPTY_DRAFT);
      setDirty(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, notes, dirty]);

  const togglePublic = async () => {
    const next = !draft.is_public;
    setDraft((d) => ({ ...d, is_public: next }));
    if (selectedId !== null) {
      await api.put(`/notes/${selectedId}`, { is_public: next });
      invalidate();
    } else {
      setDirty(true);
    }
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title: draft.title.trim() || "无标题",
        content_md: draft.content_md,
        tags: draft.tags,
        pinned: draft.pinned,
        is_public: draft.is_public,
      };
      if (selectedId === null) {
        const resp = await api.post<Note>("/notes", payload);
        setSelectedId(resp.data.id);
        return resp.data;
      }
      return (await api.put<Note>(`/notes/${selectedId}`, payload)).data;
    },
    onSuccess: () => {
      setDirty(false);
      setError("");
      invalidate();
    },
    onError: (e) => setError(errMessage(e)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/notes/${id}`),
    onSuccess: () => {
      setSelectedId(null);
      setDraft(EMPTY_DRAFT);
      setDirty(false);
      invalidate();
    },
  });

  const togglePin = async (note: Note) => {
    await api.put(`/notes/${note.id}`, { pinned: !note.pinned });
    invalidate();
  };

  const startNew = () => {
    setSelectedId(null);
    setDraft(EMPTY_DRAFT);
    setDirty(false);
    setPreview(false);
    setError("");
  };

  const selected = useMemo(
    () => notes?.find((n) => n.id === selectedId) ?? null,
    [notes, selectedId],
  );

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col gap-4 md:h-[calc(100vh-6rem)]">
      <PageHeader
        eyebrow="KNOWLEDGE · RAG NOTES"
        title="笔记知识库"
        description="Markdown 双模编辑，保存时自动切片同步 pgvector 向量索引，支持私有沉淀或一键公开分享。"
        icon={NotebookPen}
        actions={
          <Button onClick={startNew} size="sm">
            <Plus size={14} />
            新建笔记
          </Button>
        }
      />

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-[300px_1fr]">
        {/* 左侧列表 */}
        <Card className="flex min-h-0 flex-col gap-2.5 p-3">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索笔记标题或正文…"
              className="pl-8 text-xs"
            />
          </div>
          <ul className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-0.5">
            {!notes?.length && (
              <li className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                {search ? "没有匹配的笔记" : "还没有笔记，点击右上角新建"}
              </li>
            )}
            {(notes ?? []).map((note) => (
              <li key={note.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(note.id)}
                  className={cn(
                    "w-full rounded-xl border px-3 py-2.5 text-left transition-all",
                    note.id === selectedId
                      ? "border-primary/45 bg-primary/8 shadow-2xs"
                      : "border-border/70 bg-background/60 hover:border-primary/30 hover:bg-muted/60",
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    {note.pinned && <Pin size={12} className="shrink-0 text-primary" />}
                    <span className="flex-1 truncate text-sm font-medium">
                      {note.title || "无标题"}
                    </span>
                    {note.is_public && (
                      <Badge variant="success" className="px-1.5 py-0 text-[10px]">
                        公开
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 truncate text-[11px] text-muted-foreground">
                    {formatDateTime(note.updated_at)}
                    {note.tags.length ? ` · ${note.tags.join(" / ")}` : ""}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        {/* 右侧编辑区 */}
        <Card className="flex min-h-0 flex-col overflow-hidden">
          <div className="flex flex-wrap items-center gap-1.5 border-b border-border/80 bg-muted/20 px-3.5 py-2.5">
            <Input
              value={draft.title}
              onChange={(e) => {
                setDraft((d) => ({ ...d, title: e.target.value }));
                setDirty(true);
              }}
              placeholder="输入笔记标题…"
              className="flex-1 border-0 bg-transparent px-1.5 text-base font-semibold shadow-none focus:ring-0"
            />
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setPreview((p) => !p)}
              aria-label="切换预览"
            >
              <Eye size={14} />
              {preview ? "编辑" : "预览"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void togglePublic()}
              title={draft.is_public ? "公开可见" : "仅自己可见"}
            >
              {draft.is_public ? (
                <Globe size={14} className="text-emerald-500" />
              ) : (
                <Lock size={14} />
              )}
              {draft.is_public ? "公开" : "私有"}
            </Button>
            {selected && (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => togglePin(selected)}
                  aria-label="置顶切换"
                >
                  {draft.pinned ? <PinOff size={14} /> : <Pin size={14} />}
                  {draft.pinned ? "取消置顶" : "置顶"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    if (window.confirm("删除这篇笔记？")) deleteMutation.mutate(selected.id);
                  }}
                  aria-label="删除笔记"
                >
                  <Trash2 size={14} className="text-destructive" />
                </Button>
              </>
            )}
            <Button
              size="sm"
              onClick={() => saveMutation.mutate()}
              disabled={!dirty || saveMutation.isPending}
            >
              <Save size={14} />
              {saveMutation.isPending ? "保存中…" : dirty ? "保存" : "已保存"}
            </Button>
          </div>

          <div className="border-b border-border/70 px-3.5 py-2">
            <TagInput
              value={draft.tags}
              onChange={(tags) => {
                setDraft((d) => ({ ...d, tags }));
                setDirty(true);
              }}
            />
          </div>

          {error && <p className="px-4 pt-3 text-xs text-destructive">{error}</p>}

          {preview ? (
            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              <MarkdownView content={draft.content_md} />
            </div>
          ) : (
            <Textarea
              value={draft.content_md}
              onChange={(e) => {
                setDraft((d) => ({ ...d, content_md: e.target.value }));
                setDirty(true);
              }}
              placeholder="使用 Markdown 记录知识、技术方案或会议纪要…"
              className="min-h-0 flex-1 resize-none rounded-none border-0 bg-transparent p-4 font-mono text-sm focus:ring-0"
            />
          )}
        </Card>
      </div>
    </div>
  );
}
