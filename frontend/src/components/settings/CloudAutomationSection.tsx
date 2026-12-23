import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Brain,
  Check,
  Clock,
  Copy,
  Download,
  KeyRound,
  Loader2,
  Play,
  Plus,
  Save,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  createApiToken,
  createMemory,
  deleteApiToken,
  deleteMemory,
  errMessage,
  getAutomationConfig,
  listApiTokens,
  listMemories,
  runAutomationJobNow,
  saveAutomationConfig,
  testAutomationNotify,
  withAuthToken,
  type ApiTokenCreated,
  type NotifyChannel,
} from "@/lib/api";
import { formatDateTime } from "@/lib/format";

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const WEEKDAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

const CHANNEL_OPTIONS: Array<{ value: NotifyChannel; label: string; hint: string }> = [
  { value: "none", label: "暂不推送", hint: "仅在站内自动生成复盘，不往外部推送" },
  { value: "feishu", label: "飞书自定义机器人", hint: "填入飞书群机器人 Webhook URL（https://open.feishu.cn/open-apis/bot/v2/hook/…）" },
  { value: "wecom", label: "企业微信群机器人", hint: "填入企业微信 Webhook URL（https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=…）" },
  { value: "telegram", label: "Telegram Bot", hint: "填入 @BotFather 获取的 Bot Token 与你的 Chat ID" },
  { value: "webhook", label: "通用 JSON Webhook", hint: "向任意 URL POST {event, title, content, timestamp}（可接 Bark / n8n / 自建服务）" },
];

