import { getMediaBlob, saveMediaBlob } from './mediaDb';

function getSupportedMimeType() {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || null;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export async function getOrCreateSampleVideo({
  storageId,
  imageSrc,
  title,
  subtitle,
  durationSeconds = 3,
}) {
  try {
    const existing = await getMediaBlob(storageId);
    if (existing?.blob) {
      return {
        url: URL.createObjectURL(existing.blob),
        duration: existing.duration || durationSeconds,
      };
    }

    const mimeType = getSupportedMimeType();
    if (!mimeType) return null;

    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    if (typeof canvas.captureStream !== 'function') return null;

    const img = await loadImage(imageSrc);
    const ctx = canvas.getContext('2d');
    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks = [];

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const donePromise = new Promise((resolve) => {
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        resolve(blob);
      };
    });

    recorder.start(100);

    const totalMs = durationSeconds * 1000;
    const startTime = performance.now();

    await new Promise((resolveAnim) => {
      function drawFrame(now) {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / totalMs, 1);

        // Smooth pan & zoom effect
        const scale = 1.04 + 0.14 * Math.sin(progress * Math.PI);
        const offsetX = Math.sin(progress * Math.PI * 2) * 18;
        const offsetY = Math.cos(progress * Math.PI) * 10;

        ctx.fillStyle = '#061416';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const imgAspect = img.width / img.height || 4 / 3;
        const canvasAspect = canvas.width / canvas.height;
        let drawW = canvas.width;
        let drawH = canvas.height;
        if (imgAspect > canvasAspect) {
          drawW = canvas.height * imgAspect;
        } else {
          drawH = canvas.width / imgAspect;
        }

        ctx.save();
        ctx.translate(canvas.width / 2 + offsetX, canvas.height / 2 + offsetY);
        ctx.scale(scale, scale);
        ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();

        // Top-left live walkthrough pill
        ctx.fillStyle = 'rgba(0, 32, 36, 0.82)';
        ctx.fillRect(16, 16, 224, 30);
        ctx.fillStyle = '#23e5db';
        ctx.beginPath();
        ctx.arc(32, 31, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.fillText('PRODUCT WALKTHROUGH', 46, 35);

        // Bottom caption bar
        const grad = ctx.createLinearGradient(0, canvas.height - 95, 0, canvas.height);
        grad.addColorStop(0, 'rgba(0, 20, 24, 0)');
        grad.addColorStop(1, 'rgba(0, 20, 24, 0.88)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, canvas.height - 95, canvas.width, 95);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 18px system-ui, sans-serif';
        ctx.fillText(title.slice(0, 44), 20, canvas.height - 36);

        ctx.fillStyle = '#b2dfdb';
        ctx.font = '600 13px system-ui, sans-serif';
        ctx.fillText(subtitle.slice(0, 62), 20, canvas.height - 16);

        // Progress bar at bottom edge
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.fillRect(0, canvas.height - 4, canvas.width, 4);
        ctx.fillStyle = '#23e5db';
        ctx.fillRect(0, canvas.height - 4, canvas.width * progress, 4);

        if (progress < 1) {
          requestAnimationFrame(drawFrame);
        } else {
          resolveAnim();
        }
      }

      requestAnimationFrame(drawFrame);
    });

    recorder.stop();
    const blob = await donePromise;
    await saveMediaBlob(storageId, blob, {
      type: 'video/webm',
      name: `${storageId}.webm`,
      duration: durationSeconds,
    });

    return {
      url: URL.createObjectURL(blob),
      duration: durationSeconds,
    };
  } catch {
    return null;
  }
}
