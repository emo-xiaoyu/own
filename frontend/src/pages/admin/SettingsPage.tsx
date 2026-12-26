import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Database, Plus, Save, Settings, Trash2, Zap } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  api,
  errMessage,
  getAIConfig,
  reindexKnowledge,
  saveAIConfig,
  testAIConnection,
  type AIConfig,
  type AIProtocol,
  type AIStatus,
  type Profile,
  type ProfileLink,
} from "@/lib/api";
import { CloudAutomationSection } from "@/components/settings/CloudAutomationSection";
import { useAuth } from "@/lib/auth";

const PROTOCOL_OPTIONS: { value: AIProtocol; label: string; urlHint: string }[] = [
  {
    value: "openai",
    label: "OpenAI 协议（Chat Completions）",
    urlHint: "https://api.deepseek.com/v1（智谱/DeepSeek/SiliconFlow 等均兼容，留空走官方）",
  },
  {
    value: "openai_responses",
    label: "OpenAI 协议（Responses）",
    urlHint: "https://api.openai.com/v1",
  },
  {
    value: "anthropic",
    label: "Anthropic 协议（Messages）",
    urlHint: "https://open.bigmodel.cn/api/anthropic（Claude 或智谱兼容端点）",
  },
];

export function SettingsPage() {
  const queryClient = useQueryClient();
  const username = useAuth((s) => s.user?.username);
  const [form, setForm] = useState<Profile>({
    display_name: "",
    headline: "",
    bio: "",
    avatar_url: "",
    links: [],
  });
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => (await api.get<Profile>("/profile")).data,
  });
  const { data: aiStatus } = useQuery({
    queryKey: ["ai-status"],
    queryFn: async () => (await api.get<AIStatus>("/ai/status")).data,
  });

  // ---------- AI 运行时配置（存库，优先于 .env） ----------

  const [aiForm, setAiForm] = useState({
    protocol: "openai" as AIProtocol,
    base_url: "",
    api_key: "", // 永不回显，留空 = 保持已保存的 key
    model: "",
    embedding_base_url: "",
    embedding_api_key: "",
    embedding_model: "",
  });
  const [aiHydrated, setAiHydrated] = useState(false);
  const [aiMessage, setAiMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [testResult, setTestResult] = useState<string>("");

  const { data: aiConfig } = useQuery({
    queryKey: ["ai-config"],
    queryFn: getAIConfig,
  });

  useEffect(() => {
    if (aiConfig && !aiHydrated) {
      setAiForm((f) => ({
        ...f,
        protocol: aiConfig.protocol,
        base_url: aiConfig.base_url,
        model: aiConfig.model,
        embedding_base_url: aiConfig.embedding_base_url,
        embedding_model: aiConfig.embedding_model,
      }));
      setAiHydrated(true);
    }
  }, [aiConfig, aiHydrated]);

  const saveAIMutation = useMutation({
    mutationFn: () =>
      saveAIConfig({
        protocol: aiForm.protocol,
        base_url: aiForm.base_url.trim(),
        api_key: aiForm.api_key.trim() || undefined, // 留空不覆盖已保存的 key
        model: aiForm.model.trim(),
        embedding_base_url: aiForm.embedding_base_url.trim(),
        embedding_api_key: aiForm.embedding_api_key.trim() || undefined,
        embedding_model: aiForm.embedding_model.trim(),
      }),
    onSuccess: () => {
      setAiForm((f) => ({ ...f, api_key: "", embedding_api_key: "" }));
      setAiMessage({ kind: "ok", text: "已保存，立即生效" });
      setTestResult("");
      queryClient.invalidateQueries({ queryKey: ["ai-config"] });
      queryClient.invalidateQueries({ queryKey: ["ai-status"] });
    },
    onError: (e) => setAiMessage({ kind: "err", text: errMessage(e) }),
  });

  const testAIMutation = useMutation({
    mutationFn: testAIConnection,
    onSuccess: (r) => setTestResult(r.ok ? `连通正常：${r.reply || "OK"}` : `失败：${r.error}`),
    onError: (e) => setTestResult(`失败：${errMessage(e)}`),
  });

  const reindexMutation = useMutation({
    mutationFn: reindexKnowledge,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["ai-status"] }),
  });

  // 服务端数据到达后填充表单（仅首次）
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    if (profile && !hydrated) {
      setForm({ ...profile, links: profile.links.map((l) => ({ ...l })) });
      setHydrated(true);
    }
  }, [profile, hydrated]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        ...form,
        avatar_url: form.avatar_url || null,
        links: form.links.filter((l) => l.label.trim() && l.url.trim()),
      };
      return (await api.put<Profile>("/profile", payload)).data;
    },
    onSuccess: (saved) => {
      setForm({ ...saved, links: saved.links.map((l) => ({ ...l })) });
      setMessage({ kind: "ok", text: "已保存" });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (e) => setMessage({ kind: "err", text: errMessage(e) }),
  });

  const set = <K extends keyof Profile>(key: K, value: Profile[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const setLink = (index: number, patch: Partial<ProfileLink>) =>
    setForm((f) => ({
      ...f,
      links: f.links.map((l, i) => (i === index ? { ...l, ...patch } : l)),
    }));

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        eyebrow="STUDIO · SYSTEM & AUTOMATION"
        title="系统、自动化与 Bot 设置"
        description="统一维护公开主页资料、大模型与知识库向量参数、24×7 定时复盘推送、Personal Access Token 及全量数据备份。"
        icon={Settings}
      />

      <Card>
        <CardHeader>
          <CardTitle>个人信息（公开主页展示）</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="display_name">昵称</Label>
            <Input
              id="display_name"
              value={form.display_name}
              onChange={(e) => set("display_name", e.target.value)}
              placeholder="你的名字"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="headline">一句话简介</Label>
            <Input
              id="headline"
              value={form.headline}
              onChange={(e) => set("headline", e.target.value)}
              placeholder="例如：全栈开发者 / AI 爱好者"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bio">详细介绍</Label>
            <Textarea
              id="bio"
              value={form.bio}
              onChange={(e) => set("bio", e.target.value)}
              rows={4}
              placeholder="主页展示的自我介绍"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="avatar">头像地址（可选）</Label>
            <Input
              id="avatar"
              value={form.avatar_url ?? ""}
              onChange={(e) => set("avatar_url", e.target.value)}
              placeholder="https://…/avatar.png"
            />
          </div>

          <div className="space-y-1.5">
            <Label>社交链接</Label>
            {form.links.map((link, index) => (
              <div key={index} className="flex items-center gap-2">
                <Input
                  value={link.label}
                  onChange={(e) => setLink(index, { label: e.target.value })}
                  placeholder="名称（GitHub）"
                  className="w-36"
                />
                <Input
                  value={link.url}
                  onChange={(e) => setLink(index, { url: e.target.value })}
                  placeholder="https://…"
                  className="flex-1"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="删除链接"
                  onClick={() =>
                    setForm((f) => ({ ...f, links: f.links.filter((_, i) => i !== index) }))
                  }
                >
                  <Trash2 size={15} className="text-muted-foreground" />
                </Button>
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              onClick={() => set("links", [...form.links, { label: "", url: "" }])}
            >
              <Plus size={14} />
              添加链接
            </Button>
          </div>

          {message && (
            <p className={message.kind === "ok" ? "text-sm text-success" : "text-sm text-destructive"}>
              {message.text}
            </p>
          )}
          <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
            <Save size={15} />
            {saveMutation.isPending ? "保存中…" : "保存"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>AI 服务</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            {aiStatus?.configured ? (
              <Badge variant="success">聊天已配置 · {aiStatus.model}</Badge>
            ) : (
              <Badge variant="warning">聊天未配置</Badge>
            )}
            {aiStatus?.embedding_configured ? (
              <Badge variant="success">知识库已配置 · {aiStatus.embedding_model}</Badge>
            ) : (
              <Badge variant="warning">知识库未配置</Badge>
            )}
          </div>

          {/* ---------- 聊天模型 ---------- */}
          <div className="space-y-1.5">
            <Label htmlFor="ai-protocol">接口协议</Label>
            <Select
              id="ai-protocol"
              value={aiForm.protocol}
              onChange={(e) => setAiForm((f) => ({ ...f, protocol: e.target.value as AIProtocol }))}
            >
              {PROTOCOL_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
            <p className="text-xs text-muted-foreground">
              {PROTOCOL_OPTIONS.find((o) => o.value === aiForm.protocol)?.urlHint}
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ai-base-url">接口地址 Base URL</Label>
            <Input
              id="ai-base-url"
              value={aiForm.base_url}
              onChange={(e) => setAiForm((f) => ({ ...f, base_url: e.target.value }))}
              placeholder={PROTOCOL_OPTIONS.find((o) => o.value === aiForm.protocol)?.urlHint}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ai-key">API Key</Label>
            <Input
              id="ai-key"
              type="password"
              value={aiForm.api_key}
              onChange={(e) => setAiForm((f) => ({ ...f, api_key: e.target.value }))}
              placeholder={
                aiConfig?.api_key_set ? `已保存 ${aiConfig.api_key_masked}，留空保持不变` : "sk-…"
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ai-model">模型名</Label>
            <Input
              id="ai-model"
              value={aiForm.model}
              onChange={(e) => setAiForm((f) => ({ ...f, model: e.target.value }))}
              placeholder="如 glm-4.7 / deepseek-chat / claude-sonnet-4-5"
            />
          </div>

          {/* ---------- 知识库向量服务 ---------- */}
          <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
            <p className="text-sm font-medium">知识库向量服务（可选）</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              笔记与文章切片向量化用，可与聊天模型不同服务商；配置后智能体对话可检索你的内容作答。
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="emb-base-url">接口地址</Label>
              <Input
                id="emb-base-url"
                value={aiForm.embedding_base_url}
                onChange={(e) => setAiForm((f) => ({ ...f, embedding_base_url: e.target.value }))}
                placeholder="https://api.siliconflow.cn/v1"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="emb-key">API Key</Label>
              <Input
                id="emb-key"
                type="password"
                value={aiForm.embedding_api_key}
                onChange={(e) => setAiForm((f) => ({ ...f, embedding_api_key: e.target.value }))}
                placeholder={
                  aiConfig?.embedding_api_key_set
                    ? `已保存 ${aiConfig.embedding_api_key_masked}，留空保持不变`
                    : "sk-…"
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="emb-model">向量模型名</Label>
              <Input
                id="emb-model"
                value={aiForm.embedding_model}
                onChange={(e) => setAiForm((f) => ({ ...f, embedding_model: e.target.value }))}
                placeholder="BAAI/bge-m3"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                size="sm"
                variant="outline"
                onClick={() => reindexMutation.mutate()}
                disabled={reindexMutation.isPending || !aiStatus?.embedding_configured}
              >
                <Database size={15} />
                {reindexMutation.isPending ? "重建中…" : "重建知识库索引"}
              </Button>
              {reindexMutation.isError && (
                <span className="text-xs text-destructive">{errMessage(reindexMutation.error)}</span>
              )}
              {reindexMutation.isSuccess && reindexMutation.data && (
                <span className="text-xs text-muted-foreground">
                  {reindexMutation.data.available
                    ? `已索引 ${reindexMutation.data.notes} 篇笔记、${reindexMutation.data.posts} 篇文章，共 ${reindexMutation.data.chunks} 个片段` +
                      (reindexMutation.data.errors
                        ? `（${reindexMutation.data.errors} 篇失败，见后端日志）`
                        : "")
                    : "向量服务未配置或数据库不可用"}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={() => saveAIMutation.mutate()} disabled={saveAIMutation.isPending}>
              <Save size={15} />
              {saveAIMutation.isPending ? "保存中…" : "保存"}
            </Button>
            <Button
              variant="outline"
              onClick={() => testAIMutation.mutate()}
              disabled={testAIMutation.isPending || !aiStatus?.configured}
            >
              <Zap size={15} />
              {testAIMutation.isPending ? "测试中…" : "测试连接"}
            </Button>
            {aiMessage && (
              <span className={aiMessage.kind === "ok" ? "text-xs text-success" : "text-xs text-destructive"}>
                {aiMessage.text}
              </span>
            )}
            {testResult && (
              <span
                className={
                  testAIMutation.data?.ok || testResult.startsWith("连通")
                    ? "text-xs text-success"
                    : "text-xs text-destructive"
                }
              >
                {testResult}
              </span>
            )}
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            配置保存在本站数据库并优先于服务器 <code>.env</code>，保存后立即生效（无需重启）；
            Key 仅管理员可见掩码。
          </p>
          <p className="text-xs text-muted-foreground">当前登录：{username ?? "—"}</p>
        </CardContent>
      </Card>

      <CloudAutomationSection />
    </div>
  );
}
