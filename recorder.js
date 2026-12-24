// 录视频：只录画面里的机关和声音，不录按钮。全部在本机完成，不上传。
const TYPES = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.640028,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export const canRecord = () => !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream);

// source 是舞台画布，crop 是 [x, y, 宽, 高]（画布像素），sound 是 audio.js 的 tee()
export function startRecording(source, crop, sound) {
  const [, , w, h] = crop, z = Math.min(1, 1280 / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.round(w * z / 2) * 2; c.height = Math.round(h * z / 2) * 2;
  const g = c.getContext('2d'), stream = c.captureStream(30), parts = [];
  sound.tracks.forEach(t => stream.addTrack(t));
  const type = TYPES.find(t => MediaRecorder.isTypeSupported(t)), rec = new MediaRecorder(stream, { ...(type && { mimeType: type }), videoBitsPerSecond: 6e6, audioBitsPerSecond: 160000 });
  const done = new Promise((ok, fail) => {
    rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
    rec.onerror = e => fail(e.error ?? new Error('record'));
    rec.onstop = () => { stream.getVideoTracks().forEach(t => t.stop()); sound.close(); const kind = (rec.mimeType || type || 'video/webm').split(';')[0]; parts.length ? ok({ blob: new Blob(parts, { type: kind }), ext: kind.includes('mp4') ? 'mp4' : 'webm' }) : fail(new Error('empty')); };
  });
  const draw = () => g.drawImage(source, ...crop, 0, 0, c.width, c.height);
  draw(); rec.start(1000);
  return { draw, done, since: performance.now(), stop: () => { if (rec.state !== 'inactive') rec.stop(); } };
}
