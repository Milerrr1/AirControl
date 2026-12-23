// Downloaded only when the visitor starts the camera. Frames stay on-device.
const ROOT = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const chains = [[0,1,2,3,4], [0,5,6,7,8], [5,9,10,11,12],
                [9,13,14,15,16], [13,17,18,19,20], [17,0]];

async function createDetector() {
  try {
    const { FilesetResolver, HandLandmarker } = await import(ROOT + '/vision_bundle.mjs');
    const files = await FilesetResolver.forVisionTasks(ROOT + '/wasm');
    return await HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL, delegate: 'CPU' },
      runningMode: 'VIDEO',
      numHands: 1,
      minHandDetectionConfidence: .6,
      minHandPresenceConfidence: .55,
      minTrackingConfidence: .55
    });
  } catch (cause) {
    throw Object.assign(new Error('MediaPipe initialization failed', { cause }), { name: 'ModelError' });
  }
}

function paint(ctx, video, hand, w, h) {
  ctx.save();
  ctx.translate(w, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, w, h);
  if (hand) {
    ctx.strokeStyle = '#5bf3d5';
    ctx.lineWidth = Math.max(2, w / 280);
    ctx.beginPath();
    for (const chain of chains) {
      const first = hand[chain[0]];
      ctx.moveTo(first.x * w, first.y * h);
      for (const i of chain) ctx.lineTo(hand[i].x * w, hand[i].y * h);
    }
    ctx.stroke();
    hand.forEach(({x, y}, i) => {
      const active = i === 4 || i === 8;
      ctx.fillStyle = active ? '#ffca76' : '#f6ffff';
      ctx.beginPath();
      ctx.arc(x*w, y*h, ctx.lineWidth * (active ? 3 : 1.65), 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();
}

export class Camera {
  constructor(canvas, onFrame, onError) {
    this.canvas = canvas;
    this.onFrame = onFrame;
    this.onError = onError;
  }

  async start() {
    this.stop();
    if (!navigator.mediaDevices?.getUserMedia || !window.WebAssembly)
      throw new DOMException('Use HTTPS and a modern browser', 'NotSupportedError');
    const video = document.createElement('video');
    video.muted = video.playsInline = video.autoplay = true;
    const run = this.run = {video};
    const fail = err => {
      if (run !== this.run) return;
      this.stop();
      this.onError(err);
    };
    const cancelled = new Promise((_, reject) => {
      run.cancel = () => reject(new DOMException('Camera stopped', 'AbortError'));
    });
    try {
      // Request permission inside the original user gesture. Dispose late responses.
      const constraints = {audio:false, video:{ facingMode:'user', width:{ideal:640},
        height:{ideal:480}, frameRate:{ideal:30,max:30} }};
      await Promise.race([cancelled, navigator.mediaDevices.getUserMedia(constraints).then(stream => {
        if (this.run !== run) return stream.getTracks().forEach(track => track.stop());
        video.srcObject = stream;
        stream.getVideoTracks()[0].onended = () => fail(new DOMException('Camera ended', 'NotReadableError'));
      })]);
      await Promise.race([
        cancelled,
        Promise.all([video.play(), createDetector().then(detector => {
          if (run === this.run) run.detector = detector;
          else detector.close();
        })]),
        new Promise((_, reject) => {
          run.timer = setTimeout(() => reject(new DOMException('Camera startup', 'TimeoutError')), 45000);
        })
      ]);
      clearTimeout(run.timer);
      const canvas = this.canvas;
      const ctx = canvas.getContext('2d');
      let lastTime = -1, lastFrame = -Infinity, since = performance.now(), count = 0, fps = 0;
      const tick = () => {
        if (this.run !== run) return;
        run.frame = requestAnimationFrame(tick);
        const t = performance.now();
        if (video.readyState < 2 || lastTime === video.currentTime || t - lastFrame < 30) return;
        lastTime = video.currentTime;
        lastFrame = t;
        try {
          const w = video.videoWidth, h = video.videoHeight;
          if (!w || !h) return;
          if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
          }
          const hand = run.detector.detectForVideo(video, t).landmarks[0] ?? null;
          paint(ctx, video, hand, w, h);
          const end = performance.now();
          count++;
          if (end - since >= 750) {
            fps = Math.round(count * 1000 / (end - since));
            count = 0;
            since = end;
          }
          this.onFrame(hand, t, w, h, fps, Math.round(end - t));
        } catch (error) {
          fail(error);
        }
      };
      run.frame = requestAnimationFrame(tick);
    } catch (error) {
      if (this.run === run) this.stop();
      throw error;
    }
  }

  stop() {
    const run = this.run;
    if (!run) return;
    this.run = null;
    run.cancel();
    clearTimeout(run.timer);
    cancelAnimationFrame(run.frame);
    run.video.pause();
    run.video.srcObject?.getTracks().forEach(track => track.stop());
    run.video.srcObject = null;
    run.detector?.close();
    this.canvas.getContext('2d')?.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }
}
