/* NEON SURVIVOR: AI-CHAN SURVIVOR — 4人星型 P2P 联机传输层 (WebRTC PeerJS + 同浏览器 BroadcastChannel 回退) */
(function (root) {
  'use strict';

  const PREFIX = 'neon-aichan-v5-';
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
    let bc = null;
    let peer = null;
    let retryTimer = null;
    let pingTimer = null;
    let retries = 0;

    // Host state (up to 3 guests: slots 1, 2, 3 -> 2P, 3P, 4P)
    const guests = new Map(); // sid -> { sid, slot, peerId, via, conn, ping }

    // Guest state
    let guestVia = null;
    let guestConn = null;
    let guestSlot = 0;
    let guestOpened = false;

    // Live WebRTC Voice state
    let myPeerId = null;
    let knownPeers = []; // [{ slot, peerId }]
    let localStream = null;
    let voiceOn = false;
    const mediaCalls = new Map(); // remotePeerId -> MediaConnection
    const remoteAudios = new Map(); // remotePeerId -> HTMLAudioElement
    const voiceStates = {}; // slot -> { on, speaking }
    let audioMonCtx = null, monTimer = null, resumeBound = false;

    const mySlotNum = () => (role === 'host' ? 0 : (guestSlot || 1));
    const emitStatus = txt => { if (!closed && opts.onStatus) opts.onStatus(txt); };
    const connectedSlots = () => Array.from(guests.values()).map(g => g.slot).sort((a, b) => a - b);

    function emitVoiceState() {
      if (!closed && opts.onVoiceState) opts.onVoiceState(Object.assign({}, voiceStates), voiceOn);
    }

    function retryRemoteAudios() {
      for (const el of remoteAudios.values()) {
        if (el.paused) el.play().catch(() => {});
      }
    }

    function attachRemoteAudio(remoteId, stream) {
      if (closed || typeof document === 'undefined' || !stream) return;
      let el = remoteAudios.get(remoteId);
      if (!el) {
        el = document.createElement('audio');
        el.autoplay = true;
        el.playsInline = true;
        el.style.display = 'none';
        document.body && document.body.appendChild(el);
        remoteAudios.set(remoteId, el);
      }
      el.srcObject = stream;
      el.play().catch(() => {});
      if (!resumeBound && typeof window !== 'undefined') {
        resumeBound = true;
        window.addEventListener('pointerdown', retryRemoteAudios, { passive: true });
        window.addEventListener('keydown', retryRemoteAudios, { passive: true });
      }
    }

    function removeRemoteAudio(remoteId) {
      const el = remoteAudios.get(remoteId);
      if (!el) return;
      try { el.srcObject = null; el.remove(); } catch (_) {}
      remoteAudios.delete(remoteId);
    }

    function bindMediaCall(call) {
      if (!call || closed) return;
      const rid = call.peer;
      const prev = mediaCalls.get(rid);
      if (prev && prev !== call) { try { prev.close(); } catch (_) {} }
      mediaCalls.set(rid, call);
      call.on('stream', st => attachRemoteAudio(rid, st));
      call.on('close', () => {
        if (mediaCalls.get(rid) === call) mediaCalls.delete(rid);
        removeRemoteAudio(rid);
      });
      call.on('error', () => {
        if (mediaCalls.get(rid) === call) mediaCalls.delete(rid);
        removeRemoteAudio(rid);
      });
    }

    function broadcastPeerList() {
      if (role !== 'host') return;
      const peers = [{ slot: 0, peerId: myPeerId }];
      for (const g of guests.values()) peers.push({ slot: g.slot, peerId: g.peerId || null });
      knownPeers = peers;
      for (const g of guests.values()) sendSys({ __sys: 'peerList', to: g.sid, peers }, g.via, g.conn);
      syncVoiceCalls();
    }

    function syncVoiceCalls() {
      if (!voiceOn || !localStream || !peer || peer.destroyed || closed) return;
      const ms = mySlotNum();
      const targets = role === 'host'
        ? Array.from(guests.values()).filter(g => g.peerId).map(g => ({ slot: g.slot, peerId: g.peerId }))
        : knownPeers.filter(p => p.slot !== ms && p.peerId);
      if (role === 'guest' && targets.length === 0) targets.push({ slot: 0, peerId: roomId });
      for (const t of targets) {
        if (!t.peerId || t.peerId === myPeerId || mediaCalls.has(t.peerId)) continue;
        try {
          const call = peer.call(t.peerId, localStream, { metadata: { slot: ms } });
          if (call) bindMediaCall(call);
        } catch (_) {}
      }
    }

    function broadcastVoiceState(speaking) {
      const slot = mySlotNum();
      voiceStates[slot] = { on: voiceOn, speaking: !!(voiceOn && speaking) };
      emitVoiceState();
      if (role === 'host') {
        for (const g of guests.values()) sendSys({ __sys: 'voiceState', to: g.sid, slot, on: voiceOn, speaking: !!(voiceOn && speaking) }, g.via, g.conn);
      } else if (guestVia) {
        sendSys({ __sys: 'voiceState', slot, on: voiceOn, speaking: !!(voiceOn && speaking) }, guestVia, guestConn);
      }
    }

    function startSpeakingMonitor(stream) {
      stopSpeakingMonitor();
      const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
      if (!AC) return;
      try {
        audioMonCtx = new AC();
        const src = audioMonCtx.createMediaStreamSource(stream);
        const an = audioMonCtx.createAnalyser();
        an.fftSize = 256;
        src.connect(an);
        const buf = new Uint8Array(an.frequencyBinCount);
        let prevSp = false;
        monTimer = setInterval(() => {
          if (!voiceOn || closed) return;
          an.getByteTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
          const rms = Math.sqrt(sum / buf.length);
          const sp = rms > 0.032;
          if (sp !== prevSp) { prevSp = sp; broadcastVoiceState(sp); }
        }, 160);
      } catch (_) {}
    }

    function stopSpeakingMonitor() {
      clearInterval(monTimer); monTimer = null;
      if (audioMonCtx) { try { audioMonCtx.close(); } catch (_) {} audioMonCtx = null; }
    }

    async function setVoice(enable) {
      if (closed) return false;
      if (!enable) {
        voiceOn = false;
        stopSpeakingMonitor();
        if (localStream) {
          for (const tr of localStream.getTracks()) try { tr.stop(); } catch (_) {}
          localStream = null;
        }
        for (const [rid, call] of mediaCalls.entries()) {
          if (call && call._localStream) { try { call.close(); } catch (_) {} mediaCalls.delete(rid); }
        }
        broadcastVoiceState(false);
        return false;
      }
      if (voiceOn && localStream) { syncVoiceCalls(); return true; }
      if (!root.navigator || !root.navigator.mediaDevices || !root.navigator.mediaDevices.getUserMedia) {
        if (opts.onVoiceError) opts.onVoiceError(new Error('no_mic_api'));
        return false;
      }
      try {
        localStream = await root.navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
        voiceOn = true;
        startSpeakingMonitor(localStream);
        broadcastVoiceState(false);
        syncVoiceCalls();
        return true;
      } catch (err) {
        voiceOn = false;
        if (opts.onVoiceError) opts.onVoiceError(err);
        return false;
      }
    }

    function sendRaw(pkt, via, targetConn) {
      if (closed) return;
      if (via === 'rtc' && targetConn && targetConn.open) {
        try { targetConn.send(pkt); } catch (_) {}
      } else if (via === 'bc' && bc) {
        try { bc.postMessage(pkt); } catch (_) {}
      }
    }

    function sendSys(payload, via, targetConn) {
      sendRaw(Object.assign({ __sid: mySid }, payload), via, targetConn);
    }

    function allocSlot() {
      const used = new Set(Array.from(guests.values()).map(g => g.slot));
      for (const s of [1, 2, 3]) if (!used.has(s)) return s;
      return 0;
    }

    function removeGuest(sid, reason) {
      const g = guests.get(sid);
      if (!g) return;
      guests.delete(sid);
      delete voiceStates[g.slot];
      if (g.peerId) {
        const mc = mediaCalls.get(g.peerId);
        if (mc) { try { mc.close(); } catch (_) {} mediaCalls.delete(g.peerId); }
        removeRemoteAudio(g.peerId);
      }
      const slots = connectedSlots();
      broadcastPeerList();
      emitVoiceState();
      if (opts.onPeerLeave) opts.onPeerLeave(g.slot, reason || 'left', slots);
      if (opts.onPeerChange) opts.onPeerChange(slots);
      if (guests.size === 0 && opts.onClose) opts.onClose(reason || 'all_left');
    }

    function handleHostMsg(msg, via, srcConn) {
      const sid = msg.__sid;
      if (msg.__sys === 'hello') {
        let g = guests.get(sid);
        if (!g) {
          const slot = allocSlot();
          if (!slot) {
            sendSys({ __sys: 'roomFull', to: sid }, via, srcConn);
            return;
          }
          g = { sid, slot, peerId: msg.peerId || (srcConn && srcConn.peer) || null, via, conn: srcConn || null };
          guests.set(sid, g);
          sendSys({ __sys: 'helloAck', to: sid, slot, peerId: myPeerId }, via, srcConn);
          const slots = connectedSlots();
          emitStatus(`已接入 ${slots.length} 位队友 (${slots.map(s => (s + 1) + 'P').join(' / ')})`);
          if (opts.onOpen) opts.onOpen(via, g.slot);
          if (opts.onPeerJoin) opts.onPeerJoin(g.slot, via, slots);
          if (opts.onPeerChange) opts.onPeerChange(slots);
          broadcastPeerList();
        } else {
          if (via === 'rtc') { g.via = 'rtc'; g.conn = srcConn; }
          if (msg.peerId || (srcConn && srcConn.peer)) g.peerId = msg.peerId || srcConn.peer;
          sendSys({ __sys: 'helloAck', to: sid, slot: g.slot, peerId: myPeerId }, g.via, g.conn);
          broadcastPeerList();
        }
        return;
      }
      const g = guests.get(sid);
      if (!g) return;
      if (msg.__sys === 'peerIdUpdate') {
        if (msg.peerId) { g.peerId = msg.peerId; broadcastPeerList(); }
        return;
      }
      if (msg.__sys === 'voiceState') {
        voiceStates[g.slot] = { on: !!msg.on, speaking: !!msg.speaking };
        emitVoiceState();
        for (const og of guests.values()) {
          if (og.sid !== sid) sendSys({ __sys: 'voiceState', to: og.sid, slot: g.slot, on: !!msg.on, speaking: !!msg.speaking }, og.via, og.conn);
        }
        return;
      }
      if (g.via === 'rtc' && via !== 'rtc') return;
      if (msg.__sys === 'ping') {
        sendSys({ __sys: 'pong', to: sid, t: msg.t }, g.via, g.conn);
        return;
      }
      if (msg.__sys === 'pong') {
        const rtt = Math.max(1, Math.round(performance.now() - msg.t));
        g.ping = rtt;
        if (opts.onPing) opts.onPing(rtt, g.slot);
        return;
      }
      if (msg.__sys === 'bye') {
        removeGuest(sid, 'peer_left');
        return;
      }
      if (opts.onMessage) opts.onMessage(msg, g.slot);
    }

    function handleGuestMsg(msg, via) {
      if (msg.to && msg.to !== mySid) return;
      if (guestVia === 'rtc' && via !== 'rtc') return;
      if (msg.__sys === 'roomFull') {
        emitStatus('房间已满（最多 4 人联机）');
        if (opts.onError) opts.onError(new Error('room_full'));
        close();
        return;
      }
      if (msg.__sys === 'helloAck') {
        guestVia = guestVia === 'rtc' ? 'rtc' : via;
        if (msg.slot) guestSlot = msg.slot;
        if (msg.peerId && !knownPeers.some(p => p.slot === 0)) knownPeers.push({ slot: 0, peerId: msg.peerId });
        if (!guestOpened) {
          guestOpened = true;
          emitStatus(guestVia === 'rtc' ? `P2P 直连成功 · 你是 ${(guestSlot + 1)}P` : `同机多标签直连 · 你是 ${(guestSlot + 1)}P`);
          if (opts.onOpen) opts.onOpen(guestVia, guestSlot);
        }
        if (voiceOn) broadcastVoiceState(false);
        return;
      }
      if (msg.__sys === 'peerList' && Array.isArray(msg.peers)) {
        knownPeers = msg.peers;
        syncVoiceCalls();
        return;
      }
      if (msg.__sys === 'voiceState') {
        voiceStates[msg.slot] = { on: !!msg.on, speaking: !!msg.speaking };
        emitVoiceState();
        return;
      }
      if (msg.__sys === 'ping') {
        sendSys({ __sys: 'pong', t: msg.t }, guestVia, guestConn);
        return;
      }
      if (msg.__sys === 'pong') {
        const rtt = Math.max(1, Math.round(performance.now() - msg.t));
        if (opts.onPing) opts.onPing(rtt, guestSlot);
        return;
      }
      if (msg.__sys === 'bye') {
        if (opts.onClose) opts.onClose('host_left');
        return;
      }
      if (opts.onMessage) opts.onMessage(msg, 0);
    }

    function handleIncoming(msg, via, srcConn) {
      if (closed || !msg || typeof msg !== 'object' || msg.__sid === mySid) return;
      if (role === 'host') handleHostMsg(msg, via, srcConn);
      else handleGuestMsg(msg, via);
    }

    function send(data, targetSlot) {
      if (closed) return false;
      const pkt = Object.assign({ __sid: mySid }, data);
      if (role === 'host') {
        if (guests.size === 0) return false;
        let sent = false;
        const sentBc = false;
        for (const g of guests.values()) {
          if (targetSlot != null && g.slot !== targetSlot) continue;
          if (g.via === 'rtc' && g.conn && g.conn.open) {
            try { g.conn.send(pkt); sent = true; } catch (_) {}
          } else if (g.via === 'bc' && bc && (!sentBc || targetSlot != null)) {
            try { bc.postMessage(Object.assign({ to: g.sid }, pkt)); sent = true; } catch (_) {}
          }
        }
        return sent;
      }
      if (!guestVia) return false;
      sendRaw(pkt, guestVia, guestConn);
      return true;
    }

    if (typeof root.BroadcastChannel === 'function') {
      try {
        bc = new root.BroadcastChannel(roomId);
        bc.onmessage = ev => handleIncoming(ev.data, 'bc', null);
        if (role === 'guest') sendSys({ __sys: 'hello', from: 'guest', peerId: myPeerId }, 'bc', null);
      } catch (_) { bc = null; }
    }

    function bindHostRtc(c) {
      if (closed) { try { c.close(); } catch (_) {} return; }
      c.on('open', () => { if (!closed) sendSys({ __sys: 'hello', from: 'host' }, 'rtc', c); });
      c.on('data', d => handleIncoming(d, 'rtc', c));
      c.on('close', () => {
        if (closed) return;
        for (const [sid, g] of guests.entries()) {
          if (g.conn === c) { removeGuest(sid, 'disconnected'); break; }
        }
      });
    }

    function bindGuestRtc(c) {
      if (closed) { try { c.close(); } catch (_) {} return; }
      if (guestConn && guestConn !== c) { try { guestConn.close(); } catch (_) {} }
      guestConn = c;
      const onReady = () => {
        guestVia = 'rtc';
        sendSys({ __sys: 'hello', from: 'guest', peerId: myPeerId }, 'rtc', c);
      };
      if (c.open) onReady();
      else c.on('open', onReady);
      c.on('data', d => handleIncoming(d, 'rtc', c));
      c.on('close', () => {
        if (closed) return;
        if (guestVia === 'rtc') {
          guestVia = bc && guestOpened ? 'bc' : null;
          if (!guestVia && opts.onClose) opts.onClose('disconnected');
        }
      });
      c.on('error', err => {
        if (!closed && opts.onError && !guestVia) opts.onError(err);
      });
    }

    if (typeof root.Peer === 'function') {
      try {
        emitStatus(role === 'host' ? '正在注册 4 人 P2P 房间...' : '正在搜索房主...');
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
        peer.on('open', id => {
          if (closed) return;
          myPeerId = id;
          if (role === 'host') {
            emitStatus(`房间 ${code} 已就绪，最多支持 4 人联机...`);
            broadcastPeerList();
          } else {
            if (guestVia) sendSys({ __sys: 'peerIdUpdate', peerId: myPeerId }, guestVia, guestConn);
            emitStatus(`正在连接房间 ${code}...`);
            bindGuestRtc(peer.connect(roomId, { reliable: true }));
          }
        });
        peer.on('call', call => {
          if (closed) { try { call.close(); } catch (_) {} return; }
          try { call.answer(voiceOn && localStream ? localStream : undefined); }
          catch (_) { try { call.answer(); } catch (__) {} }
          bindMediaCall(call);
        });
        if (role === 'host') {
          peer.on('connection', incoming => { if (!closed) bindHostRtc(incoming); });
        }
        peer.on('error', err => {
          if (closed) return;
          if (role === 'guest' && err && err.type === 'peer-unavailable' && retries < 4 && !guestVia) {
            retries++;
            emitStatus(`未找到房间 ${code}，重试中 (${retries}/4)...`);
            clearTimeout(retryTimer);
            retryTimer = setTimeout(() => {
              if (!closed && peer && !peer.destroyed) bindGuestRtc(peer.connect(roomId, { reliable: true }));
            }, 1400);
            return;
          }
          if (role === 'host' && err && err.type === 'unavailable-id') emitStatus('房间码已被占用，请更换或重试');
          if (opts.onError && !guestVia && guests.size === 0) opts.onError(err);
        });
      } catch (err) {
        if (opts.onError && !guestVia && guests.size === 0) opts.onError(err);
      }
    } else {
      emitStatus('仅同浏览器多标签通道可用');
    }

    pingTimer = setInterval(() => {
      if (closed) return;
      const now = performance.now();
      if (role === 'host') {
        for (const g of guests.values()) sendSys({ __sys: 'ping', to: g.sid, t: now }, g.via, g.conn);
      } else if (guestVia) {
        sendSys({ __sys: 'ping', t: now }, guestVia, guestConn);
      }
    }, 1500);

    function close() {
      if (closed) return;
      if (role === 'host') {
        for (const g of guests.values()) sendSys({ __sys: 'bye', to: g.sid }, g.via, g.conn);
        guests.clear();
      } else if (guestVia) {
        sendSys({ __sys: 'bye' }, guestVia, guestConn);
      }
      closed = true;
      clearTimeout(retryTimer);
      clearInterval(pingTimer);
      stopSpeakingMonitor();
      voiceOn = false;
      if (localStream) {
        for (const tr of localStream.getTracks()) try { tr.stop(); } catch (_) {}
        localStream = null;
      }
      for (const call of mediaCalls.values()) try { call.close(); } catch (_) {}
      mediaCalls.clear();
      for (const rid of Array.from(remoteAudios.keys())) removeRemoteAudio(rid);
      if (resumeBound && typeof window !== 'undefined') {
        window.removeEventListener('pointerdown', retryRemoteAudios);
        window.removeEventListener('keydown', retryRemoteAudios);
      }
      if (guestConn) { try { guestConn.close(); } catch (_) {} guestConn = null; }
      if (peer) { try { peer.destroy(); } catch (_) {} peer = null; }
      if (bc) { try { bc.close(); } catch (_) {} bc = null; }
    }

    return {
      code,
      role,
      get connected() { return role === 'host' ? guests.size > 0 : !!guestVia; },
      get slots() { return connectedSlots(); },
      get slot() { return guestSlot; },
      get voiceOn() { return voiceOn; },
      get voiceStates() { return Object.assign({}, voiceStates); },
      setVoice,
      send,
      close,
    };
  }

  root.NeonNet = { genCode, cleanCode, createSession };
})(typeof self !== 'undefined' ? self : this);
