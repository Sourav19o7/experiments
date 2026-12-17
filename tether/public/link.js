const params = new URLSearchParams(location.search);
const token = params.get('k') ?? '';

function deviceId() {
  let id = sessionStorage.getItem('tether-id');
  if (!id) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
    sessionStorage.setItem('tether-id', id);
  }
  return id;
}

export function deviceName() {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/iPad/.test(ua)) return 'iPad';
  if (/Android/.test(ua)) return navigator.userAgentData?.model || 'Android';
  return 'Browser';
}

export function openLink({ onMessage, onState }) {
  const query = new URLSearchParams({ k: token, id: deviceId(), name: deviceName() });
  let channel = null;
  let wait = 400;
  let useHttp = params.get('transport') === 'http';

  const received = (text) => {
    const message = JSON.parse(text);
    if (message.t === 'welcome') { wait = 400; onState('connected'); }
    if (message.t === 'full') { onState('full'); return; }
    onMessage(message);
  };
  const lost = () => {
    channel = null;
    onState('waiting');
    setTimeout(connect, wait);
    wait = Math.min(4000, wait * 1.7);
  };

  // iOS Safari can refuse wss:// to a self-signed host it already trusts for pages, so plain HTTPS is the fallback.
  function connectSocket() {
    const ws = new WebSocket(`wss://${location.host}/ws/phone?${query}`);
    let opened = false;
    const giveUp = setTimeout(() => ws.close(), 3000);
    ws.onopen = () => {
      opened = true;
      clearTimeout(giveUp);
      channel = { send: (m) => ws.bufferedAmount < 2048 && ws.send(JSON.stringify(m)) };
    };
    ws.onmessage = (e) => received(e.data);
    ws.onclose = (e) => {
      clearTimeout(giveUp);
      if (e.code === 4001) return onState('full');
      if (!opened) useHttp = !useHttp;
      lost();
    };
  }

  function connectHttp() {
    const events = new EventSource(`/down?${query}`);
    let latest = null;
    const urgent = [];
    let busy = false;
    async function flush() {
      if (busy) return;
      const message = urgent.shift() ?? latest;
      if (!message) return;
      if (message === latest) latest = null;
      busy = true;
      try { await fetch(`/up?${query}`, { method: 'POST', body: JSON.stringify(message) }); } catch { /* the event stream reports the loss */ }
      busy = false;
      flush();
    }
    events.onopen = () => {
      channel = { send: (m) => { if (m.t === 's') latest = m; else urgent.push(m); flush(); } };
    };
    events.onmessage = (e) => {
      if (JSON.parse(e.data).t === 'full') events.close();
      received(e.data);
    };
    events.onerror = () => { events.close(); useHttp = params.get('transport') === 'http'; lost(); };
  }

  const connect = () => (useHttp ? connectHttp() : connectSocket());
  connect();
  return { send: (message) => channel?.send(message), get transport() { return channel ? (useHttp ? 'http' : 'socket') : 'none'; } };
}
