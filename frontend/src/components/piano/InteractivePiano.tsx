import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Music, Pause, Play } from "lucide-react";

import { noteFreq, playPianoNote } from "@/lib/audio";
import { cn } from "@/lib/utils";

/** midi 编号：C4=60 */
interface KeyDef {
  midi: number;
  label: string; // 显示给用户的按键提示
  black: boolean;
  /** 黑键：位于第几个白键之后（0 表示在 C 和 D 之间） */
  afterWhite?: number;
}

const WHITE_NOTES = [
  { midi: 60, name: "C4" }, { midi: 62, name: "D4" }, { midi: 64, name: "E4" },
  { midi: 65, name: "F4" }, { midi: 67, name: "G4" }, { midi: 69, name: "A4" },
  { midi: 71, name: "B4" },
  { midi: 72, name: "C5" }, { midi: 74, name: "D5" }, { midi: 76, name: "E5" },
  { midi: 77, name: "F5" }, { midi: 79, name: "G5" }, { midi: 81, name: "A5" },
  { midi: 83, name: "B5" },
];

/** 黑键定义：位于第几个白键之后；kb 为键盘映射（高音区两个黑键无映射，仅可点击） */
const BLACK_DEFS: Array<{ after: number; midi: number; kb?: string }> = [
  { after: 0, midi: 61, kb: "W" }, { after: 1, midi: 63, kb: "E" },
  { after: 3, midi: 66, kb: "T" }, { after: 4, midi: 68, kb: "Y" }, { after: 5, midi: 70, kb: "U" },
  { after: 7, midi: 73, kb: "O" }, { after: 8, midi: 75, kb: "P" },
  { after: 10, midi: 78 }, { after: 11, midi: 80 },
];

/** 白键的键盘映射（B5 无映射，仅可点击） */
const WHITE_KB = ["A", "S", "D", "F", "G", "H", "J", "K", "L", ";", "'", "\\", "/"];

/** 小星星（公版旋律）：[midi, 拍数] */
const MELODY: Array<[number, number]> = [
  [60, 1], [60, 1], [67, 1], [67, 1], [69, 1], [69, 1], [67, 2],
  [65, 1], [65, 1], [64, 1], [64, 1], [62, 1], [62, 1], [60, 2],
  [67, 1], [67, 1], [65, 1], [65, 1], [64, 1], [64, 1], [62, 2],
  [67, 1], [67, 1], [65, 1], [65, 1], [64, 1], [64, 1], [62, 2],
  [60, 1], [60, 1], [67, 1], [67, 1], [69, 1], [69, 1], [67, 2],
  [65, 1], [65, 1], [64, 1], [64, 1], [62, 1], [62, 1], [60, 2],
];

const BEAT = 420; // 一拍毫秒数

