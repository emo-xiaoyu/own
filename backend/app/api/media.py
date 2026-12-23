import asyncio
import base64
import json
import shutil
import uuid
from datetime import datetime
from pathlib import Path

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, get_current_user_media, get_db
from app.models.media_job import MediaJob
from app.services import runtime_config

router = APIRouter(prefix="/media", tags=["media"])

MEDIA_ROOT = Path(__file__).resolve().parents[2] / "storage" / "media"
UPLOAD_DIR = MEDIA_ROOT / "uploads"
OUTPUT_DIR = MEDIA_ROOT / "outputs"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


class MediaJobOut(BaseModel):
    id: int
    kind: str
    title: str
    prompt: str
    params: dict
    status: str
    output_url: str
    log_text: str
    created_at: datetime


class ImageGenerateIn(BaseModel):
    prompt: str = Field(min_length=1, max_length=2000)
    size: str = "1024x1024"
    model: str = ""  # 留空默认 cogview-3-plus / dall-e-3 / black-forest-labs/FLUX.1-schnell
    base_url: str = ""  # 可覆盖单独生图接口地址
    api_key: str = ""  # 可覆盖单独生图 Key


class VideoEditIn(BaseModel):
    source_file: str = Field(min_length=1, max_length=300)  # uploads 目录下的文件名
    operation: str = Field(pattern="^(trim|speed|to_gif|extract_audio)$")
    title: str = ""
    start_sec: float = Field(default=0.0, ge=0)
    duration_sec: float = Field(default=10.0, gt=0, le=600)
    speed: float = Field(default=1.5, ge=0.5, le=2.0)
    fps: int = Field(default=12, ge=5, le=30)
    width: int = Field(default=480, ge=160, le=1280)


def _to_out(row: MediaJob) -> MediaJobOut:
    try:
        params = json.loads(row.params_json or "{}")
    except json.JSONDecodeError:
        params = {}
    return MediaJobOut(
        id=row.id,
        kind=row.kind,
        title=row.title,
        prompt=row.prompt,
        params=params,
        status=row.status,
        output_url=row.output_url,
        log_text=row.log_text,
        created_at=row.created_at,
    )


def _safe_name(name: str) -> str:
    clean = Path(name).name
    if not clean or "/" in clean or "\\" in clean or ".." in clean:
        raise HTTPException(status_code=400, detail="非法文件名")
    return clean


@router.get("/capabilities")
async def media_capabilities(_user=Depends(get_current_user)):
    ffmpeg_bin = shutil.which("ffmpeg")
    uploads = sorted(
        [
            {"name": p.name, "size": p.stat().st_size, "url": f"/api/media/files/uploads/{p.name}"}
            for p in UPLOAD_DIR.iterdir()
            if p.is_file()
        ],
        key=lambda x: x["name"],
        reverse=True,
    )
    return {
        "ffmpeg_available": bool(ffmpeg_bin),
        "ffmpeg_path": ffmpeg_bin or "",
        "ai_configured": runtime_config.chat_configured(),
        "uploads": uploads[:30],
    }


