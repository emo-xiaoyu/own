/**
 * 极简钢琴音色合成（Web Audio API）：
 * 三角波主体 + 正弦八度泛音 + 指数衰减包络，柔和不刺耳。
 * 无需任何音频资源文件。
 *
 * 浏览器 autoplay 策略：AudioContext 必须在用户手势（点击/按键）中创建和恢复，
 * 且首次 resume() 是异步的——所以 playPianoNote 会等到上下文真正 running
 * 之后再排程音符，否则首次点击的音符会被静默丢弃。
 */

let ctx: AudioContext | null = null;

function createContext(): AudioContext {
  const AC =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  return new AC();
}

/**
 * 取得 AudioContext 并尝试恢复。
 * 必须在用户手势的调用栈里调用，resume 才会被浏览器放行。
 */
export function ensureAudio(): AudioContext {
  if (!ctx) ctx = createContext();
  if (ctx.state === "suspended") {
    void ctx.resume().catch(() => {});
  }
  return ctx;
}

/** 当前音频上下文是否处于运行状态（用于界面提示） */
export function audioIsRunning(): boolean {
  return ctx?.state === "running";
}

/**
 * 播放一个音符。
 * 返回 false 表示上下文始终未被放行（浏览器拦截 / 内嵌视图无音频），没有真正发声。
 */
export async function playPianoNote(
  freq: number,
  duration = 1.6,
  volume = 0.5,
): Promise<boolean> {
  const ac = ensureAudio();

  // 上下文还没跑起来：等 resume 完成（首次点击会走到这里）
  const state = () => ac.state;
  if (state() !== "running") {
    try {
      await ac.resume();
    } catch {
      return false;
    }
    if (state() !== "running") return false;
  }

  const now = ac.currentTime;

  const master = ac.createGain();
  master.gain.setValueAtTime(volume, now);
  master.connect(ac.destination);

  // 主体：三角波
  const osc = ac.createOscillator();
  osc.type = "triangle";
  osc.frequency.value = freq;

  // 泛音：高八度正弦，音量更低
  const overtone = ac.createOscillator();
  overtone.type = "sine";
  overtone.frequency.value = freq * 2;
  const overtoneGain = ac.createGain();
  overtoneGain.gain.value = 0.3;

  // 柔化高频
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = Math.min(freq * 6, 6000);

  // 包络：快起音 + 指数衰减（钢琴手感）
  const env = ac.createGain();
  env.gain.setValueAtTime(0, now);
  env.gain.linearRampToValueAtTime(1, now + 0.008);
  env.gain.exponentialRampToValueAtTime(0.25, now + duration * 0.3);
  env.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(env);
  overtone.connect(overtoneGain);
  overtoneGain.connect(env);
  env.connect(filter);
  filter.connect(master);

  osc.start(now);
  overtone.start(now);
  osc.stop(now + duration);
  overtone.stop(now + duration);
  return true;
}

/** 音名 → 频率（十二平均律，A4=440） */
export function noteFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}
