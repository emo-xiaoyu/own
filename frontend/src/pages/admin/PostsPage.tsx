import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Eye, FileText, Pencil, Plus, Save, Trash2 } from "lucide-react";

import { MarkdownView } from "@/components/MarkdownView";
import { TagInput } from "@/components/TagInput";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { api, errMessage, type Post } from "@/lib/api";
import { grantFruits } from "@/lib/blindbag/collection";
import { formatDate } from "@/lib/format";

interface PostDraft {
  title: string;
  slug: string;
  summary: string;
  content_md: string;
  tags: string[];
  status: "draft" | "published";
}

const EMPTY_DRAFT: PostDraft = {
  title: "",
  slug: "",
  summary: "",
  content_md: "",
  tags: [],
  status: "draft",
};

function toDraft(post: Post): PostDraft {
  return {
    title: post.title,
    slug: post.slug,
    summary: post.summary,
    content_md: post.content_md,
    tags: [...post.tags],
    status: post.status,
  };
}

function PostEditor({
  postId,
  onBack,
}: {
  postId: number | null;
  onBack: () => void;
}) {
  const queryClient = useQueryClient();
  const { data: posts } = useQuery({
    queryKey: ["posts", "admin"],
    queryFn: async () => (await api.get<Post[]>("/posts", { params: { include_drafts: true } })).data,
  });
  const post = postId !== null ? posts?.find((p) => p.id === postId) : undefined;

  const [draft, setDraft] = useState<PostDraft>(() => (post ? toDraft(post) : EMPTY_DRAFT));
  const [loadedFor, setLoadedFor] = useState<number | null>(postId);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");

  if (post && loadedFor !== post.id) {
    setDraft(toDraft(post));
    setLoadedFor(post.id);
  }

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["posts"] });
    queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title: draft.title.trim(),
        slug: draft.slug.trim(),
        summary: draft.summary,
        content_md: draft.content_md,
        tags: draft.tags,
        status: draft.status,
      };
      if (postId === null) {
        return (await api.post<Post>("/posts", payload)).data;
      }
      return (await api.put<Post>(`/posts/${postId}`, payload)).data;
    },
    onSuccess: () => {
      setError("");
      if (postId === null) grantFruits(3, "发帖奖励");
      invalidate();
      onBack();
    },
    onError: (e) => setError(errMessage(e)),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/posts/${postId}`),
    onSuccess: () => {
      invalidate();
      onBack();
    },
  });

  const set = <K extends keyof PostDraft>(key: K, value: PostDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="STUDIO · POST EDITOR"
        title={postId === null ? "撰写新文章" : "编辑文章"}
        icon={FileText}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={onBack}>
              <ArrowLeft size={14} />
              返回列表
            </Button>
            {postId !== null && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (window.confirm("确认删除这篇文章？")) deleteMutation.mutate();
                }}
              >
                <Trash2 size={14} className="text-destructive" />
                删除
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setPreview((p) => !p)}>
              <Eye size={14} />
              {preview ? "返回编辑" : "Markdown 预览"}
            </Button>
            <Button
              size="sm"
              onClick={() => saveMutation.mutate()}
              disabled={!draft.title.trim() || saveMutation.isPending}
            >
              <Save size={14} />
              {saveMutation.isPending ? "保存中…" : "保存文章"}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_290px]">
        <Card className="overflow-hidden">
          {preview ? (
            <CardContent className="min-h-[460px] p-6">
              <h2 className="mb-4 text-2xl font-bold tracking-tight">{draft.title || "（无标题）"}</h2>
              <MarkdownView content={draft.content_md} />
            </CardContent>
          ) : (
            <CardContent className="space-y-3 p-5">
              <Input
                value={draft.title}
                onChange={(e) => set("title", e.target.value)}
                placeholder="输入文章标题…"
                className="text-base font-semibold"
              />
              <Textarea
                value={draft.summary}
                onChange={(e) => set("summary", e.target.value)}
                placeholder="摘要（展示在首页与文章卡片列表，可选）"
                rows={2}
              />
              <Textarea
                value={draft.content_md}
                onChange={(e) => set("content_md", e.target.value)}
                placeholder="使用 Markdown 撰写正文…"
                rows={18}
                className="font-mono text-sm"
              />
            </CardContent>
          )}
        </Card>

        <Card className="h-fit">
          <CardContent className="space-y-4 p-5">
            <div className="space-y-1.5">
              <Label htmlFor="status">发布状态</Label>
              <Select
                id="status"
                value={draft.status}
                onChange={(e) => set("status", e.target.value as "draft" | "published")}
              >
                <option value="draft">草稿（仅工作台可见）</option>
                <option value="published">已发布（公开门户可见 & 纳入 RAG）</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="slug">URL 别名（slug）</Label>
              <Input
                id="slug"
                value={draft.slug}
                onChange={(e) => set("slug", e.target.value)}
                placeholder="留空则按标题自动生成"
              />
            </div>
            <div className="space-y-1.5">
              <Label>文章标签</Label>
              <TagInput value={draft.tags} onChange={(tags) => set("tags", tags)} />
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function PostsPage() {
  const [editing, setEditing] = useState<{ mode: "new" } | { mode: "edit"; id: number } | null>(
    null,
  );

  const { data: posts, isLoading } = useQuery({
    queryKey: ["posts", "admin"],
    queryFn: async () => (await api.get<Post[]>("/posts", { params: { include_drafts: true } })).data,
  });

  if (editing) {
    return (
      <PostEditor
        key={editing.mode === "edit" ? editing.id : "new"}
        postId={editing.mode === "edit" ? editing.id : null}
        onBack={() => setEditing(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="STUDIO · PUBLISHING"
        title="文章发布"
        description="撰写长文思考与项目总结，发布后自动展示在公开个人门户并同步纳入个人 RAG 知识库。"
        icon={FileText}
        actions={
          <Button size="sm" onClick={() => setEditing({ mode: "new" })}>
            <Plus size={14} />
            写新文章
          </Button>
        }
      />

      {isLoading ? (
        <p className="py-10 text-center text-xs text-muted-foreground">加载中…</p>
      ) : !posts?.length ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center text-sm text-muted-foreground">
          还没有文章，点击右上角开始写作
        </div>
      ) : (
        <ul className="space-y-2.5">
          {posts.map((post) => (
            <li
              key={post.id}
              className="flex items-center gap-3 rounded-2xl border border-border/90 bg-card px-4 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-primary/35"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-semibold">{post.title}</span>
                  <Badge variant={post.status === "published" ? "success" : "secondary"}>
                    {post.status === "published" ? "已发布" : "草稿"}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  <span className="font-mono">/blog/{post.slug}</span> ·{" "}
                  {formatDate(post.published_at ?? post.created_at)}
                  {post.tags.length ? ` · ${post.tags.join(" / ")}` : ""}
                </p>
              </div>
              {post.status === "published" && (
                <Link
                  to={`/blog/${post.slug}`}
                  target="_blank"
                  className="rounded-xl p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
                  aria-label="查看文章"
                  title="查看公开文章"
                >
                  <Eye size={15} />
                </Link>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditing({ mode: "edit", id: post.id })}
              >
                <Pencil size={13} />
                编辑
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