@router.get("/jobs", response_model=list[MediaJobOut])
async def list_jobs(
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    rows = (await db.scalars(select(MediaJob).order_by(MediaJob.created_at.desc()).limit(50))).all()
    return [_to_out(r) for r in rows]


@router.delete("/jobs/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_job(
    job_id: int,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    row = await db.get(MediaJob, job_id)
    if not row:
        raise HTTPException(status_code=404, detail="任务不存在")
    await db.delete(row)
    await db.commit()


@router.get("/files/{bucket}/{filename}")
async def serve_media_file(
    bucket: str,
    filename: str,
    _user=Depends(get_current_user_media),
):
    if bucket not in ("uploads", "outputs"):
        raise HTTPException(status_code=404, detail="目录不存在")
    safe = _safe_name(filename)
    base_dir = UPLOAD_DIR if bucket == "uploads" else OUTPUT_DIR
    target = base_dir / safe
    if not target.is_file():
        raise HTTPException(status_code=404, detail="文件不存在")
    return FileResponse(target)


@router.post("/images/generate", response_model=MediaJobOut, status_code=status.HTTP_201_CREATED)
async def generate_image(
    body: ImageGenerateIn,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    cfg = runtime_config.chat()
    api_key = body.api_key.strip() or cfg.api_key
    base_url = (body.base_url.strip() or cfg.base_url or "https://api.openai.com/v1").rstrip("/")
    model = body.model.strip() or ("cogview-3-flash" if "bigmodel" in base_url else "dall-e-3")

    if not api_key:
        raise HTTPException(
            status_code=400,
            detail="未配置生图 API Key，请在「系统与 Bot」配置通用 AI 密钥，或在高级选项中填入专属生图 Key。",
        )

    endpoint = f"{base_url}/images/generations" if not base_url.endswith("/images/generations") else base_url
    filename = f"img_{uuid.uuid4().hex[:10]}.png"
    out_path = OUTPUT_DIR / filename

    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            resp = await client.post(
                endpoint,
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json={"model": model, "prompt": body.prompt, "size": body.size, "n": 1},
            )
            resp.raise_for_status()
            payload = resp.json()

        data_list = payload.get("data") or payload.get("images") or []
        if not data_list:
            raise RuntimeError(f"生图接口未返回图片数据：{str(payload)[:240]}")

        first = data_list[0]
        if isinstance(first, dict) and first.get("b64_json"):
            out_path.write_bytes(base64.b64decode(first["b64_json"]))
        elif isinstance(first, dict) and first.get("url"):
            async with httpx.AsyncClient(timeout=60.0, follow_redirects=True) as dl:
                img_resp = await dl.get(first["url"])
                img_resp.raise_for_status()
                out_path.write_bytes(img_resp.content)
        else:
            raise RuntimeError("无法识别的图片响应格式")

        job = MediaJob(
            kind="image",
            title=body.prompt[:60],
            prompt=body.prompt,
            params_json=json.dumps({"model": model, "size": body.size}, ensure_ascii=False),
            status="done",
            output_url=f"/api/media/files/outputs/{filename}",
            log_text=f"模型 {model} 生成成功 ({body.size})",
        )
    except Exception as e:
        job = MediaJob(
            kind="image",
            title=body.prompt[:60],
            prompt=body.prompt,
            params_json=json.dumps({"model": model, "size": body.size}, ensure_ascii=False),
            status="failed",
            output_url="",
            log_text=f"生图失败：{e}",
        )

    db.add(job)
    await db.commit()
    await db.refresh(job)
    return _to_out(job)


@router.post("/videos/upload")
async def upload_video(
    request: Request,
    filename: str = Query(default="clip.mp4", max_length=200),
    _user=Depends(get_current_user),
):
    ext = Path(filename or "clip.mp4").suffix.lower()
    if ext not in (".mp4", ".mov", ".webm", ".mkv", ".avi", ".m4v"):
        raise HTTPException(status_code=400, detail="仅支持 mp4 / mov / webm / mkv / avi 视频格式")
    safe_name = f"clip_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:6]}{ext}"
    dest = UPLOAD_DIR / safe_name
    content = await request.body()
    if not content:
        raise HTTPException(status_code=400, detail="上传文件为空")
    if len(content) > 120 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="单文件最大支持 120MB")
    dest.write_bytes(content)
    return {
        "name": safe_name,
        "size": len(content),
        "url": f"/api/media/files/uploads/{safe_name}",
    }


@router.post("/videos/edit", response_model=MediaJobOut, status_code=status.HTTP_201_CREATED)
async def edit_video(
    body: VideoEditIn,
    db: AsyncSession = Depends(get_db),
    _user=Depends(get_current_user),
):
    ffmpeg_bin = shutil.which("ffmpeg")
    if not ffmpeg_bin:
        raise HTTPException(
            status_code=503,
            detail="当前运行环境未安装 FFmpeg。请安装 ffmpeg 并加入 PATH 后即可执行视频剪辑。",
        )

    src_name = _safe_name(body.source_file)
    src_path = UPLOAD_DIR / src_name
    if not src_path.is_file():
        raise HTTPException(status_code=404, detail="找不到上传的源视频文件")

    uid = uuid.uuid4().hex[:8]
    if body.operation == "trim":
        out_name = f"trim_{uid}.mp4"
        out_path = OUTPUT_DIR / out_name
        cmd = [
            ffmpeg_bin, "-y",
            "-ss", str(body.start_sec),
            "-i", str(src_path),
            "-t", str(body.duration_sec),
            "-c:v", "libx264", "-preset", "veryfast", "-c:a", "aac",
            str(out_path),
        ]
        kind = "video_trim"
        default_title = f"精准裁剪 {body.start_sec}s ~ {body.start_sec + body.duration_sec}s"
    elif body.operation == "speed":
        out_name = f"speed_{uid}.mp4"
        out_path = OUTPUT_DIR / out_name
        pts = round(1.0 / body.speed, 4)
        cmd = [
            ffmpeg_bin, "-y",
            "-i", str(src_path),
            "-filter:v", f"setpts={pts}*PTS",
            "-filter:a", f"atempo={body.speed}",
            "-c:v", "libx264", "-preset", "veryfast", "-c:a", "aac",
            str(out_path),
        ]
        kind = "video_speed"
        default_title = f"{body.speed}x 变速成片"
    elif body.operation == "to_gif":
        out_name = f"gif_{uid}.gif"
        out_path = OUTPUT_DIR / out_name
        cmd = [
            ffmpeg_bin, "-y",
            "-ss", str(body.start_sec),
            "-t", str(min(body.duration_sec, 15.0)),
            "-i", str(src_path),
            "-vf", f"fps={body.fps},scale={body.width}:-1:flags=lanczos",
            str(out_path),
        ]
        kind = "video_gif"
        default_title = f"导出动图 GIF ({body.width}px / {body.fps}fps)"
    else:  # extract_audio
        out_name = f"audio_{uid}.mp3"
        out_path = OUTPUT_DIR / out_name
        cmd = [
            ffmpeg_bin, "-y",
            "-i", str(src_path),
            "-vn", "-acodec", "libmp3lame", "-q:a", "3",
            str(out_path),
        ]
        kind = "video_audio"
        default_title = "提取音频 MP3"

    proc = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    _, stderr = await asyncio.wait_for(proc.communicate(), timeout=180)
    log_tail = stderr.decode("utf-8", errors="replace")[-1200:]

    ok = proc.returncode == 0 and out_path.is_file()
    job = MediaJob(
        kind=kind,
        title=body.title.strip() or default_title,
        prompt=f"source={src_name} op={body.operation}",
        params_json=json.dumps(body.model_dump(), ensure_ascii=False),
        status="done" if ok else "failed",
        output_url=f"/api/media/files/outputs/{out_name}" if ok else "",
        log_text=log_tail,
    )
    db.add(job)
    await db.commit()
    await db.refresh(job)
    return _to_out(job)