export function InteractivePiano() {
  const [pressed, setPressed] = useState<Set<number>>(new Set());
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const stopFlag = useRef(false);
  const pressedTimer = useRef<Map<number, number>>(new Map());

  const press = useCallback((midi: number) => {
    void playPianoNote(noteFreq(midi)).then((played) => setAudioBlocked(!played));
    setPressed((prev) => new Set(prev).add(midi));
    window.clearTimeout(pressedTimer.current.get(midi));
    pressedTimer.current.set(
      midi,
      window.setTimeout(() => {
        setPressed((prev) => {
          const next = new Set(prev);
          next.delete(midi);
          return next;
        });
      }, 260),
    );
  }, []);

  // 离开页面时停止自动演奏，避免后台还在“弹”
  useEffect(() => {
    return () => {
      stopFlag.current = true;
    };
  }, []);

  // 电脑键盘弹奏：白键 A~/，黑键 W E T Y U O P
  useEffect(() => {
    const kbMap = new Map<string, number>();
    WHITE_NOTES.forEach((n, i) => {
      const kb = WHITE_KB[i];
      if (kb) kbMap.set(kb.toLowerCase(), n.midi);
    });
    BLACK_DEFS.forEach((d) => {
      if (d.kb) kbMap.set(d.kb.toLowerCase(), d.midi);
    });

    const onDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT") return;
      const midi = kbMap.get(e.key.toLowerCase());
      if (midi !== undefined) {
        e.preventDefault();
        press(midi);
      }
    };
    window.addEventListener("keydown", onDown);
    return () => window.removeEventListener("keydown", onDown);
  }, [press]);

  // 自动演奏
  const toggleAuto = async () => {
    if (autoPlaying) {
      stopFlag.current = true;
      return;
    }
    stopFlag.current = false;
    setAutoPlaying(true);
    const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
    for (const [midi, beats] of MELODY) {
      if (stopFlag.current) break;
      press(midi);
      await delay(beats * BEAT - 130);
      if (stopFlag.current) break;
      await delay(130);
    }
    setAutoPlaying(false);
  };

  const blackKeys: KeyDef[] = BLACK_DEFS.map((d) => ({
    midi: d.midi,
    label: d.kb ?? "",
    black: true,
    afterWhite: d.after,
  }));

  return (
    <div className="w-full">
      {/* 琴体 */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ type: "spring", stiffness: 70, damping: 15 }}
        className="piano relative mx-auto max-w-3xl"
      >
        {/* 顶盖红毡 */}
        <div className="rounded-t-2xl bg-gradient-to-r from-primary via-jade to-primary px-5 py-1.5 text-center text-xs font-medium tracking-widest text-primary-foreground">
          XIAOYU · CELESTA
        </div>

        <div className="rounded-b-2xl bg-gradient-to-b from-secondary to-accent p-3 pb-5 shadow-[var(--piano-shadow)] sm:p-4 sm:pb-6">
          <div className="relative flex h-36 gap-[3px] select-none sm:h-44 sm:gap-[4px]">
            {/* 白键 */}
            {WHITE_NOTES.map((note, i) => (
              <motion.button
                key={note.midi}
                aria-label={`琴键 ${note.name}`}
                onPointerDown={() => press(note.midi)}
                whileTap={{ y: 2 }}
                data-pressed={pressed.has(note.midi)}
                className={cn(
                  "piano-key piano-key-white relative flex-1 cursor-pointer transition-colors duration-100",
                )}
              >
                <span className="piano-key-label absolute inset-x-0 bottom-2 text-center text-[10px] font-medium sm:text-xs">
                  {WHITE_KB[i]}
                </span>
              </motion.button>
            ))}

            {/* 黑键（绝对定位覆盖在白键缝隙上） */}
            {blackKeys.map((key) => (
              <motion.button
                key={key.midi}
                aria-label={`黑键 ${key.midi}`}
                onPointerDown={() => press(key.midi)}
                whileTap={{ y: 2 }}
                data-pressed={pressed.has(key.midi)}
                style={{ left: `calc(${((key.afterWhite ?? 0) + 1) / 14 * 100}% - min(2.2%, 14px))` }}
                className="piano-key piano-key-black absolute top-0 z-10 h-[58%] w-[4.4%] max-w-8 cursor-pointer transition-colors duration-100"
              >
                <span className="piano-key-label absolute inset-x-0 bottom-1.5 text-center text-[9px] font-semibold text-white/40 sm:text-[10px]">
                  {key.label}
                </span>
              </motion.button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* 控制条 */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <motion.button
          onClick={() => void toggleAuto()}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          className={cn(
            "inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium shadow-md",
            autoPlaying
              ? "bg-apricot text-white shadow-apricot/40"
              : "bg-primary text-primary-foreground shadow-primary/30",
          )}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={autoPlaying ? "pause" : "play"}
              initial={{ scale: 0.4, opacity: 0, rotate: -30 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              exit={{ scale: 0.4, opacity: 0, rotate: 30 }}
              transition={{ duration: 0.18 }}
              className="inline-flex"
            >
              {autoPlaying ? <Pause size={16} /> : <Play size={16} />}
            </motion.span>
          </AnimatePresence>
          {autoPlaying ? "停止演奏" : "听一首《小星星》"}
        </motion.button>
        <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Music size={13} className="text-jade" />
          点击琴键或用键盘弹奏 · 白键 A—/ · 黑键 W E T Y U
        </p>
      </div>

      {audioBlocked && (
        <p className="mt-3 text-center text-xs text-warning">
          🔇 没听到声音？浏览器可能拦下了音频——请再按一次任意琴键；
          仍无声请检查系统音量，或用系统浏览器直接打开 emoxy.cn（内嵌预览面板可能不播放声音）
        </p>
      )}
    </div>
  );
}
