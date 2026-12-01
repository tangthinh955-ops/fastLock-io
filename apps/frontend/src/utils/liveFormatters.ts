export const VN_PHONE_REGEX = /^(0|\+84)[35789]\d{8}$/;

export const LIVE_STATUS_EVENT = 'liveorder:seller-live-status';

export interface SellerLiveStatusDetail {
  isLive: boolean;
}

type WindowWithWebkitAudio = Window & {
  webkitAudioContext?: typeof AudioContext;
};

let sharedAudioContext: AudioContext | null = null;

const pad2 = (value: number): string => String(value).padStart(2, '0');

export function isValidVnPhone(raw: string): boolean {
  return VN_PHONE_REGEX.test(raw.replace(/[\s.-]/g, ''));
}

export function formatTimeHHMM(value?: string | Date | null): string {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
}

export function formatElapsedDuration(
  startedAt?: string | Date | null,
  nowMs: number = Date.now(),
): string {
  if (!startedAt) return '00:00';
  const startDate = startedAt instanceof Date ? startedAt : new Date(startedAt);
  const startMs = startDate.getTime();
  if (Number.isNaN(startMs) || !Number.isFinite(nowMs)) return '00:00';

  const elapsedSeconds = Math.max(0, Math.floor((nowMs - startMs) / 1000));
  const hours = Math.floor(elapsedSeconds / 3600);
  const minutes = Math.floor((elapsedSeconds % 3600) / 60);
  const seconds = elapsedSeconds % 60;

  if (hours > 0) {
    return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  }
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

export function formatCountdownMMSS(remainingMs: number): string {
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) return '00:00';
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

export function playOrderChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ??
      (window as WindowWithWebkitAudio).webkitAudioContext;
    if (!AudioCtx) return;

    if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
      sharedAudioContext = new AudioCtx();
    }

    const ctx = sharedAudioContext;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const notes: ReadonlyArray<{ freq: number; start: number; end: number }> = [
      { freq: 1046.5, start: now, end: now + 0.11 }, // C6
      { freq: 1318.51, start: now + 0.08, end: now + 0.22 }, // E6
    ];

    for (const note of notes) {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(note.freq, note.start);

      gainNode.gain.setValueAtTime(0.0001, note.start);
      gainNode.gain.linearRampToValueAtTime(0.08, note.start + 0.015);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, note.end);

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.start(note.start);
      oscillator.stop(note.end + 0.01);
    }
  } catch {
    // Gracefully no-op when Web Audio API is unavailable or blocked by autoplay policy
  }
}

export function dispatchSellerLiveStatus(isLive: boolean): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<SellerLiveStatusDetail>(LIVE_STATUS_EVENT, {
      detail: { isLive },
    }),
  );
}
