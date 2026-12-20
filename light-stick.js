// Optional connection check. No service access, light commands or background scanning.
(() => {
  const button = document.getElementById('connect-stick');
  const result = document.getElementById('stick-result');
  const messages = {
    en: {
      label: 'Connect Light Stick',
      hint: 'Optional Bluetooth test · No light sync yet',
      opening: 'Opening Bluetooth…',
      testing: 'Connecting…',
      passed: '✓ Connection passed',
      unavailable: 'Bluetooth unavailable',
      retry: 'Try again',
      timeout: 'No response. Check Bluetooth and nearby device permissions, then retry.',
      ios: 'Safari and Chrome on iPhone or iPad cannot open Bluetooth. Paste this link into Bluefy to try the test.',
      copy: 'Copy Mayday 1 link',
      copied: 'Link copied',
      unsupported: 'This browser cannot open Bluetooth. Use Chrome on Android or continue with AR.',
      choose: 'Select only your light stick in the Bluetooth list.',
      cancelled: 'No device selected. You can retry or start AR.',
      blocked: 'Check Bluetooth permissions or open in Chrome on Android.',
      unknown: 'Unnamed device',
      connecting: 'Detected. Testing connection…',
      success: 'Connection successful. Test complete, disconnected.',
      failed: 'Detected, but could not connect. Close 相信演唱會 and retry.'
    },
    zh: {
      label: '连接荧光棒',
      hint: '可选蓝牙测试 · 暂不支持灯光同步',
      opening: '正在打开蓝牙…',
      testing: '正在连接…',
      passed: '✓ 连接测试成功',
      unavailable: '蓝牙不可用',
      retry: '重新尝试',
      timeout: '未收到响应。请检查蓝牙和附近设备权限后重试。',
      ios: 'iPhone 或 iPad 上的 Safari 和 Chrome 无法打开蓝牙。请复制链接并粘贴到 Bluefy 中测试。',
      copy: '复制 Mayday 1 链接',
      copied: '已复制链接',
      unsupported: '此浏览器不支持蓝牙。请使用安卓 Chrome 或直接开启 AR。',
      choose: '请在蓝牙列表中只选择自己的荧光棒。',
      cancelled: '未选择设备。可重试或直接开启 AR。',
      blocked: '请检查蓝牙权限或使用安卓手机的 Chrome 浏览器。',
      unknown: '未命名设备',
      connecting: '已检测到，正在测试连接…',
      success: '连接成功。测试完成，已断开连接。',
      failed: '已检测到，但连接失败。请关闭「相信演唱會」后重试。'
    },
    es: {
      label: 'Conectar bastón de luz',
      hint: 'Prueba Bluetooth opcional · Sin sincronización de luces',
      opening: 'Abriendo Bluetooth…',
      testing: 'Conectando…',
      passed: '✓ Conexión verificada',
      unavailable: 'Bluetooth no disponible',
      retry: 'Reintentar',
      timeout: 'Sin respuesta. Comprueba Bluetooth y los permisos de dispositivos cercanos.',
      ios: 'Safari y Chrome en iPhone o iPad no permiten usar Bluetooth. Pega este enlace en Bluefy para probar.',
      copy: 'Copiar enlace de Mayday 1',
      copied: 'Enlace copiado',
      unsupported: 'Este navegador no admite Bluetooth. Usa Chrome en Android o inicia AR.',
      choose: 'Selecciona solo tu bastón de luz en la lista Bluetooth.',
      cancelled: 'Sin selección. Puedes reintentar o iniciar AR.',
      blocked: 'Revisa los permisos de Bluetooth o usa Chrome en Android.',
      unknown: 'Dispositivo sin nombre',
      connecting: 'Detectado. Probando conexión…',
      success: 'Conexión correcta. Prueba finalizada y dispositivo desconectado.',
      failed: 'Detectado, pero sin conexión. Cierra 相信演唱會 y vuelve a intentarlo.'
    }
  };
  const m = messages[navigator.language?.slice(0, 2)] || messages.en;
  const label = button.querySelector('span');
  function show(state, title, detail) {
    button.dataset.state = state;
    button.disabled = state === 'busy';
    label.textContent = title;
    result.textContent = detail;
  }

  button.hidden = false;
  show('idle', m.label, m.hint);
  button.addEventListener('click', async () => {
    if (!navigator.bluetooth?.requestDevice) {
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      show('error', m.unavailable, ios ? m.ios : m.unsupported);
      if (ios) {
        const copy = document.createElement('button');
        copy.type = 'button';
        copy.textContent = m.copy;
        copy.onclick = async () => {
          const url = location.origin + location.pathname;
          try {
            await navigator.clipboard.writeText(url);
            copy.textContent = m.copied;
          } catch {
            copy.replaceWith(url);
          }
        };
        result.append(document.createElement('br'), copy);
      }
      result.scrollIntoView({block: 'nearest'});
      return;
    }

    let expired = false;
    let timer;
    let device;
    let name;
    function watch(seconds) {
      clearTimeout(timer);
      timer = setTimeout(() => {
        expired = true;
        show('error', m.retry, m.timeout);
      }, seconds * 1000);
    }

    try {
      show('busy', m.opening, m.choose);
      watch(60);
      // Keep the chooser in the original tap, before any asynchronous checks.
      device = await navigator.bluetooth.requestDevice({ acceptAllDevices: true });
      if (expired) return;
      name = device.name || m.unknown;
      show('busy', m.testing, name + ' — ' + m.connecting);
      watch(15);
      const server = await device.gatt.connect();
      const connected = server.connected;
      server.disconnect();
      if (expired) return;
      if (connected) show('success', m.passed, name + ' — ' + m.success);
      else show('error', m.retry, name + ' — ' + m.failed);
    } catch (error) {
      if (expired) return;
      if (device) show('error', m.retry, name + ' — ' + m.failed);
      else if (error.name === 'NotFoundError') show('idle', m.label, m.cancelled);
      else show('error', m.retry, m.blocked + ' (' + error.name + ')');
    } finally {
      clearTimeout(timer);
    }
  });
})();
