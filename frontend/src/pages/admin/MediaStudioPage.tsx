import { useState, type ChangeEvent, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Download,
  Film,
  Image as ImageIcon,
  Loader2,
  Music,
  Scissors,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";

import { PageHeader } from "@/components/ui/page-header";
import { api, errMessage, withAuthToken } from "@/lib/api";
import { cn } from "@/lib/utils";

interface MediaJob {
  id: number;
  kind: string;
  title: string;
  prompt: string;
  params: Record<string, unknown>;
  status: string;
  output_url: string;
  log_text: string;
  created_at: string;
}

interface MediaCapabilities {
  ffmpeg_available: boolean;
  ffmpeg_path: string;
  ai_configured: boolean;
  uploads: Array<{ name: string; size: number; url: string }>;
}

export function MediaStudioPage() {
  const qc = useQueryClient();
  const [mode, setMode] = useState<"image" | "video">("image");
  const [error, setError] = useState("");

  // 文生图表单
  const [prompt, setPrompt] = useState("");
  const [size, setSize] = useState("1024x1024");
  const [model, setModel] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [customBaseUrl, setCustomBaseUrl] = useState("");
  const [customApiKey, setCustomApiKey] = useState("");

  // 视频剪辑表单
  const [sourceFile, setSourceFile] = useState("");
  const [operation, setOperation] = useState<"trim" | "speed" | "to_gif" | "extract_audio">("trim");
  const [startSec, setStartSec] = useState(0);
  const [durationSec, setDurationSec] = useState(10);
  const [speed, setSpeed] = useState(1.5);
  const [uploading, setUploading] = useState(false);

  const { data: caps } = useQuery({
    queryKey: ["media-caps"],
    queryFn: async () => (await api.get<MediaCapabilities>("/media/capabilities")).data,
  });

  const { data: jobs = [] } = useQuery({
    queryKey: ["media-jobs"],
    queryFn: async () => (await api.get<MediaJob[]>("/media/jobs")).data,
  });

  const genImage = useMutation({
    mutationFn: () =>
      api.post<MediaJob>("/media/images/generate", {
        prompt: prompt.trim(),
        size,
        model: model.trim(),
        base_url: customBaseUrl.trim(),
        api_key: customApiKey.trim(),
      }),
    onSuccess: () => {
      setError("");
      setPrompt("");
      qc.invalidateQueries({ queryKey: ["media-jobs"] });
    },
    onError: (e) => setError(errMessage(e)),
  });

  const editVideo = useMutation({
    mutationFn: () =>
      api.post<MediaJob>("/media/videos/edit", {
        source_file: sourceFile,
        operation,
        start_sec: startSec,
        duration_sec: durationSec,
        speed,
      }),
    onSuccess: () => {
      setError("");
      qc.invalidateQueries({ queryKey: ["media-jobs"] });
    },
    onError: (e) => setError(errMessage(e)),
  });

  const deleteJob = useMutation({
    mutationFn: (id: number) => api.delete(`/media/jobs/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["media-jobs"] }),
  });

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const resp = await api.post<{ name: string }>(
        `/media/videos/upload?filename=${encodeURIComponent(file.name)}`,
        file,
        { headers: { "Content-Type": "application/octet-stream" } },
      );
      setSourceFile(resp.data.name);
      qc.invalidateQueries({ queryKey: ["media-caps"] });
    } catch (err) {
      setError(errMessage(err));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const onGenSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    genImage.mutate();
  };

  const onVideoSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!sourceFile) {
      setError("请先上传或选择一个视频素材");
      return;
    }
    editVideo.mutate();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="STUDIO · MULTIMODAL"
        title="创作画室"
        description="对接 OpenAI 兼容生图模型（Flux / DALL·E / CogView）与 FFmpeg 自动化视频裁剪、变速、转 GIF、提取音频。"
        icon={Film}
        actions={
          <div className="inline-flex rounded-xl border border-border bg-card p-1">
            <button
              type="button"
              onClick={() => {
                setMode("image");
                setError("");
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                mode === "image"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <ImageIcon size={13} />
              AI 文生图
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("video");
                setError("");
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                mode === "video"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Film size={13} />
              FFmpeg 剪辑
            </button>
          </div>
        }
      />

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive">
          {error}
        </div>
      )}

      {/* ---------- 模式 1: 文生图 ---------- */}
      {mode === "image" && (
        <form onSubmit={onGenSubmit} className="space-y-4 rounded-2xl border border-border bg-card p-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
              画面描述提示词（Prompt）
            </label>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="例如：极简赛博玻璃质感个人工作台，深空靛蓝微光，电影级光影，8k 超高清…"
              required
              className="w-full resize-none rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={size}
              onChange={(e) => setSize(e.target.value)}
              className="rounded-xl border border-input bg-background px-3 py-2 text-xs outline-none"
            >
              <option value="1024x1024">1024 × 1024 (1:1)</option>
              <option value="1280x720">1280 × 720 (16:9)</option>
              <option value="720x1280">720 × 1280 (9:16)</option>
            </select>
            <input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="模型名（留空自动：cogview-3-flash / dall-e-3）"
              className="min-w-[240px] flex-1 rounded-xl border border-input bg-background px-3 py-2 text-xs outline-none focus:border-primary"
            />
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              {showAdvanced ? "收起独立密钥" : "配置独立生图接口"}
            </button>
            <button
              type="submit"
              disabled={genImage.isPending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow-sm shadow-primary/20 disabled:opacity-50"
            >
              {genImage.isPending ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              立即生图
            </button>
          </div>

          {showAdvanced && (
            <div className="grid gap-3 border-t border-border pt-3 sm:grid-cols-2">
              <input
                value={customBaseUrl}
                onChange={(e) => setCustomBaseUrl(e.target.value)}
                placeholder="独立生图 Base URL（例如 https://api.siliconflow.cn/v1）"
                className="rounded-xl border border-input bg-background px-3 py-2 text-xs outline-none"
              />
              <input
                type="password"
                value={customApiKey}
                onChange={(e) => setCustomApiKey(e.target.value)}
                placeholder="独立生图 API Key（留空则复用系统 AI 密钥）"
                className="rounded-xl border border-input bg-background px-3 py-2 text-xs outline-none"
              />
            </div>
          )}
        </form>
      )}

      {/* ---------- 模式 2: FFmpeg 视频剪辑 ---------- */}
      {mode === "video" && (
        <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  caps?.ffmpeg_available ? "bg-emerald-500" : "bg-amber-500",
                )}
              />
              <span className="font-medium">
                {caps?.ffmpeg_available ? "FFmpeg 引擎就绪" : "当前环境未检测到 FFmpeg（安装后自动启用）"}
              </span>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-medium hover:border-primary/40">
              {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              {uploading ? "上传中…" : "上传本地视频素材"}
              <input type="file" accept="video/*" onChange={handleUpload} className="hidden" />
            </label>
          </div>

          <form onSubmit={onVideoSubmit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-muted-foreground">选择视频素材</label>
              <select
                value={sourceFile}
                onChange={(e) => setSourceFile(e.target.value)}
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs outline-none"
              >
                <option value="">-- 请选择已上传的视频 --</option>
                {(caps?.uploads ?? []).map((u) => (
                  <option key={u.name} value={u.name}>
                    {u.name} ({(u.size / 1024 / 1024).toFixed(1)} MB)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-muted-foreground">剪辑动作</label>
              <select
                value={operation}
                onChange={(e) =>
                  setOperation(e.target.value as "trim" | "speed" | "to_gif" | "extract_audio")
                }
                className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs outline-none"
              >
                <option value="trim">✂️ 精准时间裁剪</option>
                <option value="speed">⚡ 视频变速</option>
                <option value="to_gif">🎞️ 导出高清 GIF</option>
                <option value="extract_audio">🎵 提取纯音频 MP3</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={editVideo.isPending || !sourceFile}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50"
              >
                {editVideo.isPending ? <Loader2 size={14} className="animate-spin" /> : <Scissors size={14} />}
                开始剪辑成片
              </button>
            </div>

            {(operation === "trim" || operation === "to_gif") && (
              <>
                <div>
                  <label className="mb-1 block text-xs text-muted-foreground">起始时间（秒）</label>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={startSec}
                    onChange={(e) => setStartSec(Number(e.target.value))}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-muted-foreground">截取时长（秒）</label>
                  <input
                    type="number"
                    min={1}
                    max={600}
                    step={0.5}
                    value={durationSec}
                    onChange={(e) => setDurationSec(Number(e.target.value))}
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs"
                  />
                </div>
              </>
            )}

            {operation === "speed" && (
              <div>
                <label className="mb-1 block text-xs text-muted-foreground">倍速（0.5x ~ 2.0x）</label>
                <input
                  type="number"
                  min={0.5}
                  max={2.0}
                  step={0.25}
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs"
                />
              </div>
            )}
          </form>
        </div>
      )}

      {/* ---------- 历史作品画廊 ---------- */}
      <div>
        <h2 className="mb-3 text-sm font-semibold text-muted-foreground">
          历史生成与成片记录 ({jobs.length})
        </h2>
        {jobs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border py-12 text-center text-xs text-muted-foreground">
            还没有生成记录，试着输入提示词画一张图，或上传一段视频剪辑吧。
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="overflow-hidden rounded-2xl border border-border bg-card flex flex-col"
              >
                <div className="relative flex h-48 items-center justify-center bg-muted/50">
                  {job.status === "done" && job.output_url ? (
                    job.kind === "image" || job.kind === "video_gif" ? (
                      <img
                        src={withAuthToken(job.output_url)}
                        alt={job.title}
                        className="h-full w-full object-cover"
                      />
                    ) : job.kind === "video_audio" ? (
                      <div className="flex flex-col items-center gap-3 p-4 w-full">
                        <Music size={28} className="text-primary" />
                        <audio controls src={withAuthToken(job.output_url)} className="w-full" />
                      </div>
                    ) : (
                      <video
                        controls
                        src={withAuthToken(job.output_url)}
                        className="h-full w-full object-contain bg-black"
                      />
                    )
                  ) : (
                    <div className="p-4 text-center text-xs text-destructive">
                      {job.log_text || "执行失败"}
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-3.5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-medium uppercase">
                        {job.kind}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {job.created_at.slice(0, 16).replace("T", " ")}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs font-medium">{job.title}</p>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5">
                    {job.output_url ? (
                      <a
                        href={withAuthToken(job.output_url)}
                        download
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        <Download size={13} />
                        下载成品
                      </a>
                    ) : (
                      <span className="text-[11px] text-destructive">失败</span>
                    )}
                    <button
                      onClick={() => deleteJob.mutate(job.id)}
                      className="text-muted-foreground hover:text-destructive"
                      title="删除记录"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
