import path from "node:path";
import fs from "node:fs";

import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";

/**
 * 开发期皮肤导入端点：/skin-importer 页面把用户提供的图
 * POST 到 /__skin-import，直接落盘到 custom 皮肤目录。
 * 仅 dev server 生效，不影响构建产物。
 */
function skinImportPlugin(): Plugin {
  return {
    name: "skin-importer",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/__skin-import", (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.end("POST only");
          return;
        }
        let body = "";
        req.on("data", (chunk) => (body += chunk));
        req.on("end", () => {
          try {
            const { id, stage, dataUrl } = JSON.parse(body) as {
              id?: string;
              stage?: number;
              dataUrl?: string;
            };
            const st = Number(stage);
            if (!id || !/^[a-z0-9]+$/.test(id) || !(st >= 0 && st <= 3) || !dataUrl) {
              res.statusCode = 400;
              res.end("bad payload");
              return;
            }
            const m = /^data:image\/(png|webp|jpeg);base64,(.+)$/.exec(dataUrl);
            if (!m) {
              res.statusCode = 400;
              res.end("bad image");
              return;
            }
            const ext = m[1] === "jpeg" ? "jpg" : m[1];
            const dir = path.resolve(import.meta.dirname, "src/assets/blindbag/custom");
            fs.mkdirSync(dir, { recursive: true });
            // 统一落成 png 文件名（内容若为 webp/jpg 也没关系，img 标签照常显示）
            fs.writeFileSync(path.join(dir, `${id}-${st}.${ext === "png" ? "png" : ext}`), Buffer.from(m[2], "base64"));
            res.setHeader("content-type", "application/json");
            res.end(JSON.stringify({ ok: true }));
            // 让 vite 感知新文件（新文件首次导入时刷新 glob）
            server.ws.send({ type: "full-reload" });
          } catch (err) {
            res.statusCode = 500;
            res.end(String(err));
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), skinImportPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    allowedHosts: true,
    proxy: {
      // 开发模式把 API 转发给本地 FastAPI
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
});
