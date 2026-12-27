// Camera frame + recording: only what is inside the frame is captured. MP4 when the browser supports it, otherwise WebM.
LS.recorder = {
  ratio: '16:9', showFrame: false, active: false, off: null, mr: null,
  cycle() { const k = Object.keys(LS.aspectratios.list); this.ratio = k[(k.indexOf(this.ratio) + 1) % k.length]; },
  rect() { const c = LS.camera, [a, b] = LS.aspectratios.list[this.ratio], r = a / b; let w = c.W * .86, h = w / r; if (h > c.H * .8) { h = c.H * .8; w = h * r; } return { x: (c.W - w) / 2, y: (c.H - h) / 2, w, h }; },
  start() {
    const [a, b] = LS.aspectratios.list[this.ratio], long = 1280, ow = a >= b ? long : Math.round(long * a / b), oh = a >= b ? Math.round(long * b / a) : long;
    this.off = Object.assign(document.createElement('canvas'), { width: ow, height: oh }); this.octx = this.off.getContext('2d');
    const mime = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)), chunks = [];
    if (!mime) return alert('This browser cannot record video. Try Chrome.');
    this.mr = new MediaRecorder(this.off.captureStream(30), { mimeType: mime, videoBitsPerSecond: 6e6 });
    this.mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    this.mr.onstop = () => { const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob(chunks, { type: mime })); l.download = 'life-shape.' + (mime.includes('mp4') ? 'mp4' : 'webm'); l.click(); };
    this.mr.start(); this.active = this.showFrame = true;
  },
  stop() { if (this.mr) this.mr.stop(); this.active = false; },
  grab() { if (!this.active) return; const d = LS.renderer.dpr, r = this.rect(); this.octx.drawImage(LS.renderer.canvas, r.x * d, r.y * d, r.w * d, r.h * d, 0, 0, this.off.width, this.off.height); },
  overlay(ctx, d) {
    if (!this.showFrame) return; const r = this.rect(), c = LS.camera; ctx.setTransform(d, 0, 0, d, 0, 0); ctx.fillStyle = 'rgba(10,27,61,.35)';
    ctx.fillRect(0, 0, c.W, r.y); ctx.fillRect(0, r.y + r.h, c.W, c.H); ctx.fillRect(0, r.y, r.x, r.h); ctx.fillRect(r.x + r.w, r.y, c.W, r.h);
    ctx.strokeStyle = this.active ? '#e8453c' : '#1f5bff'; ctx.lineWidth = 3; ctx.strokeRect(r.x, r.y, r.w, r.h);
    if (this.active) { ctx.fillStyle = '#e8453c'; ctx.beginPath(); ctx.arc(r.x + 18, r.y + 18, 7, 0, 7); ctx.fill(); }
  }
};
