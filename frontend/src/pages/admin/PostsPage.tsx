import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Eye, Pencil, Plus, Save, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { MarkdownView } from "@/components/MarkdownView";
import { TagInput } from "@/components/TagInput";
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
  postId: number | null; // null = 新建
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

  // 从列表加载到编辑器（列表数据晚到时补载）
  if (post && loadedFor !== post.id) {
    setDraft(toDraft(post));
    setLoadedFor(post.id);
  }

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["posts"] });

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
      // 发帖联动：新建一篇奖励 3 颗园果（编辑不算，防止刷果）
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
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft size={15} />
          返回列表
        </Button>
        <div className="flex items-center gap-2">
          {postId !== null && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (window.confirm("删除这篇文章？")) deleteMutation.mutate();
              }}
            >
              <Trash2 size={15} className="text-destructive" />
              删除
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => saveMutation.mutate()}
            disabled={!draft.title.trim() || saveMutation.isPending}
          >
            <Save size={15} />
            {saveMutation.isPending ? "保存中…" : "保存"}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        {/* 左：主编辑区 */}
        <div className="space-y-4">
          <Input
            value={draft.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="文章标题"
            className="text-base font-semibold"
          />
          <div className="space-y-1.5">
            <Label htmlFor="summary">摘要</Label>
            <Textarea
              id="summary"
              value={draft.summary}
              onChange={(e) => set("summary", e.target.value)}
              rows={2}
              placeholder="显示在列表页的简短介绍"
            />
          </div>
          <div className="flex items-center justify-between">
            <Label>正文（Markdown）</Label>
            <Button variant="ghost" size="sm" onClick={() => setPreview((p) => !p)}>
              <Eye size={15} />
              {preview ? "编辑" : "预览"}
            </Button>
          </div>
          {preview ? (
            <div className="min-h-72 rounded-lg border p-5">
              <MarkdownView content={draft.content_md} />
            </div>
          ) : (
            <Textarea
              value={draft.content_md}
              onChange={(e) => set("content_md", e.target.value)}
              placeholder="## 开始写作…"
              className="min-h-72 font-mono text-sm"
            />
          )}
        </div>

        {/* 右：属性区 */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="status">状态</Label>
            <Select
              id="status"
              value={draft.status}
              onChange={(e) => set("status", e.target.value as PostDraft["status"])}
            >
              <option value="draft">草稿</option>
              <option value="published">发布</option>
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
            <Label>标签</Label>
            <TagInput value={draft.tags} onChange={(tags) => set("tags", tags)} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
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
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold tracking-wide">标本馆 · 博客</h1>
        <Button size="sm" onClick={() => setEditing({ mode: "new" })}>
          <Plus size={15} />
          写新文章
        </Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">加载中…</p>
      ) : !posts?.length ? (
        <p className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          还没有文章，点右上角开始写作
        </p>
      ) : (
        <ul className="space-y-2">
          {posts.map((post) => (
            <li
              key={post.id}
              className="flex items-center gap-3 rounded-lg border bg-card px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate font-medium">{post.title}</span>
                  <Badge variant={post.status === "published" ? "success" : "secondary"}>
                    {post.status === "published" ? "已发布" : "草稿"}
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  /blog/{post.slug} ·{" "}
                  {formatDate(post.published_at ?? post.created_at)}
                  {post.tags.length ? ` · ${post.tags.join(" / ")}` : ""}
                </p>
              </div>
              {post.status === "published" && (
                <Link
                  to={`/blog/${post.slug}`}
                  target="_blank"
                  className="text-muted-foreground transition-colors hover:text-primary"
                  aria-label="查看文章"
                  title="查看文章"
                >
                  <Eye size={16} />
                </Link>
              )}
              <Button
                variant="ghost"
                size="icon"
                aria-label="编辑文章"
                onClick={() => setEditing({ mode: "edit", id: post.id })}
              >
                <Pencil size={16} />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