export function CloudAutomationSection() {
  const queryClient = useQueryClient();

  // ---------- 自动化配置 ----------
  const { data: cfg } = useQuery({
    queryKey: ["automation-config"],
    queryFn: getAutomationConfig,
  });

  const [hydrated, setHydrated] = useState(false);
  const [form, setForm] = useState({
    daily_digest_enabled: false,
    daily_digest_hour: 22,
    weekly_digest_enabled: false,
    weekly_digest_weekday: 6,
    weekly_digest_hour: 21,
    todo_reminder_enabled: false,
    todo_reminder_hour: 9,
    notify_on_coding_done: true,
    notify_channel: "none" as NotifyChannel,
    webhook_url: "",
    telegram_bot_token: "",
    telegram_chat_id: "",
  });
  const [saveFeedback, setSaveFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [testFeedback, setTestFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [runFeedback, setRunFeedback] = useState<string>("");

  useEffect(() => {
    if (cfg && !hydrated) {
      setForm({
        daily_digest_enabled: cfg.daily_digest_enabled,
        daily_digest_hour: cfg.daily_digest_hour,
        weekly_digest_enabled: cfg.weekly_digest_enabled,
        weekly_digest_weekday: cfg.weekly_digest_weekday,
        weekly_digest_hour: cfg.weekly_digest_hour,
        todo_reminder_enabled: cfg.todo_reminder_enabled,
        todo_reminder_hour: cfg.todo_reminder_hour,
        notify_on_coding_done: cfg.notify_on_coding_done,
        notify_channel: cfg.notify_channel,
        webhook_url: "",
        telegram_bot_token: "",
        telegram_chat_id: cfg.telegram_chat_id,
      });
      setHydrated(true);
    }
  }, [cfg, hydrated]);

  const saveMutation = useMutation({
    mutationFn: () =>
      saveAutomationConfig({
        ...form,
        webhook_url: form.webhook_url.trim() || undefined,
        telegram_bot_token: form.telegram_bot_token.trim() || undefined,
        telegram_chat_id: form.telegram_chat_id.trim(),
      }),
    onSuccess: () => {
      setForm((f) => ({ ...f, webhook_url: "", telegram_bot_token: "" }));
      setSaveFeedback({ ok: true, text: "已保存并立即生效" });
      queryClient.invalidateQueries({ queryKey: ["automation-config"] });
    },
    onError: (e) => setSaveFeedback({ ok: false, text: errMessage(e) }),
  });

  const testNotifyMutation = useMutation({
    mutationFn: testAutomationNotify,
    onSuccess: (r) => setTestFeedback({ ok: r.ok, text: r.detail }),
    onError: (e) => setTestFeedback({ ok: false, text: errMessage(e) }),
  });

  const runJobMutation = useMutation({
    mutationFn: runAutomationJobNow,
    onSuccess: (r) => {
      setRunFeedback(`已执行「${r.title}」· ${r.notify.detail}`);
      queryClient.invalidateQueries({ queryKey: ["automation-config"] });
      queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
      queryClient.invalidateQueries({ queryKey: ["digests"] });
    },
    onError: (e) => setRunFeedback(`执行失败：${errMessage(e)}`),
  });

  // ---------- Personal Access Tokens ----------
  const { data: tokens } = useQuery({
    queryKey: ["api-tokens"],
    queryFn: listApiTokens,
  });
  const [tokenName, setTokenName] = useState("");
  const [justCreated, setJustCreated] = useState<ApiTokenCreated | null>(null);
  const [copiedKey, setCopiedKey] = useState<string>("");

  const createTokenMutation = useMutation({
    mutationFn: () => createApiToken(tokenName.trim() || "个人快捷指令"),
    onSuccess: (created) => {
      setTokenName("");
      setJustCreated(created);
      queryClient.invalidateQueries({ queryKey: ["api-tokens"] });
    },
  });

  const revokeTokenMutation = useMutation({
    mutationFn: deleteApiToken,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["api-tokens"] }),
  });

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(""), 1800);
    } catch {
      // ignore clipboard error in non-HTTPS contexts
    }
  };

  // ---------- 长期记忆管理 ----------
  const { data: memories } = useQuery({
    queryKey: ["workbench-memories"],
    queryFn: listMemories,
  });
  const [memContent, setMemContent] = useState("");
  const [memKind, setMemKind] = useState<"fact" | "preference" | "plan">("preference");

  const addMemMutation = useMutation({
    mutationFn: () => createMemory(memContent.trim(), memKind),
    onSuccess: () => {
      setMemContent("");
      queryClient.invalidateQueries({ queryKey: ["workbench-memories"] });
      queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
    },
  });

  const delMemMutation = useMutation({
    mutationFn: deleteMemory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workbench-memories"] });
      queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
    },
  });

  const origin = typeof window !== "undefined" ? window.location.origin : "https://your-kora-domain";
  const curlSample = `curl -X POST "${origin}/api/automation/capture" \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: ${justCreated?.token ?? "<你的 kora_pat_... 密钥>"}" \\
  -d '{"kind":"note","text":"从手机快捷指令收集的一条闪念"}'`;

  return (
    <div className="space-y-6">
      {/* 1. 云端定时调度 & 主动推送 */}
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <Clock size={18} className="text-primary" />
            云端自动化与主动推送（24×7 Cron）
          </CardTitle>
          <div className="flex items-center gap-2">
            {cfg?.scheduler?.running ? (
              <Badge variant="success">调度器运行中 · UTC+8</Badge>
            ) : (
              <Badge variant="secondary">调度器待机</Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-5 text-sm">
          {/* 定时任务列表 */}
          <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-3.5">
            {/* 每日复盘 */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2.5 font-medium">
                <input
                  type="checkbox"
                  checked={form.daily_digest_enabled}
                  onChange={(e) => setForm((f) => ({ ...f, daily_digest_enabled: e.target.checked }))}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                <span>每日自动复盘</span>
                {cfg?.last_daily_digest_date && (
                  <span className="text-xs font-normal text-muted-foreground">
                    上次：{cfg.last_daily_digest_date}
                  </span>
                )}
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">每天</span>
                <Select
                  value={String(form.daily_digest_hour)}
                  onChange={(e) => setForm((f) => ({ ...f, daily_digest_hour: Number(e.target.value) }))}
                  className="h-8 w-24 text-xs"
                >
                  {HOURS.map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, "0")}:00
                    </option>
                  ))}
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1 px-2.5 text-xs"
                  disabled={runJobMutation.isPending}
                  onClick={() => runJobMutation.mutate("daily_digest")}
                >
                  <Play size={12} />
                  立即运行
                </Button>
              </div>
            </div>

            {/* 每周复盘 */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3">
              <label className="flex items-center gap-2.5 font-medium">
                <input
                  type="checkbox"
                  checked={form.weekly_digest_enabled}
                  onChange={(e) => setForm((f) => ({ ...f, weekly_digest_enabled: e.target.checked }))}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                <span>每周自动复盘</span>
                {cfg?.last_weekly_digest_key && (
                  <span className="text-xs font-normal text-muted-foreground">
                    上次：{cfg.last_weekly_digest_key}
                  </span>
                )}
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={String(form.weekly_digest_weekday)}
                  onChange={(e) => setForm((f) => ({ ...f, weekly_digest_weekday: Number(e.target.value) }))}
                  className="h-8 w-20 text-xs"
                >
                  {WEEKDAYS.map((w, idx) => (
                    <option key={w} value={idx}>
                      {w}
                    </option>
                  ))}
                </Select>
                <Select
                  value={String(form.weekly_digest_hour)}
                  onChange={(e) => setForm((f) => ({ ...f, weekly_digest_hour: Number(e.target.value) }))}
                  className="h-8 w-24 text-xs"
                >
                  {HOURS.map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, "0")}:00
                    </option>
                  ))}
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1 px-2.5 text-xs"
                  disabled={runJobMutation.isPending}
                  onClick={() => runJobMutation.mutate("weekly_digest")}
                >
                  <Play size={12} />
                  立即运行
                </Button>
              </div>
            </div>

            {/* 待办晨报提醒 */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3">
              <label className="flex items-center gap-2.5 font-medium">
                <input
                  type="checkbox"
                  checked={form.todo_reminder_enabled}
                  onChange={(e) => setForm((f) => ({ ...f, todo_reminder_enabled: e.target.checked }))}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                <span>每日待办晨报（高优与 24h 临期提醒）</span>
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">每天</span>
                <Select
                  value={String(form.todo_reminder_hour)}
                  onChange={(e) => setForm((f) => ({ ...f, todo_reminder_hour: Number(e.target.value) }))}
                  className="h-8 w-24 text-xs"
                >
                  {HOURS.map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, "0")}:00
                    </option>
                  ))}
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1 px-2.5 text-xs"
                  disabled={runJobMutation.isPending}
                  onClick={() => runJobMutation.mutate("todo_reminder")}
                >
                  <Play size={12} />
                  立即推送
                </Button>
              </div>
            </div>

            {/* 编码完成推送 */}
            <div className="flex items-center justify-between border-t border-border/60 pt-3">
              <label className="flex items-center gap-2.5 font-medium">
                <input
                  type="checkbox"
                  checked={form.notify_on_coding_done}
                  onChange={(e) => setForm((f) => ({ ...f, notify_on_coding_done: e.target.checked }))}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                <span>编码 Agent 执行完成 / 自动创建 PR 时主动推送通知</span>
              </label>
            </div>
          </div>

          {runFeedback && <p className="text-xs text-muted-foreground">{runFeedback}</p>}

          {/* 推送通道 */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="notify-channel" className="flex items-center gap-1.5">
                <Bell size={14} />
                推送通道
              </Label>
              <Select
                id="notify-channel"
                value={form.notify_channel}
                onChange={(e) => setForm((f) => ({ ...f, notify_channel: e.target.value as NotifyChannel }))}
              >
                {CHANNEL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
              <p className="text-xs text-muted-foreground">
                {CHANNEL_OPTIONS.find((o) => o.value === form.notify_channel)?.hint}
              </p>
            </div>

            {(form.notify_channel === "feishu" ||
              form.notify_channel === "wecom" ||
              form.notify_channel === "webhook") && (
              <div className="space-y-1.5">
                <Label htmlFor="webhook-url">Webhook URL</Label>
                <Input
                  id="webhook-url"
                  type="password"
                  value={form.webhook_url}
                  onChange={(e) => setForm((f) => ({ ...f, webhook_url: e.target.value }))}
                  placeholder={
                    cfg?.webhook_url_set
                      ? `已保存 ${cfg.webhook_url_masked}，留空保持不变`
                      : "https://…"
                  }
                />
              </div>
            )}

            {form.notify_channel === "telegram" && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="tg-token">Telegram Bot Token</Label>
                  <Input
                    id="tg-token"
                    type="password"
                    value={form.telegram_bot_token}
                    onChange={(e) => setForm((f) => ({ ...f, telegram_bot_token: e.target.value }))}
                    placeholder={
                      cfg?.telegram_bot_token_set
                        ? `已保存 ${cfg.telegram_bot_token_masked}，留空保持不变`
                        : "123456:ABC-DEF…"
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tg-chat-id">Telegram Chat ID</Label>
                  <Input
                    id="tg-chat-id"
                    value={form.telegram_chat_id}
                    onChange={(e) => setForm((f) => ({ ...f, telegram_chat_id: e.target.value }))}
                    placeholder="你的数字 Chat ID"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              保存自动化配置
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setTestFeedback(null);
                testNotifyMutation.mutate();
              }}
              disabled={testNotifyMutation.isPending || form.notify_channel === "none"}
            >
              {testNotifyMutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
              发送测试推送
            </Button>
            {saveFeedback && (
              <span className={saveFeedback.ok ? "text-xs text-success" : "text-xs text-destructive"}>
                {saveFeedback.text}
              </span>
            )}
            {testFeedback && (
              <span className={testFeedback.ok ? "text-xs text-success" : "text-xs text-destructive"}>
                {testFeedback.text}
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 2. Personal Access Token（快捷指令 / 浏览器剪藏 / Raycast） */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound size={18} className="text-amber-500" />
            Personal Access Token · 外部快捷收集
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="text-xs leading-relaxed text-muted-foreground">
            签发长期 API Key，用于 <strong>iOS 快捷指令、浏览器一键剪藏、Raycast 或外部 Webhook</strong>{" "}
            免登录把闪念、待办、链接直接丢进你的 Kora 云端工作台。密钥仅在创建时展示一次，可随时吊销。
          </p>

          <div className="flex gap-2">
            <Input
              value={tokenName}
              onChange={(e) => setTokenName(e.target.value)}
              placeholder="给密钥起个名字，如：iPhone 快捷指令 / Chrome 剪藏"
            />
            <Button
              onClick={() => createTokenMutation.mutate()}
              disabled={createTokenMutation.isPending}
              className="shrink-0 gap-1.5"
            >
              {createTokenMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              生成密钥
            </Button>
          </div>

          {justCreated && (
            <div className="space-y-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5">
              <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                新密钥已创建（仅展示这一次，请立即复制保存）：
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 overflow-x-auto rounded-lg bg-background px-3 py-2 font-mono text-xs">
                  {justCreated.token}
                </code>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyText("pat", justCreated.token)}
                  className="shrink-0 gap-1"
                >
                  {copiedKey === "pat" ? <Check size={13} /> : <Copy size={13} />}
                  {copiedKey === "pat" ? "已复制" : "复制"}
                </Button>
              </div>
            </div>
          )}

          {/* 快捷调用示例 */}
          <div className="space-y-1.5 rounded-xl border border-border bg-muted/30 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                快捷收集调用示例（kind 支持 note / todo / learning / project_task / memory）
              </span>
              <button
                type="button"
                onClick={() => copyText("curl", curlSample)}
                className="flex items-center gap-1 text-xs text-primary hover:underline"
              >
                {copiedKey === "curl" ? <Check size={12} /> : <Copy size={12} />}
                {copiedKey === "curl" ? "已复制" : "复制 curl"}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-lg bg-background p-2.5 font-mono text-[11px] leading-relaxed text-foreground/90">
              {curlSample}
            </pre>
          </div>

          {/* 已有密钥列表 */}
          {tokens && tokens.length > 0 && (
            <ul className="divide-y divide-border rounded-xl border border-border">
              {tokens.map((tk) => (
                <li key={tk.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium">{tk.name}</span>
                      <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                        {tk.token_prefix}
                      </code>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      创建于 {formatDateTime(tk.created_at)}
                      {tk.last_used_at ? ` · 最近使用 ${formatDateTime(tk.last_used_at)}` : " · 尚未使用"}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => revokeTokenMutation.mutate(tk.id)}
                    disabled={revokeTokenMutation.isPending}
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 size={14} />
                    吊销
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* 3. Kora 长期记忆管理 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain size={18} className="text-emerald-500" />
            Kora 长期记忆库（跨会话注入）
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="flex flex-wrap gap-2">
            <Select
              value={memKind}
              onChange={(e) => setMemKind(e.target.value as "fact" | "preference" | "plan")}
              className="w-28"
            >
              <option value="preference">偏好</option>
              <option value="fact">事实</option>
              <option value="plan">计划</option>
            </Select>
            <Input
              value={memContent}
              onChange={(e) => setMemContent(e.target.value)}
              placeholder="新增一条希望 Kora 长期记住的信息…"
              className="flex-1"
            />
            <Button
              onClick={() => addMemMutation.mutate()}
              disabled={addMemMutation.isPending || !memContent.trim()}
              className="shrink-0 gap-1"
            >
              <Plus size={14} />
              添加
            </Button>
          </div>

          {!memories?.length ? (
            <p className="py-3 text-center text-xs text-muted-foreground">暂无长期记忆</p>
          ) : (
            <ul className="max-h-72 divide-y divide-border overflow-y-auto rounded-xl border border-border">
              {memories.map((m) => (
                <li key={m.id} className="flex items-start justify-between gap-3 px-3.5 py-2.5 text-xs">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="secondary" className="text-[10px]">
                        {m.kind}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground">来源：{m.source}</span>
                    </div>
                    <p className="leading-relaxed text-foreground">{m.content}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => delMemMutation.mutate(m.id)}
                    aria-label="删除记忆"
                  >
                    <Trash2 size={14} className="text-muted-foreground hover:text-destructive" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* 4. P3 数据主权：全量一键导出备份 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-sky-500" />
            数据主权 · 全量一键备份导出
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-xs leading-relaxed text-muted-foreground">
            一键打包下载你的全部笔记、博客文章、待办、项目看板、复盘报告、学习指南、长期记忆与云端中转站记录。
            导出包<strong>不包含密码哈希、API Key 或 PAT 密钥</strong>，安全可存档。
          </p>
          <div className="flex flex-wrap gap-2.5">
            <a
              href={withAuthToken("/api/workbench/export?format=zip")}
              download
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Download size={14} />
              下载完整备份包（Markdown + JSON Zip）
            </a>
            <a
              href={withAuthToken("/api/workbench/export?format=json")}
              download
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-4 py-2 text-xs font-medium text-foreground hover:bg-muted"
            >
              <Download size={14} />
              仅下载 JSON 结构化快照
            </a>
          </div>
          <p className="text-[11px] text-muted-foreground">
            安全加固已启用：私有媒体与中转站文件均受鉴权保护；登录接口已开启防爆破滑动窗口限流。
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
