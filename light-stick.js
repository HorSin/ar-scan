// Optional connection check. No service access, light commands or background scanning.
(() => {
  const button = document.getElementById('connect-stick');
  const result = document.getElementById('stick-result');
  const messages = {
    en: {
      label: 'Connect Light Stick',
      hint: 'Optional Bluetooth test · No light sync yet',
      unsupported: 'For the optional light stick test, open in Chrome on Android.',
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
      unsupported: '如需测试荧光棒，请使用安卓手机的 Chrome 浏览器。',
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
      unsupported: 'Para probar el bastón de luz, abre Chrome en Android.',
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
  button.hidden = false;
  button.querySelector('span').textContent = m.label;
  result.textContent = m.hint;

  button.addEventListener('click', async () => {
    if (!navigator.bluetooth?.requestDevice) {
      result.textContent = m.unsupported;
      return;
    }
    button.disabled = true;
    result.textContent = m.choose;
    let device;
    let name;
    try {
      // The stick's advertised name and service IDs are not known yet.
      device = await navigator.bluetooth.requestDevice({ acceptAllDevices: true });
      name = device.name || m.unknown;
      result.textContent = name + ' — ' + m.connecting;
      const server = await device.gatt.connect();
      server.disconnect();
      result.textContent = name + ' — ' + m.success;
    } catch (error) {
      if (device) result.textContent = name + ' — ' + m.failed;
      else result.textContent = error.name === 'NotFoundError' ? m.cancelled : m.blocked;
    } finally {
      button.disabled = false;
    }
  });
})();
