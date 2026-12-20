(() => {
  const dialog = document.getElementById('booth');
  const open = document.getElementById('open-booth');
  const find = selector => dialog.querySelector(selector);
  const video = find('video');
  const canvas = find('canvas');
  const photo = find('img');
  const status = find('p');
  const countdown = find('output');
  const live = find('#booth-live');
  const review = find('#booth-review');
  const timer = find('#booth-timer');
  const flip = find('#booth-flip');
  const shutter = find('#booth-shutter');
  const save = find('#booth-save');
  const share = find('#booth-share');
  const retry = find('#booth-retry');
  const messages = {
    en: {
      title: 'Photo Booth', take: 'Take photo', timer: '3-second timer', flip: 'Switch camera',
      retake: 'Retake', save: 'Save photo', waiting: 'Opening camera…', ready: 'Tap the white button to take a photo.',
      saved: 'Save your photo or press and hold the image.', unavailable: 'Camera unavailable. Check camera access and try again.',
      frame: 'Could not load the frame. Check your connection.', failed: 'Could not create the photo. Please try again.', share: 'Could not share. Try Save photo.'
    },
    zh: {
      title: '拍照亭', take: '拍照', timer: '3 秒倒计时', flip: '切换摄像头',
      retake: '重拍', save: '保存照片', waiting: '正在开启摄像头…', ready: '轻触白色按钮拍照。',
      saved: '点击保存照片，或长按图片保存。', unavailable: '无法使用摄像头，请检查相机权限后重试。',
      frame: '相框加载失败，请检查网络连接。', failed: '无法生成照片，请重试。', share: '分享失败，请尝试保存照片。'
    },
    'zh-Hant': {
      title: '拍照亭', take: '拍照', timer: '3 秒倒數', flip: '切換鏡頭',
      retake: '重拍', save: '儲存照片', waiting: '正在開啟相機…', ready: '輕觸白色按鈕拍照。',
      saved: '點選儲存照片，或長按圖片儲存。', unavailable: '無法使用相機，請檢查相機權限後再試。',
      frame: '相框載入失敗，請檢查網路連線。', failed: '無法產生照片，請再試一次。', share: '分享失敗，請嘗試儲存照片。'
    }
  };
  let m, file, url, mirrored, clock, frame;
  let facing = 'user', session = 0;
  function translate() {
    m = messages[language];
    open.querySelector('span').textContent = find('h2').textContent = photo.alt = m.title;
    for (const [btn, label] of [[find('#booth-close'), t.ticket.exit], [timer, m.timer], [flip, m.flip], [shutter, m.take]]) {
      btn.title = label;
      btn.setAttribute('aria-label', label);
    }
    find('#booth-retake').textContent = m.retake;
    save.textContent = m.save;
    save.download = t.band + '.jpg';
    share.textContent = t.ticket.send;
    retry.textContent = t.retry;
  }
  translate();
  document.addEventListener('mayday-language', translate);

  function stop() {
    clearInterval(clock);
    countdown.hidden = true;
    video.srcObject?.getTracks().forEach(track => track.stop());
    video.srcObject = null;
  }
  function reset() {
    session++;
    stop();
    live.hidden = review.hidden = retry.hidden = photo.hidden = true;
    photo.removeAttribute('src');
    save.removeAttribute('href');
    if (url) URL.revokeObjectURL(url);
    url = file = null;
  }
  function close() {
    reset();
    canvas.width = canvas.height = 0;
    frame = null;
    dialog.close();
  }

  // Cut only the white photo window, following the silhouettes on frame1.JPG.
  // The same overlay is used for live preview and full-resolution export.
  function paintFrame() {
    canvas.width = 1440;
    canvas.height = 2058;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(frame, 0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fill(new Path2D('M69 342 H1371 V1540 C1331 1435 1228 1367 1117 1379 C1078 1189 823 1103 679 1264 C542 1111 279 1170 240 1386 C165 1404 101 1460 69 1540 Z'));
    ctx.globalCompositeOperation = 'source-over';
  }

  function fail(message) {
    reset();
    status.textContent = message;
    retry.hidden = false;
  }

  async function start() {
    reset();
    const id = session;
    canvas.width = 0;
    status.textContent = m.waiting;
    if (!navigator.mediaDevices?.getUserMedia) return fail(t.unsupported);
    if (!frame) {
      frame = new Image();
      frame.src = './frame1.JPG';
    }
    try {
      const camera = navigator.mediaDevices.getUserMedia({
        audio: false, video: { facingMode: {ideal: facing}, width: {ideal: 1440}, height: {ideal: 1440} }
      });
      const stream = await camera;
      if (id !== session) return stream.getTracks().forEach(track => track.stop());
      if (document.hidden) {
        stream.getTracks().forEach(track => track.stop());
        close();
        return;
      }
      video.srcObject = stream;
      const track = stream.getVideoTracks()[0];
      facing = track.getSettings().facingMode || facing;
      mirrored = facing === 'user';
      video.style.transform = mirrored ? 'scaleX(-1)' : '';
      track.onended = () => { if (id === session) fail(m.unavailable); };
      await video.play();
      if (id !== session) return;
      await frame.decode();
      if (id !== session) return;
      paintFrame();
      status.textContent = m.ready;
      live.hidden = false;
      shutter.disabled = timer.disabled = flip.disabled = false;
    } catch {
      if (id !== session) return;
      const missing = frame.complete && !frame.naturalWidth;
      if (missing) frame = null;
      fail(missing ? m.frame : m.unavailable);
    }
  }

  function capture() {
    const id = session;
    const w = video.videoWidth, h = video.videoHeight;
    if (!w || !h) return fail(m.unavailable);
    // The camera draws only into a separate, window-sized snapshot. Keep
    // the live overlay intact, including its transparent photo opening.
    const x = 69, y = 342, width = 1302, height = 1200;
    const scale = Math.max(width / w, height / h);
    const output = document.createElement('canvas');
    const ctx = output.getContext('2d', { willReadFrequently: true });
    try {
      output.width = width;
      output.height = height;
      ctx.translate(width / 2, height / 2);
      if (mirrored) ctx.scale(-1, 1);
      ctx.drawImage(video, -w * scale / 2, -h * scale / 2, w * scale, h * scale);
      const camera = ctx.getImageData(0, 0, width, height).data;
      stop();
      const windowPixels = canvas.getContext('2d').getImageData(x, y, width, height);
      const pixels = windowPixels.data;
      // Only fill the clear parts of the preview. Preserve opaque artwork
      // byte-for-byte and blend the antialiased edges once per capture.
      for (let i = 0; i < pixels.length; i += 4) {
        const alpha = pixels[i + 3];
        if (alpha === 255) continue;
        for (let c = i; c < i + 3; c++) {
          pixels[c] = (pixels[c] * alpha + camera[c] * (255 - alpha)) / 255;
        }
        pixels[i + 3] = 255;
      }
      // Resizing resets the selfie transform. No video is drawn on the frame.
      output.width = canvas.width;
      output.height = canvas.height;
      ctx.drawImage(frame, 0, 0, output.width, output.height);
      ctx.putImageData(windowPixels, x, y);
    } catch {
      output.width = output.height = 0;
      return fail(m.failed);
    }
    live.hidden = true;
    status.textContent = '';
    output.toBlob(blob => {
      output.width = output.height = 0;
      if (session !== id) return;
      if (!blob) return fail(m.failed);
      url = URL.createObjectURL(blob);
      save.href = photo.src = url;
      photo.hidden = review.hidden = false;
      status.textContent = m.saved;
      file = new File([blob], save.download, {type: blob.type});
      share.hidden = !(navigator.share && navigator.canShare?.({files: [file]}));
    }, 'image/jpeg', .94);
  }

  open.onclick = () => {
    dialog.showModal();
    facing = 'user';
    start();
  };
  timer.onclick = () => timer.setAttribute('aria-pressed', String(timer.getAttribute('aria-pressed') !== 'true'));
  flip.onclick = () => {
    facing = facing === 'user' ? 'environment' : 'user';
    start();
  };
  shutter.onclick = () => {
    shutter.disabled = timer.disabled = flip.disabled = true;
    if (timer.getAttribute('aria-pressed') !== 'true') return capture();
    let left = 3;
    countdown.textContent = left;
    countdown.hidden = false;
    clock = setInterval(() => {
      if (--left) countdown.textContent = left;
      else capture();
    }, 1000);
  };
  share.onclick = async () => {
    try { await navigator.share({files: [file]}); }
    catch (error) { if (error.name !== 'AbortError') status.textContent = m.share; }
  };
  find('#booth-retake').onclick = retry.onclick = start;
  find('#booth-close').onclick = close;
  dialog.oncancel = event => { event.preventDefault(); close(); };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && dialog.open && video.srcObject) close();
  });
  window.addEventListener('pagehide', close);
})();
