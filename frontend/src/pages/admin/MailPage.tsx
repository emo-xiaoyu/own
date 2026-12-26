import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Inbox,
  KeyRound,
  ListTodo,
  Loader2,
  Mail,
  MailOpen,
  NotebookPen,
  Paperclip,
  PenSquare,
  PlugZap,
  Plus,
  RefreshCw,
  Reply,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";

import { MarkdownView } from "@/components/MarkdownView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Textarea } from "@/components/ui/textarea";
import {
  aiTriageMailMessage,
  createMailAccount,
  deleteMailAccount,
  deleteMailMessage,
  errMessage,
  getMailMessage,
  getMailOAuthUrl,
  getMailPresets,
  listMailAccounts,
  listMailMessages,
  mailToNote,
  mailToTodo,
  patchMailMessage,
  sendMailMessage,
  syncMailAccounts,
  testMailAccount,
  type MailAccount,
  type MailAuthType,
  type MailMessageSummary,
  type MailProviderPreset,
} from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

type MailViewScope =
  | { type: "all" }
  | { type: "unread" }
  | { type: "starred" }
  | { type: "sent" }
  | { type: "account"; accountId: number };

const FALLBACK_PRESETS: MailProviderPreset[] = [
  {
    key: "gmail",
    label: "Google Gmail",
    short_label: "Gmail",
    domains: ["gmail.com", "googlemail.com"],
    color: "#ea4335",
    imap_host: "imap.gmail.com",
    imap_port: 993,
    imap_ssl: true,
    smtp_host: "smtp.gmail.com",
    smtp_port: 465,
    smtp_ssl: true,
    supported_auth: ["password", "oauth_google"],
    default_auth: "password",
    guide: "支持 16 位 Google 应用专用密码直连，或填入 Google OAuth 2.0 Client ID 走 Gmail API 网页授权。",
  },
  {
    key: "qq",
    label: "腾讯 QQ 邮箱 / Foxmail",
    short_label: "QQ 邮箱",
    domains: ["qq.com", "foxmail.com"],
    color: "#0284c7",
    imap_host: "imap.qq.com",
    imap_port: 993,
    imap_ssl: true,
    smtp_host: "smtp.qq.com",
    smtp_port: 465,
    smtp_ssl: true,
    supported_auth: ["password"],
    default_auth: "password",
    guide: "前往 QQ 邮箱 → 设置 → 账号 → 开启 IMAP/SMTP 服务并生成 16 位授权码填入密码栏。",
  },
  {
    key: "netease_163",
    label: "网易 163 邮箱",
    short_label: "网易 163",
    domains: ["163.com"],
    color: "#dc2626",
    imap_host: "imap.163.com",
    imap_port: 993,
    imap_ssl: true,
    smtp_host: "smtp.163.com",
    smtp_port: 465,
    smtp_ssl: true,
    supported_auth: ["password"],
    default_auth: "password",
    guide: "开启 163 邮箱 IMAP/SMTP 服务并填入客户端授权密码（内置网易 RFC 2971 IMAP ID 防拦截握手）。",
  },
  {
    key: "netease_126",
    label: "网易 126 邮箱",
    short_label: "网易 126",
    domains: ["126.com"],
    color: "#059669",
    imap_host: "imap.126.com",
    imap_port: 993,
    imap_ssl: true,
    smtp_host: "smtp.126.com",
    smtp_port: 465,
    smtp_ssl: true,
    supported_auth: ["password"],
    default_auth: "password",
    guide: "开启 126 邮箱 IMAP/SMTP 服务并填写授权码（内置网易 IMAP ID 握手）。",
  },
  {
    key: "outlook",
    label: "微软 Outlook / Hotmail / 365",
    short_label: "Outlook",
    domains: ["outlook.com", "hotmail.com", "live.com"],
    color: "#2563eb",
    imap_host: "outlook.office365.com",
    imap_port: 993,
    imap_ssl: true,
    smtp_host: "smtp.office365.com",
    smtp_port: 587,
    smtp_ssl: false,
    supported_auth: ["oauth_microsoft", "password"],
    default_auth: "oauth_microsoft",
    guide: "个人 Outlook/Hotmail 推荐使用 Microsoft OAuth 2.0（Graph API）网页授权接入。",
  },
  {
    key: "icloud",
    label: "Apple iCloud 邮箱",
    short_label: "iCloud",
    domains: ["icloud.com", "me.com"],
    color: "#0ea5e9",
    imap_host: "imap.mail.me.com",
    imap_port: 993,
    imap_ssl: true,
    smtp_host: "smtp.mail.me.com",
    smtp_port: 587,
    smtp_ssl: false,
    supported_auth: ["password"],
    default_auth: "password",
    guide: "在 appleid.apple.com 生成 App 专用密码接入。",
  },
  {
    key: "custom",
    label: "企业邮箱 / 自定义 IMAP",
    short_label: "企业邮箱",
    domains: [],
    color: "#475569",
    imap_host: "",
    imap_port: 993,
    imap_ssl: true,
    smtp_host: "",
    smtp_port: 465,
    smtp_ssl: true,
    supported_auth: ["password"],
    default_auth: "password",
    guide: "支持腾讯企业邮、阿里企业邮、飞书邮箱或任意自建 IMAP/SMTP 服务器。",
  },
];

