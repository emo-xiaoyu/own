import { useState, type ChangeEvent, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bookmark,
  Check,
  Clipboard,
  Copy,
  Download,
  ExternalLink,
  File as FileIcon,
  HardDrive,
  Loader2,
  NotebookPen,
  Pin,
  Search,
  Trash2,
  Upload,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  createVaultClip,
  deleteVaultItem,
  errMessage,
  listVaultItems,
  toggleVaultPin,
  uploadVaultFile,
  vaultToNote,
  withAuthToken,
  type VaultItem,
  type VaultKind,
} from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function VaultPage() {
  const qc = useQueryClient();
  const [filterKind, setFilterKind] = useState<"all" | VaultKind>("all");
  const [searchQ, setSearchQ] = useState("");
  const [createKind, setCreateKind] = useState<"clip" | "bookmark">("clip");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["vault-items", filterKind, searchQ],
    queryFn: () => listVaultItems(filterKind === "all" ? undefined : filterKind, searchQ.trim()),
  });

  const addClipMutation = useMutation({
    mutationFn: () =>
      createVaultClip({
        kind: createKind,
        title: title.trim(),
        content_text: content.trim(),
      }),
    onSuccess: () => {
      setTitle("");
      setContent("");
      setFeedback({ ok: true, text: createKind === "bookmark" ? "已保存云端书签" : "已同步到云端剪贴板" });
      qc.invalidateQueries({ queryKey: ["vault-items"] });
    },
    onError: (e) => setFeedback({ ok: false, text: errMessage(e) }),
  });

  const pinMutation = useMutation({
    mutationFn: ({ id, pinned }: { id: number; pinned: boolean }) => toggleVaultPin(id, pinned),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vault-items"] }),
  });

  const toNoteMutation = useMutation({
    mutationFn: vaultToNote,
    onSuccess: (res) => {
      setFeedback({ ok: true, text: res.message });
      qc.invalidateQueries({ queryKey: ["vault-items"] });
      qc.invalidateQueries({ queryKey: ["notes"] });
      qc.invalidateQueries({ queryKey: ["workbench-overview"] });
    },
    onError: (e) => setFeedback({ ok: false, text: errMessage(e) }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteVaultItem,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vault-items"] }),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setFeedback(null);
    addClipMutation.mutate();
  };

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setUploading(true);
    try {
      const saved = await uploadVaultFile(file);
      setFeedback({ ok: true, text: `已上传云端文件「${saved.file_name}」` });
      qc.invalidateQueries({ queryKey: ["vault-items"] });
    } catch (err) {
      setFeedback({ ok: false, text: errMessage(err) });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleCopy = async (item: VaultItem) => {
    try {
      await navigator.clipboard.writeText(item.content_text);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <HardDrive size={22} className="text-primary" />
            云端中转站 · 剪贴板与私有文件柜
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            跨设备同步文字/代码片段、上传私有截图/文档（单文件上限 50MB），并支持一键沉淀为 RAG 知识库笔记。
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-sm shadow-primary/20 transition-opacity hover:opacity-90">
          {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          {uploading ? "上传中…" : "上传私有文件"}
          <input type="file" onChange={handleUpload} disabled={uploading} className="hidden" />
        </label>
      </div>

      {/* 快速同步剪贴板 / 书签 */}
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setCreateKind("clip")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                  createKind === "clip"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                <Clipboard size={13} />
                跨设备剪贴板
              </button>
              <button
                type="button"
                onClick={() => setCreateKind("bookmark")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                  createKind === "bookmark"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                <Bookmark size={13} />
                稍后阅读书签
              </button>
            </div>
            <span className="text-[11px] text-muted-foreground">手机 / 电脑实时互通</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-2.5">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={createKind === "bookmark" ? "书签标题（可选，留空自动提取）" : "标题/标签备注（可选）"}
              className="w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                createKind === "bookmark"
                  ? "粘贴网址 https://… 以及你想留存的摘录备注"
                  : "粘贴跨设备共享的文本、命令、代码片段或临时备忘…"
              }
              className="w-full resize-y rounded-xl border border-input bg-background px-3.5 py-2 text-sm outline-none focus:border-primary"
            />
            <div className="flex items-center justify-between gap-2">
              {feedback ? (
                <p className={cn("text-xs", feedback.ok ? "text-emerald-600 dark:text-emerald-400" : "text-destructive")}>
                  {feedback.text}
                </p>
              ) : (
                <span className="text-xs text-muted-foreground">文本与 Markdown 文件可一键沉淀入个人 RAG 知识库</span>
              )}
              <Button type="submit" size="sm" disabled={addClipMutation.isPending || !content.trim()}>
                {addClipMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                保存到云端
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 筛选与搜索栏 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "all", label: "全部" },
              { id: "clip", label: "剪贴板" },
              { id: "file", label: "私有文件" },
              { id: "bookmark", label: "书签" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilterKind(t.id)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                filterKind === t.id
                  ? "bg-primary/10 text-primary"
                  : "bg-muted/60 text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="过滤剪贴板、文件名…"
            className="w-full rounded-xl border border-input bg-background py-1.5 pl-8 pr-3 text-xs outline-none focus:border-primary"
          />
        </div>
      </div>

      {/* 列表 */}
      {isLoading ? (
        <div className="py-12 text-center text-xs text-muted-foreground">加载中…</div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border py-14 text-center text-sm text-muted-foreground">
          云端中转站还没有内容，粘贴一段文本或上传一个文件试试吧。
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => {
            const isImage = item.kind === "file" && item.mime_type.startsWith("image/");
            const isUrl = item.content_text.startsWith("http://") || item.content_text.startsWith("https://");
            const authedUrl = item.download_url ? withAuthToken(item.download_url) : "";

            return (
              <Card key={item.id} className={cn("flex flex-col", item.pinned && "border-primary/40")}>
                <CardContent className="flex flex-1 flex-col justify-between space-y-3 p-4">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <Badge variant="secondary" className="text-[10px]">
                            {item.kind === "clip" ? "剪贴板" : item.kind === "file" ? "文件" : "书签"}
                          </Badge>
                          {item.indexed_note_id && (
                            <Badge variant="success" className="text-[10px]">
                              已入 RAG #{item.indexed_note_id}
                            </Badge>
                          )}
                          {item.size_bytes > 0 && (
                            <span className="text-[10px] text-muted-foreground">{formatBytes(item.size_bytes)}</span>
                          )}
                        </div>
                        <h3 className="mt-1 truncate text-sm font-semibold">{item.title || item.file_name}</h3>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => pinMutation.mutate({ id: item.id, pinned: !item.pinned })}
                          className={cn(
                            "rounded-md p-1.5 hover:bg-muted",
                            item.pinned ? "text-primary" : "text-muted-foreground",
                          )}
                          title={item.pinned ? "取消置顶" : "置顶"}
                        >
                          <Pin size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMutation.mutate(item.id)}
                          className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          title="删除"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {isImage && authedUrl && (
                      <div className="overflow-hidden rounded-xl border border-border bg-muted/30">
                        <img
                          src={authedUrl}
                          alt={item.file_name}
                          className="max-h-48 w-full object-contain"
                        />
                      </div>
                    )}

                    {item.kind === "file" && !isImage && (
                      <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                        <FileIcon size={15} className="shrink-0 text-primary" />
                        <span className="truncate font-mono">{item.file_name}</span>
                      </div>
                    )}

                    {item.content_text && (
                      <pre className="max-h-36 overflow-y-auto whitespace-pre-wrap break-all rounded-xl border border-border/70 bg-muted/25 p-2.5 font-sans text-xs leading-relaxed text-foreground/90">
                        {item.content_text}
                      </pre>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
                    <span>{formatDateTime(item.updated_at)}</span>
                    <div className="flex flex-wrap items-center gap-2">
                      {item.content_text && (
                        <button
                          type="button"
                          onClick={() => handleCopy(item)}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-foreground hover:bg-muted"
                        >
                          {copiedId === item.id ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                          {copiedId === item.id ? "已复制" : "复制"}
                        </button>
                      )}
                      {isUrl && (
                        <a
                          href={item.content_text.split(/\s+/)[0]}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10"
                        >
                          <ExternalLink size={12} />
                          打开
                        </a>
                      )}
                      {authedUrl && (
                        <a
                          href={authedUrl}
                          download={item.file_name}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10"
                        >
                          <Download size={12} />
                          下载
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => toNoteMutation.mutate(item.id)}
                        disabled={toNoteMutation.isPending}
                        className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                      >
                        <NotebookPen size={12} />
                        转存 RAG 笔记
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
