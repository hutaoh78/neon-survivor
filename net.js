/* NEON SURVIVOR: AI-CHAN SURVIVOR — P2P 联机传输层 (WebRTC PeerJS + 同浏览器 BroadcastChannel 回退) */
(function (root) {
  'use strict';

  const PREFIX = 'neon-aichan-v4-';
  const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  function genCode(len) {
    len = len || 5;
    let out = '';
    for (let i = 0; i < len; i++) out += ALPHABET[(Math.random() * ALPHABET.length) | 0];
    return out;
  }

  function cleanCode(raw) {
    return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  }

  function createSession(opts) {
    opts = opts || {};
    const role = opts.role === 'guest' ? 'guest' : 'host';
    const code = cleanCode(opts.code) || genCode(5);
    const roomId = PREFIX + code;
    const mySid = Math.random().toString(36).slice(2, 10);

    let closed = false;
    let active = null; // 'rtc' | 'bc'
    let openedNotified = false;
    let bc = null;
    let peer = null;
    let conn = null;
    let retryTimer = null;
    let pingTimer = null;
    let retries = 0;

    const emitStatus = txt => { if (!closed && opts.onStatus) opts.onStatus(txt); };
    const notifyOpen = via => {
      if (closed || openedNotified) return;
      openedNotified = true;
      emitStatus(via === 'rtc' ? 'P2P 直连已建立' : '同机双标签联机已建立');
      if (opts.onOpen) opts.onOpen(via);
    };

    function handleIncoming(msg, via) {
      if (closed || !msg || typeof msg !== 'object') return;
      if (msg.__sid === mySid) return;
      if (active === 'rtc' && via !== 'rtc') return;
      if (msg.__sys === 'hello') {
        if (!active) active = via;
        else if (via === 'rtc') active = 'rtc';
        if (role === 'host') sendSys({ __sys: 'helloAck', from: 'host' }, via);
        notifyOpen(active);
        return;
      }
      if (msg.__sys === 'helloAck') {
        if (!active) active = via;
        else if (via === 'rtc') active = 'rtc';
        notifyOpen(active);
        return;
      }
      if (msg.__sys === 'ping') {
        sendSys({ __sys: 'pong', t: msg.t }, via);
        return;
      }
      if (msg.__sys === 'pong') {
        const rtt = Math.max(1, Math.round(performance.now() - msg.t));
        if (opts.onPing) opts.onPing(rtt);
        return;
      }
      if (msg.__sys === 'bye') {
        if (opts.onClose) opts.onClose('peer_left');
        return;
      }
      if (opts.onMessage) opts.onMessage(msg);
    }

    function sendSys(payload, forceVia) {
      if (closed) return;
      const pkt = Object.assign({ __sid: mySid }, payload);
      const via = forceVia || active;
      if (via === 'rtc' && conn && conn.open) {
        try { conn.send(pkt); } catch (_) {}
      } else if (via === 'bc' && bc) {
        try { bc.postMessage(pkt); } catch (_) {}
      } else {
        if (conn && conn.open) try { conn.send(pkt); } catch (_) {}
        if (bc) try { bc.postMessage(pkt); } catch (_) {}
      }
    }

    function send(data) {
      if (closed || !active) return false;
      sendSys(data, active);
      return true;
    }

    // 1. 同浏览器多标签页 BroadcastChannel 即时联机通道
    if (typeof root.BroadcastChannel === 'function') {
      try {
        bc = new root.BroadcastChannel(roomId);
        bc.onmessage = ev => handleIncoming(ev.data, 'bc');
        if (role === 'guest') sendSys({ __sys: 'hello', from: 'guest' }, 'bc');
      } catch (_) { bc = null; }
    }

    // 2. 跨设备 WebRTC PeerJS 通道
    function bindConn(c) {
      if (closed) { try { c.close(); } catch (_) {} return; }
      if (conn && conn !== c) { try { conn.close(); } catch (_) {} }
      conn = c;
      const onReady = () => {
        active = 'rtc';
        sendSys({ __sys: 'hello', from: role }, 'rtc');
        notifyOpen('rtc');
      };
      if (c.open) onReady();
      else c.on('open', onReady);
      c.on('data', d => handleIncoming(d, 'rtc'));
      c.on('close', () => {
        if (closed) return;
        if (active === 'rtc') {
          active = bc && openedNotified ? 'bc' : null;
          if (!active && opts.onClose) opts.onClose('disconnected');
        }
      });
      c.on('error', err => {
        if (!closed && opts.onError && !active) opts.onError(err);
      });
    }

    if (typeof root.Peer === 'function') {
      try {
        emitStatus(role === 'host' ? '正在注册 P2P 房间...' : '正在搜索房主...');
        const peerCfg = {
          debug: 0,
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:stun.cloudflare.com:3478' },
            ],
          },
        };
        peer = role === 'host' ? new root.Peer(roomId, peerCfg) : new root.Peer(undefined, peerCfg);
        peer.on('open', () => {
          if (closed) return;
          if (role === 'host') {
            emitStatus(`房间 ${code} 已就绪，等待队友加入...`);
          } else {
            emitStatus(`正在连接房间 ${code}...`);
            bindConn(peer.connect(roomId, { reliable: true }));
          }
        });
        if (role === 'host') {
          peer.on('connection', incoming => {
            if (closed) return;
            bindConn(incoming);
          });
        }
        peer.on('error', err => {
          if (closed) return;
          if (role === 'guest' && err && err.type === 'peer-unavailable' && retries < 4 && !active) {
            retries++;
            emitStatus(`未找到房间 ${code}，重试中 (${retries}/4)...`);
            clearTimeout(retryTimer);
            retryTimer = setTimeout(() => {
              if (!closed && peer && !peer.destroyed) bindConn(peer.connect(roomId, { reliable: true }));
            }, 1400);
            return;
          }
          if (role === 'host' && err && err.type === 'unavailable-id') {
            emitStatus('房间码已被占用，请更换或重试');
          }
          if (opts.onError && !active) opts.onError(err);
        });
      } catch (err) {
        if (opts.onError && !active) opts.onError(err);
      }
    } else {
      emitStatus('仅同浏览器双标签通道可用');
    }

    pingTimer = setInterval(() => {
      if (!closed && active) sendSys({ __sys: 'ping', t: performance.now() }, active);
    }, 1500);

    function close() {
      if (closed) return;
      if (active) sendSys({ __sys: 'bye' }, active);
      closed = true;
      clearTimeout(retryTimer);
      clearInterval(pingTimer);
      if (conn) { try { conn.close(); } catch (_) {} conn = null; }
      if (peer) { try { peer.destroy(); } catch (_) {} peer = null; }
      if (bc) { try { bc.close(); } catch (_) {} bc = null; }
    }

    return {
      code,
      role,
      get connected() { return !!active; },
      get transport() { return active; },
      send,
      close,
    };
  }

  root.NeonNet = { genCode, cleanCode, createSession };
})(typeof self !== 'undefined' ? self : this);