function formatBytes(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function buildSandboxedHtml(rawHtml: string): string {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  html, body {
    margin: 0;
    padding: 12px 14px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
    font-size: 14px;
    line-height: 1.65;
    color: #0f172a;
    background: #ffffff;
    word-break: break-word;
  }
  img { max-width: 100%; height: auto; border-radius: 8px; }
  a { color: #2563eb; }
  pre, code { background: #f1f5f9; border-radius: 6px; padding: 2px 5px; font-size: 12.5px; }
  blockquote { margin: 8px 0; padding-left: 12px; border-left: 3px solid #cbd5e1; color: #475569; }
</style>
</head>
<body>${rawHtml}</body>
</html>`;
}

export function MailPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  // 视图与筛选状态
  const [scope, setScope] = useState<MailViewScope>({ type: "all" });
  const [searchText, setSearchText] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [renderMode, setRenderMode] = useState<"text" | "html">("text");

  // 顶部反馈横幅
  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null);

  // 弹窗状态：接入新邮箱 / 写邮件
  const [showAddModal, setShowAddModal] = useState(false);
  const [showComposeModal, setShowComposeModal] = useState(false);

  // 接入邮箱表单状态
  const [providerKey, setProviderKey] = useState("gmail");
  const [emailAddr, setEmailAddr] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [authType, setAuthType] = useState<MailAuthType>("password");
  const [password, setPassword] = useState("");
  const [imapHost, setImapHost] = useState("imap.gmail.com");
  const [imapPort, setImapPort] = useState(993);
  const [imapSsl, setImapSsl] = useState(true);
  const [smtpHost, setSmtpHost] = useState("smtp.gmail.com");
  const [smtpPort, setSmtpPort] = useState(465);
  const [smtpSsl, setSmtpSsl] = useState(true);
  const [oauthClientId, setOauthClientId] = useState("");
  const [oauthClientSecret, setOauthClientSecret] = useState("");
  const [oauthTenantId, setOauthTenantId] = useState("common");
  const [proxyUrl, setProxyUrl] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [copiedRedirect, setCopiedRedirect] = useState(false);

  // 写邮件 / 回复表单状态
  const [composeAccountId, setComposeAccountId] = useState<number | "">("");
  const [composeTo, setComposeTo] = useState("");
  const [composeCc, setComposeCc] = useState("");
  const [composeSubject, setComposeSubject] = useState("");
  const [composeBody, setComposeBody] = useState("");
  const [replyToId, setReplyToId] = useState<number | null>(null);

  // OAuth 回调提示处理
  useEffect(() => {
    const oauthState = searchParams.get("oauth");
    if (!oauthState) return;
    if (oauthState === "connected") {
      setBanner({
        ok: true,
        text: "OAuth 2.0 网页授权绑定成功！点击右上角「同步全部」即可拉取最新收件箱邮件。",
      });
      queryClient.invalidateQueries({ queryKey: ["mail-accounts"] });
    } else if (oauthState === "error") {
      const reason = searchParams.get("reason") || "授权未完成";
      setBanner({ ok: false, text: `OAuth 授权失败：${reason}` });
    }
    const next = new URLSearchParams(searchParams);
    next.delete("oauth");
    next.delete("reason");
    next.delete("account_id");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams, queryClient]);

  // 查询预设、账号列表、邮件流与当前选中邮件详情
  const { data: presetsData } = useQuery({
    queryKey: ["mail-presets"],
    queryFn: getMailPresets,
  });
  const presets = presetsData?.length ? presetsData : FALLBACK_PRESETS;

  const { data: accounts = [], isLoading: loadingAccounts } = useQuery({
    queryKey: ["mail-accounts"],
    queryFn: listMailAccounts,
  });

  const queryParams = useMemo(
    () => ({
      account_id: scope.type === "account" ? scope.accountId : null,
      folder: (scope.type === "sent" ? "SENT" : "INBOX") as "INBOX" | "SENT",
      unread_only: scope.type === "unread",
      starred_only: scope.type === "starred",
      q: searchText,
      limit: 80,
    }),
    [scope, searchText],
  );

  const { data: messages = [], isLoading: loadingMessages } = useQuery({
    queryKey: ["mail-messages", queryParams],
    queryFn: () => listMailMessages(queryParams),
  });

  useEffect(() => {
    if (!messages.length) {
      setSelectedId(null);
      return;
    }
    if (selectedId === null || !messages.some((m) => m.id === selectedId)) {
      setSelectedId(messages[0].id);
    }
  }, [messages, selectedId]);

  const { data: activeMessage, isLoading: loadingDetail } = useQuery({
    queryKey: ["mail-message", selectedId],
    queryFn: async () => {
      if (!selectedId) return null;
      const detail = await getMailMessage(selectedId, true);
      queryClient.invalidateQueries({ queryKey: ["mail-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
      return detail;
    },
    enabled: selectedId !== null,
  });

  useEffect(() => {
    if (activeMessage?.body_html && !activeMessage.body_text) {
      setRenderMode("html");
    } else {
      setRenderMode("text");
    }
  }, [activeMessage?.id, activeMessage?.body_html, activeMessage?.body_text]);

  const totalUnread = useMemo(
    () => accounts.reduce((acc, item) => acc + (item.unread_count || 0), 0),
    [accounts],
  );

  const activePreset = useMemo(
    () => presets.find((p) => p.key === providerKey) ?? presets[0],
    [presets, providerKey],
  );

  const applyPreset = (preset: MailProviderPreset) => {
    setProviderKey(preset.key);
    setAuthType(preset.default_auth);
    setImapHost(preset.imap_host);
    setImapPort(preset.imap_port);
    setImapSsl(preset.imap_ssl);
    setSmtpHost(preset.smtp_host);
    setSmtpPort(preset.smtp_port);
    setSmtpSsl(preset.smtp_ssl);
  };

  const handleEmailInput = (val: string) => {
    setEmailAddr(val);
    const domain = val.trim().toLowerCase().split("@")[1];
    if (!domain) return;
    const matched = presets.find((p) => p.domains.includes(domain));
    if (matched && matched.key !== providerKey) {
      applyPreset(matched);
    }
  };

  const oauthRedirectUri = `${window.location.origin}/api/mail/oauth/callback`;

  // ---------- Mutations ----------

  const syncMutation = useMutation({
    mutationFn: (accountId?: number) => syncMailAccounts(accountId, 25),
    onSuccess: (res) => {
      const failed = res.results.filter((r) => !r.ok);
      if (failed.length && res.synced_accounts === failed.length) {
        setBanner({
          ok: false,
          text: `同步未成功：${failed.map((f) => `${f.email_address}（${f.error}）`).join("；")}`,
        });
      } else if (failed.length) {
        setBanner({
          ok: true,
          text: `已同步 ${res.synced_accounts - failed.length}/${res.synced_accounts} 个邮箱，新拉取 ${res.total_fetched} 封邮件（部分异常：${failed[0].error}）。`,
        });
      } else {
        setBanner({
          ok: true,
          text: `同步完成：扫描 ${res.synced_accounts} 个邮箱，新增 ${res.total_fetched} 封邮件。`,
        });
      }
      queryClient.invalidateQueries({ queryKey: ["mail-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["mail-messages"] });
      queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
    },
    onError: (e) => setBanner({ ok: false, text: errMessage(e) }),
  });

  const testAccountMutation = useMutation({
    mutationFn: (id: number) => testMailAccount(id),
    onSuccess: (res) => {
      setBanner({ ok: true, text: res.message });
      queryClient.invalidateQueries({ queryKey: ["mail-accounts"] });
    },
    onError: (e) => {
      setBanner({ ok: false, text: errMessage(e) });
      queryClient.invalidateQueries({ queryKey: ["mail-accounts"] });
    },
  });

  const launchOAuth = async (accountId: number) => {
    try {
      const res = await getMailOAuthUrl(accountId, oauthRedirectUri);
      window.location.href = res.authorize_url;
    } catch (e) {
      setBanner({ ok: false, text: errMessage(e) });
    }
  };

  const createAccountMutation = useMutation({
    mutationFn: async (startOAuthAfter: boolean) => {
      const created = await createMailAccount({
        email_address: emailAddr.trim(),
        display_name: displayName.trim(),
        provider: providerKey,
        auth_type: authType,
        imap_host: imapHost.trim(),
        imap_port: Number(imapPort) || 993,
        imap_ssl: imapSsl,
        smtp_host: smtpHost.trim(),
        smtp_port: Number(smtpPort) || 465,
        smtp_ssl: smtpSsl,
        password: password.trim(),
        oauth_client_id: oauthClientId.trim(),
        oauth_client_secret: oauthClientSecret.trim(),
        oauth_tenant_id: oauthTenantId.trim() || "common",
        proxy_url: proxyUrl.trim(),
      });
      return { created, startOAuthAfter };
    },
    onSuccess: async ({ created, startOAuthAfter }) => {
      queryClient.invalidateQueries({ queryKey: ["mail-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
      setShowAddModal(false);
      setEmailAddr("");
      setDisplayName("");
      setPassword("");
      setOauthClientSecret("");

      if (startOAuthAfter && created.auth_type !== "password") {
        await launchOAuth(created.id);
        return;
      }
      setBanner({
        ok: true,
        text: `已接入邮箱 ${created.email_address}（${created.provider_label}），可点击「连通测试」或「同步」拉取邮件。`,
      });
    },
    onError: (e) => setBanner({ ok: false, text: errMessage(e) }),
  });

  const deleteAccountMutation = useMutation({
    mutationFn: (id: number) => deleteMailAccount(id),
    onSuccess: (_, deletedId) => {
      if (scope.type === "account" && scope.accountId === deletedId) {
        setScope({ type: "all" });
      }
      queryClient.invalidateQueries({ queryKey: ["mail-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["mail-messages"] });
      queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
      setBanner({ ok: true, text: "已移除该邮箱账号及其本地缓存邮件。" });
    },
    onError: (e) => setBanner({ ok: false, text: errMessage(e) }),
  });

  const patchMsgMutation = useMutation({
    mutationFn: (vars: { id: number; is_read?: boolean; is_starred?: boolean }) =>
      patchMailMessage(vars.id, { is_read: vars.is_read, is_starred: vars.is_starred }),
    onSuccess: (updated) => {
      queryClient.setQueryData(["mail-message", updated.id], updated);
      queryClient.invalidateQueries({ queryKey: ["mail-messages"] });
      queryClient.invalidateQueries({ queryKey: ["mail-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
    },
  });

  const deleteMsgMutation = useMutation({
    mutationFn: (id: number) => deleteMailMessage(id),
    onSuccess: (_, id) => {
      if (selectedId === id) setSelectedId(null);
      queryClient.invalidateQueries({ queryKey: ["mail-messages"] });
      queryClient.invalidateQueries({ queryKey: ["mail-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
    },
  });

  const triageMutation = useMutation({
    mutationFn: (id: number) => aiTriageMailMessage(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mail-message", selectedId] });
      queryClient.invalidateQueries({ queryKey: ["mail-messages"] });
    },
    onError: (e) => setBanner({ ok: false, text: errMessage(e) }),
  });

  const toTodoMutation = useMutation({
    mutationFn: (id: number) => mailToTodo(id, 1),
    onSuccess: (res) => {
      setBanner({ ok: true, text: res.message });
      queryClient.invalidateQueries({ queryKey: ["mail-message", selectedId] });
      queryClient.invalidateQueries({ queryKey: ["mail-messages"] });
      queryClient.invalidateQueries({ queryKey: ["todos"] });
      queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
    },
    onError: (e) => setBanner({ ok: false, text: errMessage(e) }),
  });

  const toNoteMutation = useMutation({
    mutationFn: (id: number) => mailToNote(id),
    onSuccess: (res) => {
      setBanner({ ok: true, text: res.message });
      queryClient.invalidateQueries({ queryKey: ["mail-message", selectedId] });
      queryClient.invalidateQueries({ queryKey: ["mail-messages"] });
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      queryClient.invalidateQueries({ queryKey: ["workbench-overview"] });
    },
    onError: (e) => setBanner({ ok: false, text: errMessage(e) }),
  });

  const sendMutation = useMutation({
    mutationFn: () =>
      sendMailMessage({
        account_id: Number(composeAccountId),
        to: composeTo,
        cc: composeCc,
        subject: composeSubject,
        body_text: composeBody,
        reply_to_message_id: replyToId,
      }),
    onSuccess: (sent) => {
      setShowComposeModal(false);
      setComposeTo("");
      setComposeCc("");
      setComposeSubject("");
      setComposeBody("");
      setReplyToId(null);
      setBanner({ ok: true, text: `邮件《${sent.subject}》已通过 ${sent.account_email} 发送成功。` });
      queryClient.invalidateQueries({ queryKey: ["mail-messages"] });
    },
    onError: (e) => setBanner({ ok: false, text: errMessage(e) }),
  });

  // 打开新建或回复写信窗
  const openComposeNew = () => {
    const defaultAccId =
      scope.type === "account"
        ? scope.accountId
        : accounts[0]?.id ?? "";
    setComposeAccountId(defaultAccId);
    setComposeTo("");
    setComposeCc("");
    setComposeSubject("");
    setComposeBody("");
    setReplyToId(null);
    setShowComposeModal(true);
  };

  const openReply = () => {
    if (!activeMessage) return;
    setComposeAccountId(activeMessage.account_id);
    setComposeTo(activeMessage.sender_email);
    setComposeCc("");
    const cleanSub = activeMessage.subject || "";
    setComposeSubject(cleanSub.toLowerCase().startsWith("re:") ? cleanSub : `Re: ${cleanSub}`);
    const quoted = (activeMessage.body_text || activeMessage.snippet || "")
      .split("\n")
      .slice(0, 30)
      .map((l) => `> ${l}`)
      .join("\n");
    setComposeBody(`\n\n--- 原始邮件 (${activeMessage.sender_email}) ---\n${quoted}`);
    setReplyToId(activeMessage.id);
    setShowComposeModal(true);
  };

  const handleComposeSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!composeAccountId) {
      setBanner({ ok: false, text: "请先选择发件邮箱账号" });
      return;
    }
    sendMutation.mutate();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="CORE · UNIFIED MAIL"
        title="邮箱中心"
        description="统一接入 Google Gmail、腾讯 QQ、网易 163/126、微软 Outlook、iCloud 与企业邮箱，支持跨账号检索、AI 智能提炼及一键转待办 / RAG 笔记。"
        icon={Mail}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                applyPreset(presets[0]);
                setShowAddModal(true);
              }}
              className="gap-1.5"
            >
              <Plus size={15} />
              接入邮箱
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={syncMutation.isPending || !accounts.length}
              onClick={() => syncMutation.mutate(undefined)}
              className="gap-1.5"
            >
              <RefreshCw size={14} className={cn(syncMutation.isPending && "animate-spin")} />
              同步全部
            </Button>
            <Button
              size="sm"
              disabled={!accounts.length}
              onClick={openComposeNew}
              className="gap-1.5"
            >
              <PenSquare size={14} />
              写邮件
            </Button>
          </>
        }
      />

      {banner && (
        <div
          className={cn(
            "flex items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-xs",
            banner.ok
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-destructive/35 bg-destructive/10 text-destructive",
          )}
        >
          <div className="flex items-center gap-2">
            {banner.ok ? <CheckCircle2 size={15} className="shrink-0" /> : <AlertCircle size={15} className="shrink-0" />}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="rounded-lg p-1 opacity-70 hover:opacity-100"
            aria-label="关闭提示"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* 三栏统一邮箱工作台 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 左栏：聚合文件夹 + 已接入邮箱账号 */}
        <div className="space-y-4 lg:col-span-3">
          <Card>
            <CardHeader className="pb-2.5">
              <CardTitle className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                聚合信箱视图
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              {[
                {
                  id: "all",
                  label: "全部收件箱",
                  icon: Inbox,
                  active: scope.type === "all",
                  badge: totalUnread > 0 ? String(totalUnread) : "",
                  onClick: () => setScope({ type: "all" }),
                },
                {
                  id: "unread",
                  label: "未读邮件",
                  icon: Mail,
                  active: scope.type === "unread",
                  badge: totalUnread > 0 ? String(totalUnread) : "",
                  onClick: () => setScope({ type: "unread" }),
                },
                {
                  id: "starred",
                  label: "星标跟进",
                  icon: Star,
                  active: scope.type === "starred",
                  badge: "",
                  onClick: () => setScope({ type: "starred" }),
                },
                {
                  id: "sent",
                  label: "已发送",
                  icon: Send,
                  active: scope.type === "sent",
                  badge: "",
                  onClick: () => setScope({ type: "sent" }),
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onClick}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors",
                      item.active
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-muted/75 hover:text-foreground",
                    )}
                  >
                    <Icon size={15} className="shrink-0" />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge && (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between pb-2.5">
              <CardTitle className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                已接入邮箱 ({accounts.length})
              </CardTitle>
              <button
                type="button"
                onClick={() => {
                  applyPreset(presets[0]);
                  setShowAddModal(true);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <Plus size={13} />
                添加
              </button>
            </CardHeader>
            <CardContent className="space-y-2">
              {loadingAccounts ? (
                <div className="flex items-center justify-center py-6 text-xs text-muted-foreground">
                  <Loader2 size={15} className="mr-1.5 animate-spin" />
                  加载账号…
                </div>
              ) : !accounts.length ? (
                <div className="rounded-xl border border-dashed border-border p-4 text-center">
                  <p className="text-xs font-medium text-foreground">尚未绑定外部邮箱</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    支持 Gmail · QQ · 网易 163/126 · 微软 Outlook · iCloud 一键接入
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      applyPreset(presets[0]);
                      setShowAddModal(true);
                    }}
                    className="mt-3 w-full gap-1.5 text-xs"
                  >
                    <Plus size={13} />
                    接入第一个邮箱
                  </Button>
                </div>
              ) : (
                accounts.map((acc: MailAccount) => {
                  const isSelected = scope.type === "account" && scope.accountId === acc.id;
                  const needsOAuth = acc.auth_type !== "password" && !acc.oauth_connected;
                  return (
                    <div
                      key={acc.id}
                      className={cn(
                        "rounded-xl border p-2.5 transition-colors",
                        isSelected
                          ? "border-primary/45 bg-primary/8"
                          : "border-border/75 bg-background/60 hover:border-border",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setScope({ type: "account", accountId: acc.id })}
                        className="flex w-full items-start gap-2 text-left"
                      >
                        <span
                          className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: acc.color }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="truncate text-xs font-semibold text-foreground">
                              {acc.display_name}
                            </span>
                            {acc.unread_count > 0 && (
                              <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                                {acc.unread_count}
                              </span>
                            )}
                          </div>
                          <p className="truncate font-mono text-[11px] text-muted-foreground">
                            {acc.email_address}
                          </p>
                        </div>
                      </button>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-1 border-t border-border/60 pt-1.5">
                        <span className="text-[10px] text-muted-foreground">
                          {acc.auth_type === "password"
                            ? "IMAP/SMTP"
                            : acc.oauth_connected
                              ? "OAuth 已授权"
                              : "待 OAuth 授权"}
                        </span>
                        <div className="flex items-center gap-0.5">
                          {needsOAuth && (
                            <button
                              type="button"
                              onClick={() => launchOAuth(acc.id)}
                              className="inline-flex items-center gap-0.5 rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground"
                              title="前往服务商网页完成 OAuth 2.0 授权"
                            >
                              授权
                              <ExternalLink size={10} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => testAccountMutation.mutate(acc.id)}
                            disabled={testAccountMutation.isPending}
                            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                            title="测试连通性"
                          >
                            <PlugZap size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => syncMutation.mutate(acc.id)}
                            disabled={syncMutation.isPending}
                            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                            title="同步此邮箱"
                          >
                            <RefreshCw size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`确定移除邮箱 ${acc.email_address} 及其本地缓存？`)) {
                                deleteAccountMutation.mutate(acc.id);
                              }
                            }}
                            className="rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            title="移除账号"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>

                      {acc.last_error && (
                        <p className="mt-1.5 line-clamp-2 rounded-lg bg-destructive/10 px-2 py-1 text-[10px] text-destructive">
                          {acc.last_error}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>

        {/* 中栏：搜索栏 + 聚合邮件流 */}
        <Card className="flex flex-col overflow-hidden lg:col-span-4">
          <div className="border-b border-border/75 p-3">
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="跨全部邮箱搜索主题、发件人、正文…"
                className="h-9 pl-8 text-xs"
              />
              {searchText && (
                <button
                  type="button"
                  onClick={() => setSearchText("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-[680px] flex-1 divide-y divide-border/70 overflow-y-auto">
            {loadingMessages ? (
              <div className="flex items-center justify-center py-16 text-xs text-muted-foreground">
                <Loader2 size={16} className="mr-2 animate-spin" />
                加载邮件列表…
              </div>
            ) : !messages.length ? (
              <div className="px-5 py-16 text-center">
                <MailOpen size={28} className="mx-auto text-muted-foreground/50" />
                <p className="mt-2.5 text-sm font-medium text-foreground">当前视图暂无邮件</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {accounts.length
                    ? "点击右上角「同步全部」拉取各邮箱最新收件箱"
                    : "点击「接入邮箱」绑定 Gmail / QQ / 163 / Outlook 后即可统一收信"}
                </p>
              </div>
            ) : (
              messages.map((msg: MailMessageSummary) => {
                const active = msg.id === selectedId;
                return (
                  <div
                    key={msg.id}
                    onClick={() => setSelectedId(msg.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") setSelectedId(msg.id);
                    }}
                    className={cn(
                      "cursor-pointer px-3.5 py-3 transition-colors",
                      active
                        ? "bg-primary/8"
                        : "hover:bg-muted/50",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        {!msg.is_read && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-primary" title="未读" />
                        )}
                        <span
                          className={cn(
                            "truncate text-xs",
                            !msg.is_read ? "font-semibold text-foreground" : "font-medium text-muted-foreground",
                          )}
                        >
                          {msg.folder === "SENT" ? `发至: ${msg.recipients}` : msg.sender_name || msg.sender_email}
                        </span>
                      </div>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {formatDateTime(msg.received_at)}
                      </span>
                    </div>

                    <p
                      className={cn(
                        "mt-1 line-clamp-1 text-[13px]",
                        !msg.is_read ? "font-semibold text-foreground" : "font-medium text-foreground/90",
                      )}
                    >
                      {msg.subject}
                    </p>

                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {msg.snippet || "（无正文摘要）"}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-md border border-border/80 bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-foreground/85">
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: msg.account_color }}
                          />
                          {msg.account_name}
                        </span>
                        {msg.has_attachments && (
                          <Paperclip size={11} className="text-muted-foreground" aria-label="含附件" />
                        )}
                        {msg.has_ai_summary && (
                          <span className="inline-flex items-center gap-0.5 rounded-md bg-sky-500/12 px-1.5 py-0.5 text-[10px] font-medium text-sky-700 dark:text-sky-300">
                            <Sparkles size={10} />
                            AI 提炼
                          </span>
                        )}
                        {msg.linked_todo_id && (
                          <span className="rounded-md bg-amber-500/12 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                            待办 #{msg.linked_todo_id}
                          </span>
                        )}
                        {msg.linked_note_id && (
                          <span className="rounded-md bg-emerald-500/12 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                            笔记 #{msg.linked_note_id}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          patchMsgMutation.mutate({ id: msg.id, is_starred: !msg.is_starred });
                        }}
                        className={cn(
                          "rounded p-0.5 transition-colors",
                          msg.is_starred
                            ? "text-amber-500"
                            : "text-muted-foreground/50 hover:text-amber-500",
                        )}
                        title={msg.is_starred ? "取消星标" : "加星标"}
                      >
                        <Star size={13} fill={msg.is_starred ? "currentColor" : "none"} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        {/* 右栏：邮件阅读器 + AI 分拣 + 待办/笔记联动 */}
        <Card className="flex min-h-[560px] flex-col overflow-hidden lg:col-span-5">
          {!selectedId ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
                <Mail size={22} />
              </div>
              <p className="mt-3 text-sm font-semibold text-foreground">选择一封邮件查看全文</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                支持跨邮箱直接回复、AI 一键提炼核心结论与截止日期，以及一键转为待办或归档至 RAG 知识库。
              </p>
            </div>
          ) : loadingDetail || !activeMessage ? (
            <div className="flex flex-1 items-center justify-center py-20 text-xs text-muted-foreground">
              <Loader2 size={16} className="mr-2 animate-spin" />
              正在加载邮件正文…
            </div>
          ) : (
            <div className="flex flex-1 flex-col">
              {/* 阅读器头部与动作栏 */}
              <div className="space-y-3 border-b border-border/75 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline" className="gap-1.5 text-[11px]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: activeMessage.account_color }}
                      />
                      {activeMessage.account_name} · {activeMessage.account_email}
                    </Badge>
                    {activeMessage.linked_todo_id && (
                      <Link to="/admin/todos">
                        <Badge className="bg-amber-500/15 text-[11px] text-amber-700 hover:bg-amber-500/25 dark:text-amber-300">
                          已转待办 #{activeMessage.linked_todo_id}
                        </Badge>
                      </Link>
                    )}
                    {activeMessage.linked_note_id && (
                      <Link to="/admin/notes">
                        <Badge className="bg-emerald-500/15 text-[11px] text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300">
                          已归档笔记 #{activeMessage.linked_note_id}
                        </Badge>
                      </Link>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        patchMsgMutation.mutate({
                          id: activeMessage.id,
                          is_read: !activeMessage.is_read,
                        })
                      }
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                      title={activeMessage.is_read ? "标为未读" : "标为已读"}
                    >
                      <Mail size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        patchMsgMutation.mutate({
                          id: activeMessage.id,
                          is_starred: !activeMessage.is_starred,
                        })
                      }
                      className={cn(
                        "rounded-lg p-1.5 hover:bg-muted",
                        activeMessage.is_starred ? "text-amber-500" : "text-muted-foreground",
                      )}
                      title="切换星标"
                    >
                      <Star size={14} fill={activeMessage.is_starred ? "currentColor" : "none"} />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMsgMutation.mutate(activeMessage.id)}
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      title="删除本地缓存"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <h2 className="text-base font-bold leading-snug text-foreground">
                  {activeMessage.subject}
                </h2>

                <div className="space-y-0.5 text-xs text-muted-foreground">
                  <p>
                    <span className="font-medium text-foreground/85">发件人：</span>
                    {activeMessage.sender_name} &lt;{activeMessage.sender_email}&gt;
                  </p>
                  {activeMessage.recipients && (
                    <p className="truncate">
                      <span className="font-medium text-foreground/85">收件人：</span>
                      {activeMessage.recipients}
                    </p>
                  )}
                  <p>
                    <span className="font-medium text-foreground/85">时间：</span>
                    {formatDateTime(activeMessage.received_at)}
                  </p>
                </div>

                {/* 工作台闭环操作条 */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button size="sm" variant="outline" onClick={openReply} className="h-8 gap-1.5 text-xs">
                    <Reply size={13} />
                    回复
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={triageMutation.isPending}
                    onClick={() => triageMutation.mutate(activeMessage.id)}
                    className="h-8 gap-1.5 border-primary/30 bg-primary/5 text-xs text-primary hover:bg-primary/12"
                  >
                    {triageMutation.isPending ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Sparkles size={13} />
                    )}
                    AI 智能提炼
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={toTodoMutation.isPending}
                    onClick={() => toTodoMutation.mutate(activeMessage.id)}
                    className="h-8 gap-1.5 text-xs"
                  >
                    {toTodoMutation.isPending ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <ListTodo size={13} />
                    )}
                    一键转待办
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={toNoteMutation.isPending}
                    onClick={() => toNoteMutation.mutate(activeMessage.id)}
                    className="h-8 gap-1.5 text-xs"
                  >
                    {toNoteMutation.isPending ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <NotebookPen size={13} />
                    )}
                    转存 RAG 笔记
                  </Button>
                </div>
              </div>

              {/* AI 提炼卡片 */}
              {activeMessage.ai_summary && (
                <div className="mx-4 mt-3.5 rounded-2xl border border-primary/25 bg-primary/6 p-3.5">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <Sparkles size={13} />
                    <span>Kora AI 邮件提炼</span>
                  </div>
                  <div className="text-xs leading-relaxed text-foreground">
                    <MarkdownView content={activeMessage.ai_summary} />
                  </div>
                </div>
              )}

              {/* 附件元数据栏 */}
              {activeMessage.attachments.length > 0 && (
                <div className="mx-4 mt-3 flex flex-wrap items-center gap-1.5">
                  {activeMessage.attachments.map((att, idx) => (
                    <span
                      key={`${att.filename}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted/60 px-2.5 py-1 text-[11px] text-foreground"
                    >
                      <Paperclip size={12} className="text-primary" />
                      <span className="max-w-[180px] truncate font-medium">{att.filename}</span>
                      <span className="text-muted-foreground">({formatBytes(att.size_bytes)})</span>
                    </span>
                  ))}
                </div>
              )}

              {/* 纯文本 / HTML 切换与正文阅读区 */}
              <div className="flex flex-1 flex-col p-4">
                {activeMessage.body_html && (
                  <div className="mb-2.5 flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => setRenderMode("text")}
                      className={cn(
                        "rounded-lg px-2 py-1 text-[11px] font-medium",
                        renderMode === "text"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:text-foreground",
                      )}
                    >
                      纯文本
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenderMode("html")}
                      className={cn(
                        "rounded-lg px-2 py-1 text-[11px] font-medium",
                        renderMode === "html"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:text-foreground",
                      )}
                    >
                      富文本 HTML
                    </button>
                  </div>
                )}

                {renderMode === "html" && activeMessage.body_html ? (
                  <iframe
                    title="邮件 HTML 预览"
                    sandbox=""
                    srcDoc={buildSandboxedHtml(activeMessage.body_html)}
                    className="min-h-[360px] w-full flex-1 rounded-xl border border-border bg-white"
                  />
                ) : (
                  <div className="max-h-[480px] flex-1 overflow-y-auto whitespace-pre-wrap rounded-xl border border-border/65 bg-muted/30 p-3.5 text-[13px] leading-relaxed text-foreground">
                    {activeMessage.body_text || activeMessage.snippet || "（无正文内容）"}
                  </div>
                )}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* 弹窗 1：接入新邮箱（支持 Gmail / QQ / 网易 163 / 126 / Outlook / iCloud / 企业邮箱） */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-border/75 pb-3.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
                  CONNECT MAILBOX
                </p>
                <h2 className="text-lg font-bold text-foreground">接入外部邮箱账号</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-xl p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X size={18} />
              </button>
            </div>

            {/* 服务商一键预设卡片 */}
            <div className="mt-4">
              <label className="text-xs font-semibold text-foreground">1. 选择邮箱服务商</label>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {presets.map((p) => {
                  const selected = p.key === providerKey;
                  return (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => applyPreset(p)}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-all",
                        selected
                          ? "border-primary bg-primary/10 text-primary shadow-2xs"
                          : "border-border bg-background/70 text-foreground hover:border-primary/40",
                      )}
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="truncate">{p.short_label}</span>
                    </button>
                  );
                })}
              </div>

              {activePreset && (
                <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-primary/20 bg-primary/6 px-3 py-2.5 text-xs leading-relaxed text-foreground/90">
                  <ShieldCheck size={15} className="mt-0.5 shrink-0 text-primary" />
                  <span>{activePreset.guide}</span>
                </div>
              )}
            </div>

            <div className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">邮箱地址 *</label>
                  <Input
                    type="email"
                    required
                    value={emailAddr}
                    onChange={(e) => handleEmailInput(e.target.value)}
                    placeholder="例如 name@gmail.com / 123456@qq.com"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">显示名称（选填）</label>
                  <Input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={`默认：${activePreset?.short_label ?? "主力邮箱"}`}
                  />
                </div>
              </div>

              {/* 认证方式切换（当服务商同时支持密码/授权码与 OAuth 2.0） */}
              {activePreset && activePreset.supported_auth.length > 1 && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">2. 选择接入鉴权模式</label>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {activePreset.supported_auth.map((mode) => {
                      const label =
                        mode === "password"
                          ? "应用专用密码 / 客户端授权码 (IMAP/SMTP)"
                          : mode === "oauth_google"
                            ? "Google OAuth 2.0 网页授权 (Gmail API)"
                            : "Microsoft OAuth 2.0 网页授权 (Graph API)";
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setAuthType(mode)}
                          className={cn(
                            "flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors",
                            authType === mode
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border bg-background text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <KeyRound size={14} className="shrink-0" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {authType === "password" ? (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">
                    客户端授权码 / 应用专用密码 *
                  </label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="填入 16 位授权码或邮箱密码（Fernet 加密落库，绝不明文展示）"
                  />
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-border/80 bg-muted/35 p-3.5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-foreground">OAuth Client ID *</label>
                      <Input
                        value={oauthClientId}
                        onChange={(e) => setOauthClientId(e.target.value)}
                        placeholder={
                          authType === "oauth_google"
                            ? "xxxx.apps.googleusercontent.com"
                            : "Azure App (Client) ID"
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-foreground">
                        OAuth Client Secret（选填/Web 应用必填）
                      </label>
                      <Input
                        type="password"
                        value={oauthClientSecret}
                        onChange={(e) => setOauthClientSecret(e.target.value)}
                        placeholder="加密落库存储"
                      />
                    </div>
                  </div>

                  {authType === "oauth_microsoft" && (
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-foreground">
                        Microsoft Tenant ID（个人与企业通用填 common）
                      </label>
                      <Input
                        value={oauthTenantId}
                        onChange={(e) => setOauthTenantId(e.target.value)}
                        placeholder="common"
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      请在 Google Cloud / Azure 应用后台配置以下授权回调地址（Redirect URI）：
                    </label>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 truncate rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-[11px] text-foreground">
                        {oauthRedirectUri}
                      </code>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          navigator.clipboard?.writeText(oauthRedirectUri);
                          setCopiedRedirect(true);
                          setTimeout(() => setCopiedRedirect(false), 1800);
                        }}
                        className="h-8 gap-1 text-xs"
                      >
                        {copiedRedirect ? <Check size={12} /> : <Copy size={12} />}
                        {copiedRedirect ? "已复制" : "复制"}
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* 高级配置：IMAP/SMTP 主机端口与可选出站代理 */}
              <div className="rounded-xl border border-border/80">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  <span>高级网络配置（IMAP / SMTP 服务器端口、国内访问 Gmail 出站代理）</span>
                  {showAdvanced ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>

                {showAdvanced && (
                  <div className="space-y-3 border-t border-border/75 px-3.5 py-3">
                    {authType === "password" && (
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        <div className="col-span-2 space-y-1">
                          <label className="text-[11px] text-muted-foreground">IMAP 主机</label>
                          <Input
                            value={imapHost}
                            onChange={(e) => setImapHost(e.target.value)}
                            placeholder="imap.example.com"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] text-muted-foreground">IMAP 端口</label>
                          <Input
                            type="number"
                            value={imapPort}
                            onChange={(e) => setImapPort(Number(e.target.value))}
                          />
                        </div>
                        <div className="flex items-end pb-2">
                          <label className="flex items-center gap-1.5 text-xs">
                            <input
                              type="checkbox"
                              checked={imapSsl}
                              onChange={(e) => setImapSsl(e.target.checked)}
                            />
                            SSL/TLS
                          </label>
                        </div>

                        <div className="col-span-2 space-y-1">
                          <label className="text-[11px] text-muted-foreground">SMTP 主机</label>
                          <Input
                            value={smtpHost}
                            onChange={(e) => setSmtpHost(e.target.value)}
                            placeholder="smtp.example.com"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] text-muted-foreground">SMTP 端口</label>
                          <Input
                            type="number"
                            value={smtpPort}
                            onChange={(e) => setSmtpPort(Number(e.target.value))}
                          />
                        </div>
                        <div className="flex items-end pb-2">
                          <label className="flex items-center gap-1.5 text-xs">
                            <input
                              type="checkbox"
                              checked={smtpSsl}
                              onChange={(e) => setSmtpSsl(e.target.checked)}
                            />
                            SSL (465)
                          </label>
                        </div>
                      </div>
                    )}

                    <div className="space-y-1">
                      <label className="text-[11px] text-muted-foreground">
                        HTTP 出站代理（选填，国内云服务器访问 Google / Microsoft 建议填写）
                      </label>
                      <Input
                        value={proxyUrl}
                        onChange={(e) => setProxyUrl(e.target.value)}
                        placeholder="例如 http://127.0.0.1:7890"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-border/75 pt-4">
              <Button variant="outline" onClick={() => setShowAddModal(false)}>
                取消
              </Button>
              {authType === "password" ? (
                <Button
                  disabled={
                    createAccountMutation.isPending || !emailAddr.trim() || !password.trim()
                  }
                  onClick={() => createAccountMutation.mutate(false)}
                  className="gap-1.5"
                >
                  {createAccountMutation.isPending && <Loader2 size={14} className="animate-spin" />}
                  保存并接入邮箱
                </Button>
              ) : (
                <>
                  <Button
                    variant="outline"
                    disabled={
                      createAccountMutation.isPending ||
                      !emailAddr.trim() ||
                      !oauthClientId.trim()
                    }
                    onClick={() => createAccountMutation.mutate(false)}
                  >
                    仅保存配置
                  </Button>
                  <Button
                    disabled={
                      createAccountMutation.isPending ||
                      !emailAddr.trim() ||
                      !oauthClientId.trim()
                    }
                    onClick={() => createAccountMutation.mutate(true)}
                    className="gap-1.5"
                  >
                    {createAccountMutation.isPending ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <ExternalLink size={14} />
                    )}
                    保存并前往网页授权
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 弹窗 2：写新邮件 / 跨账号回复 */}
      {showComposeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleComposeSubmit}
            className="w-full max-w-xl rounded-2xl border border-border bg-card p-6 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-border/75 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
                  {replyToId ? "REPLY MESSAGE" : "COMPOSE MAIL"}
                </p>
                <h2 className="text-lg font-bold text-foreground">
                  {replyToId ? "回复邮件" : "撰写新邮件"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowComposeModal(false)}
                className="rounded-xl p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">发件账号</label>
                <select
                  value={composeAccountId}
                  onChange={(e) => setComposeAccountId(Number(e.target.value))}
                  className="h-9 w-full rounded-xl border border-input bg-background px-3 text-xs text-foreground outline-none focus:border-primary"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.display_name} ({acc.email_address})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">收件人 (To) *</label>
                  <Input
                    required
                    value={composeTo}
                    onChange={(e) => setComposeTo(e.target.value)}
                    placeholder="多个邮箱用逗号分隔"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">抄送 (Cc)</label>
                  <Input
                    value={composeCc}
                    onChange={(e) => setComposeCc(e.target.value)}
                    placeholder="选填"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">主题</label>
                <Input
                  required
                  value={composeSubject}
                  onChange={(e) => setComposeSubject(e.target.value)}
                  placeholder="邮件主题"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">正文</label>
                <Textarea
                  required
                  rows={8}
                  value={composeBody}
                  onChange={(e) => setComposeBody(e.target.value)}
                  placeholder="输入邮件内容…"
                  className="text-xs leading-relaxed"
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2 border-t border-border/75 pt-4">
              <Button type="button" variant="outline" onClick={() => setShowComposeModal(false)}>
                取消
              </Button>
              <Button
                type="submit"
                disabled={sendMutation.isPending || !composeTo.trim() || !composeBody.trim()}
                className="gap-1.5"
              >
                {sendMutation.isPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Send size={14} />
                )}
                立即发送
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
