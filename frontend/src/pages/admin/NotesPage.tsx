import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Globe, Lock, Pin, PinOff, Plus, Save, Search, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MarkdownView } from "@/components/MarkdownView";
import { TagInput } from "@/components/TagInput";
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

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["notes"] });

  // 选中笔记 → 载入编辑区（有未保存修改时不覆盖，避免切换可见性等操作冲掉编辑内容）
  useEffect(() => {
    const note = notes?.find((n) => n.id === selectedId);
    if (note && !dirty) {
      setDraft(toDraft(note));
      setPreview(false);
    }
    // 列表刷新后选中项被删掉则清空
    if (selectedId !== null && notes && !notes.some((n) => n.id === selectedId)) {
      setSelectedId(null);
      setDraft(EMPTY_DRAFT);
      setDirty(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, notes, dirty]);

  // 切换公开/私人：已保存的笔记立即生效，未保存的随下次保存提交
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
    <div className="flex h-[calc(100vh-7.5rem)] flex-col md:h-[calc(100vh-4.5rem)]">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold tracking-wide">苗圃 · 笔记</h1>
        <Button onClick={startNew} size="sm">
          <Plus size={15} />
          新建笔记
        </Button>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-[300px_1fr]">
        {/* 左侧列表 */}
        <div className="flex min-h-0 flex-col gap-2">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索标题 / 内容…"
              className="pl-8"
            />
          </div>
          <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
            {!notes?.length && (
              <li className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                {search ? "没有匹配的笔记" : "还没有笔记，点右上角新建"}
              </li>
            )}
            {(notes ?? []).map((note) => (
              <li key={note.id}>
                <button
                  onClick={() => setSelectedId(note.id)}
                  className={cn(
                    "w-full rounded-lg border px-3 py-2.5 text-left transition-colors",
                    note.id === selectedId
                      ? "border-primary/50 bg-primary/5"
                      : "bg-card hover:bg-accent",
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    {note.pinned && <Pin size={12} className="shrink-0 text-primary" />}
                    <span className="truncate text-sm font-medium">
                      {note.title || "无标题"}
                    </span>
                    {note.is_public && (
                      <Globe size={12} className="shrink-0 text-jade" aria-label="公开笔记" />
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {formatDateTime(note.updated_at)}
                    {note.tags.length ? ` · ${note.tags.join(" / ")}` : ""}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* 右侧编辑区 */}
        <div className="flex min-h-0 flex-col rounded-xl border bg-card">
          <div className="flex flex-wrap items-center gap-2 border-b p-3">
            <Input
              value={draft.title}
              onChange={(e) => {
                setDraft((d) => ({ ...d, title: e.target.value }));
                setDirty(true);
              }}
              placeholder="笔记标题"
              className="flex-1 border-0 bg-transparent px-1 text-base font-semibold shadow-none focus-visible:outline-none"
            />
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setPreview((p) => !p)}
              aria-label="切换预览"
            >
              <Eye size={15} />
              {preview ? "编辑" : "预览"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void togglePublic()}
              title={draft.is_public ? "任何人都可以在「笔记」页看到这篇" : "只有登录后的你能看到这篇"}
            >
              {draft.is_public ? <Globe size={15} className="text-jade" /> : <Lock size={15} />}
              {draft.is_public ? "公开" : "私人"}
            </Button>
            {selected && (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => togglePin(selected)}
                  aria-label="置顶切换"
                >
                  {draft.pinned ? <PinOff size={15} /> : <Pin size={15} />}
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
                  <Trash2 size={15} className="text-destructive" />
                </Button>
              </>
            )}
            <Button
              size="sm"
              onClick={() => saveMutation.mutate()}
              disabled={!dirty || saveMutation.isPending}
            >
              <Save size={15} />
              {saveMutation.isPending ? "保存中…" : dirty ? "保存" : "已保存"}
            </Button>
          </div>

          <div className="border-b p-3">
            <TagInput
              value={draft.tags}
              onChange={(tags) => {
                setDraft((d) => ({ ...d, tags }));
                setDirty(true);
              }}
            />
          </div>

          {error && <p className="px-4 pt-3 text-sm text-destructive">{error}</p>}

          {preview ? (
            <div className="min-h-0 flex-1 overflow-y-auto p-6">
              <MarkdownView content={draft.content_md} />
            </div>
          ) : (
            <Textarea
              value={draft.content_md}
              onChange={(e) => {
                setDraft((d) => ({ ...d, content_md: e.target.value }));
                setDirty(true);
              }}
              placeholder="用 Markdown 记录…"
              className="min-h-0 flex-1 resize-none rounded-none border-0 font-mono text-sm shadow-none focus-visible:outline-none"
            />
          )}
        </div>
      </div>
    </div>
  );
}
