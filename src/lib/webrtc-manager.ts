import type { IceConfigData, WebRtcDiagnostics } from '../components/session/types';

export interface WebRtcManagerCallbacks {
  sendSignal: (payload: Record<string, unknown>) => void;
  onRemoteStream: (stream: MediaStream) => void;
  onDiagnosticsChange: (diag: WebRtcDiagnostics) => void;
  onDataChannelMessage?: (message: string) => void;
  onDataChannelStateChange?: (state: RTCDataChannelState) => void;
  onConnectionStateReport?: (state: 'connecting' | 'connected' | 'disconnected' | 'failed') => void;
}

export interface WebRtcManagerOptions {
  sessionId: string;
  localUserId: string;
  remoteUserId: string;
  iceConfig: IceConfigData;
  callbacks: WebRtcManagerCallbacks;
}

export function createInitialDiagnostics(iceConfig?: IceConfigData | null): WebRtcDiagnostics {
  return {
    peerConnectionState: 'idle',
    iceConnectionState: 'idle',
    iceGatheringState: 'idle',
    signalingState: 'idle',
    dataChannelState: 'idle',
    localCandidateType: null,
    remoteCandidateType: null,
    transportProtocol: null,
    currentRttMs: null,
    packetsLost: null,
    remoteVideoResolution: null,
    turnConfigured: iceConfig?.turnConfigured ?? false,
    turnCredentialMode: iceConfig?.credentialMode ?? 'none',
    usingRelay: false,
    lastUpdatedAt: null,
  };
}

/**
 * Production WebRTC PeerConnection Manager using Perfect Negotiation.
 * - Establishes a real peer-to-peer ICE + DTLS + SCTP connection even when cameras/mics remain OFF by default.
 * - Dynamically adds/removes camera video and microphone audio tracks only after explicit user opt-in.
 * - Performs automatic ICE restart on transient disconnects.
 * - Polls live RTCPeerConnection.getStats() for real RTT, candidate pair, relay/TURN, and packet loss diagnostics.
 */
export class WebRTCPeerManager {
  private readonly sessionId: string;
  private readonly polite: boolean;
  private readonly iceConfig: IceConfigData;
  private readonly callbacks: WebRtcManagerCallbacks;

  private pc: RTCPeerConnection | null = null;
  private remoteStream: MediaStream | null = null;
  private controlChannel: RTCDataChannel | null = null;
  private videoSender: RTCRtpSender | null = null;
  private audioSender: RTCRtpSender | null = null;

  private makingOffer = false;
  private ignoreOffer = false;
  private isSettingRemoteAnswerPending = false;
  private pendingIceCandidates: RTCIceCandidateInit[] = [];
  private closed = false;
  private statsTimer: number | null = null;
  private disconnectRestartTimer: number | null = null;
  private failedRecoveryTimer: number | null = null;
  private failedRetryTimer: number | null = null;
  private diagnostics: WebRtcDiagnostics;

  constructor(options: WebRtcManagerOptions) {
    this.sessionId = options.sessionId;
    // Deterministic Perfect Negotiation tie-breaker: lexicographically smaller userId is polite
    this.polite = options.localUserId < options.remoteUserId;
    this.iceConfig = options.iceConfig;
    this.callbacks = options.callbacks;
    this.diagnostics = createInitialDiagnostics(options.iceConfig);
  }

  public start() {
    if (this.closed || this.pc) return;

    this.remoteStream = new MediaStream();
    this.callbacks.onRemoteStream(this.remoteStream);

    const pc = new RTCPeerConnection({
      iceServers: this.iceConfig.iceServers,
      iceTransportPolicy: this.iceConfig.iceTransportPolicy,
      iceCandidatePoolSize: 4,
    });
    this.pc = pc;

    pc.onnegotiationneeded = () => {
      void this.negotiate();
    };

    pc.onicecandidate = (event) => {
      if (this.closed) return;
      if (event.candidate) {
        const json = event.candidate.toJSON();
        if (json.candidate) {
          this.callbacks.sendSignal({
            type: 'webrtc:ice_candidate',
            sessionId: this.sessionId,
            candidate: {
              candidate: json.candidate,
              sdpMid: json.sdpMid ?? null,
              sdpMLineIndex: json.sdpMLineIndex ?? null,
              usernameFragment: json.usernameFragment ?? null,
            },
          });
        }
      }
    };

    const emitRemoteStreamSnapshot = () => {
      if (this.closed || !this.remoteStream) return;
      const liveTracks = this.remoteStream.getTracks().filter((t) => t.readyState !== 'ended');
      this.callbacks.onRemoteStream(new MediaStream(liveTracks));
    };

    pc.ontrack = (event) => {
      if (this.closed || !this.remoteStream) return;
      const track = event.track;
      const existing = this.remoteStream.getTracks().find((t) => t.id === track.id);
      if (!existing) {
        this.remoteStream.addTrack(track);
      }
      track.onmute = () => {
        emitRemoteStreamSnapshot();
      };
      track.onunmute = () => {
        emitRemoteStreamSnapshot();
      };
      track.onended = () => {
        if (this.remoteStream) {
          this.remoteStream.removeTrack(track);
          emitRemoteStreamSnapshot();
        }
      };
      emitRemoteStreamSnapshot();
    };

    pc.ondatachannel = (event) => {
      this.attachDataChannel(event.channel);
    };

    pc.onicegatheringstatechange = () => {
      this.emitDiagnostics();
    };

    pc.onsignalingstatechange = () => {
      this.emitDiagnostics();
    };

    pc.oniceconnectionstatechange = () => {
      if (this.closed) return;
      this.emitDiagnostics();

      if (pc.iceConnectionState === 'disconnected') {
        this.callbacks.onConnectionStateReport?.('disconnected');
        if (this.disconnectRestartTimer === null) {
          this.disconnectRestartTimer = window.setTimeout(() => {
            this.disconnectRestartTimer = null;
            if (!this.closed && this.pc && this.pc.iceConnectionState === 'disconnected') {
              this.triggerIceRestart();
            }
          }, 3000);
        }
      } else if (pc.iceConnectionState === 'failed') {
        this.triggerIceRestart();
      } else if (
        pc.iceConnectionState === 'connected' ||
        pc.iceConnectionState === 'completed'
      ) {
        this.clearDisconnectTimer();
        this.clearFailedRecoveryTimers();
        void this.pollStats();
      }
    };

    pc.onconnectionstatechange = () => {
      if (this.closed) return;
      this.emitDiagnostics();

      const state = pc.connectionState;
      if (state === 'connecting') {
        this.callbacks.onConnectionStateReport?.('connecting');
      } else if (state === 'connected') {
        this.clearDisconnectTimer();
        this.clearFailedRecoveryTimers();
        this.callbacks.onConnectionStateReport?.('connected');
        void this.pollStats();
      } else if (state === 'disconnected') {
        this.callbacks.onConnectionStateReport?.('disconnected');
      } else if (state === 'failed') {
        // Attempt graceful ICE restart recovery first instead of terminating the live session immediately
        this.callbacks.onConnectionStateReport?.('disconnected');
        this.triggerIceRestart();
        if (this.failedRetryTimer === null) {
          this.failedRetryTimer = window.setTimeout(() => {
            this.failedRetryTimer = null;
            if (!this.closed && this.pc && this.pc.connectionState === 'failed') {
              this.triggerIceRestart();
            }
          }, 5_000);
        }
        if (this.failedRecoveryTimer === null) {
          this.failedRecoveryTimer = window.setTimeout(() => {
            this.failedRecoveryTimer = null;
            if (!this.closed && this.pc && this.pc.connectionState === 'failed') {
              this.callbacks.onConnectionStateReport?.('failed');
            }
          }, 15_000);
        }
      }
    };

    // Impolite peer creates the control DataChannel so real ICE + DTLS + SCTP connectivity
    // establishes immediately upon mutual consent even while camera & mic remain OFF by default.
    if (!this.polite) {
      const dc = pc.createDataChannel('duetbooth-control', { ordered: true });
      this.attachDataChannel(dc);
    }

    this.statsTimer = window.setInterval(() => {
      void this.pollStats();
    }, 2000);

    this.emitDiagnostics();
  }

  private attachDataChannel(channel: RTCDataChannel) {
    this.controlChannel = channel;
    channel.onopen = () => {
      this.callbacks.onDataChannelStateChange?.('open');
      this.emitDiagnostics();
    };
    channel.onclose = () => {
      this.callbacks.onDataChannelStateChange?.('closed');
      this.emitDiagnostics();
    };
    channel.onerror = () => {
      this.callbacks.onDataChannelStateChange?.(channel.readyState);
      this.emitDiagnostics();
    };
    channel.onmessage = (evt) => {
      if (typeof evt.data === 'string') {
        this.callbacks.onDataChannelMessage?.(evt.data);
      }
    };
  }

  public getDataChannelState(): RTCDataChannelState | 'idle' {
    return this.controlChannel?.readyState ?? 'idle';
  }

  public sendDataChannelMessage(payload: string): boolean {
    if (this.controlChannel && this.controlChannel.readyState === 'open') {
      try {
        this.controlChannel.send(payload);
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  public sendControlPing(payload: string): boolean {
    return this.sendDataChannelMessage(payload);
  }

  private async negotiate(iceRestart = false) {
    if (this.closed || !this.pc || this.makingOffer) return;
    try {
      this.makingOffer = true;
      const offer = await this.pc.createOffer(iceRestart ? { iceRestart: true } : undefined);
      if (this.closed || !this.pc) return;
      await this.pc.setLocalDescription(offer);
      if (this.pc.localDescription?.sdp) {
        this.callbacks.sendSignal({
          type: 'webrtc:offer',
          sessionId: this.sessionId,
          sdp: {
            type: 'offer',
            sdp: this.pc.localDescription.sdp,
          },
        });
      }
    } catch (err) {
      console.error('WebRTC negotiation error:', err);
    } finally {
      this.makingOffer = false;
      this.emitDiagnostics();
    }
  }

  public async handleRemoteDescription(description: RTCSessionDescriptionInit) {
    if (this.closed || !this.pc) return;
    try {
      if (description.type === 'answer' && this.pc.signalingState !== 'have-local-offer') {
        return;
      }

      const readyForOffer =
        !this.makingOffer &&
        (this.pc.signalingState === 'stable' || this.isSettingRemoteAnswerPending);
      const offerCollision = description.type === 'offer' && !readyForOffer;

      this.ignoreOffer = !this.polite && offerCollision;
      if (this.ignoreOffer) {
        return;
      }

      this.isSettingRemoteAnswerPending = description.type === 'answer';
      await this.pc.setRemoteDescription(description);
      this.isSettingRemoteAnswerPending = false;

      // Flush queued ICE candidates once remote description is applied
      while (this.pendingIceCandidates.length > 0 && !this.closed && this.pc) {
        const candidate = this.pendingIceCandidates.shift();
        if (candidate) {
          try {
            await this.pc.addIceCandidate(candidate);
          } catch {
            // Ignore stale candidates during renegotiation
          }
        }
      }

      if (description.type === 'offer') {
        const answer = await this.pc.createAnswer();
        if (this.closed || !this.pc) return;
        await this.pc.setLocalDescription(answer);
        if (this.pc.localDescription?.sdp) {
          this.callbacks.sendSignal({
            type: 'webrtc:answer',
            sessionId: this.sessionId,
            sdp: {
              type: 'answer',
              sdp: this.pc.localDescription.sdp,
            },
          });
        }
      }
    } catch (err) {
      console.error('Failed to apply remote SDP description:', err);
    } finally {
      this.isSettingRemoteAnswerPending = false;
      this.emitDiagnostics();
    }
  }

  public async handleRemoteIceCandidate(candidate: RTCIceCandidateInit) {
    if (this.closed || !this.pc) return;
    if (!this.pc.remoteDescription) {
      this.pendingIceCandidates.push(candidate);
      return;
    }
    try {
      await this.pc.addIceCandidate(candidate);
    } catch (err) {
      if (!this.ignoreOffer) {
        console.error('Failed to add remote ICE candidate:', err);
      }
    }
  }

  public triggerIceRestart() {
    if (this.closed || !this.pc) return;
    if (!this.polite) {
      void this.negotiate(true);
    } else {
      this.callbacks.sendSignal({
        type: 'webrtc:ice_restart',
        sessionId: this.sessionId,
      });
    }
  }

  public handlePeerIceRestartRequest() {
    if (!this.polite && !this.closed && this.pc) {
      void this.negotiate(true);
    }
  }

  private ensureTransceiverSendRecv(sender: RTCRtpSender) {
    if (!this.pc || typeof this.pc.getTransceivers !== 'function') return;
    try {
      const transceiver = this.pc.getTransceivers().find((t) => t.sender === sender);
      if (transceiver && (transceiver.direction === 'recvonly' || transceiver.direction === 'inactive')) {
        transceiver.direction = 'sendrecv';
      }
    } catch {
      // Ignore if browser restricts transceiver direction mutation
    }
  }

  /**
   * Attaches, replaces, or mutes (via replaceTrack(null)) an explicit local camera video track.
   * Keeping the sender alive avoids SDP renegotiation collisions and ensures the remote peer
   * immediately receives frames again when the user turns their camera off and back on.
   */
  public async setVideoTrack(track: MediaStreamTrack | null, stream: MediaStream | null) {
    if (this.closed || !this.pc) return;
    if (track && stream) {
      if (this.videoSender) {
        this.ensureTransceiverSendRecv(this.videoSender);
        await this.videoSender.replaceTrack(track);
      } else {
        this.videoSender = this.pc.addTrack(track, stream);
      }
    } else if (this.videoSender) {
      try {
        await this.videoSender.replaceTrack(null);
      } catch {
        // Fallback only if replaceTrack(null) is unsupported
        try {
          this.pc.removeTrack(this.videoSender);
        } catch {
          // Ignore if sender already detached
        }
        this.videoSender = null;
      }
    }
  }

  /**
   * Attaches, replaces, or mutes (via replaceTrack(null)) an explicit local microphone audio track.
   */
  public async setAudioTrack(track: MediaStreamTrack | null, stream: MediaStream | null) {
    if (this.closed || !this.pc) return;
    if (track && stream) {
      if (this.audioSender) {
        this.ensureTransceiverSendRecv(this.audioSender);
        await this.audioSender.replaceTrack(track);
      } else {
        this.audioSender = this.pc.addTrack(track, stream);
      }
    } else if (this.audioSender) {
      try {
        await this.audioSender.replaceTrack(null);
      } catch {
        try {
          this.pc.removeTrack(this.audioSender);
        } catch {
          // Ignore if sender already detached
        }
        this.audioSender = null;
      }
    }
  }

  private async pollStats() {
    if (this.closed || !this.pc) return;
    try {
      const stats = await this.pc.getStats();
      let selectedPair: Record<string, unknown> | null = null;
      const localCandidates = new Map<string, Record<string, unknown>>();
      const remoteCandidates = new Map<string, Record<string, unknown>>();
      let packetsLost: number | null = null;
      let remoteVideoRes: string | null = null;

      stats.forEach((report) => {
        const r = report as unknown as Record<string, unknown>;
        if (r.type === 'local-candidate' && typeof r.id === 'string') {
          localCandidates.set(r.id, r);
        } else if (r.type === 'remote-candidate' && typeof r.id === 'string') {
          remoteCandidates.set(r.id, r);
        } else if (
          r.type === 'candidate-pair' &&
          (r.selected === true || r.state === 'succeeded')
        ) {
          if (!selectedPair || r.selected === true) {
            selectedPair = r;
          }
        } else if (r.type === 'inbound-rtp') {
          if (typeof r.packetsLost === 'number') {
            packetsLost = (packetsLost ?? 0) + r.packetsLost;
          }
          if (
            r.kind === 'video' &&
            typeof r.frameWidth === 'number' &&
            typeof r.frameHeight === 'number' &&
            r.frameWidth > 0
          ) {
            remoteVideoRes = `${r.frameWidth}×${r.frameHeight}`;
          }
        }
      });

      const pair = selectedPair as Record<string, unknown> | null;
      const localCand =
        pair && typeof pair.localCandidateId === 'string'
          ? localCandidates.get(pair.localCandidateId)
          : undefined;
      const remoteCand =
        pair && typeof pair.remoteCandidateId === 'string'
          ? remoteCandidates.get(pair.remoteCandidateId)
          : undefined;

      const localType = typeof localCand?.candidateType === 'string' ? localCand.candidateType : null;
      const remoteType =
        typeof remoteCand?.candidateType === 'string' ? remoteCand.candidateType : null;
      const protocol = typeof localCand?.protocol === 'string' ? localCand.protocol : null;
      const rttSec =
        pair && typeof pair.currentRoundTripTime === 'number'
          ? pair.currentRoundTripTime
          : null;

      this.diagnostics = {
        ...this.diagnostics,
        peerConnectionState: this.pc.connectionState,
        iceConnectionState: this.pc.iceConnectionState,
        iceGatheringState: this.pc.iceGatheringState,
        signalingState: this.pc.signalingState,
        dataChannelState: this.controlChannel?.readyState ?? 'idle',
        localCandidateType: localType,
        remoteCandidateType: remoteType,
        transportProtocol: protocol,
        currentRttMs: rttSec !== null ? Math.round(rttSec * 1000) : null,
        packetsLost,
        remoteVideoResolution: remoteVideoRes,
        usingRelay: localType === 'relay' || remoteType === 'relay',
        lastUpdatedAt: Date.now(),
      };
      this.callbacks.onDiagnosticsChange(this.diagnostics);
    } catch {
      // Ignore transient stats errors while closing
    }
  }

  private emitDiagnostics() {
    if (!this.pc) return;
    this.diagnostics = {
      ...this.diagnostics,
      peerConnectionState: this.pc.connectionState,
      iceConnectionState: this.pc.iceConnectionState,
      iceGatheringState: this.pc.iceGatheringState,
      signalingState: this.pc.signalingState,
      dataChannelState: this.controlChannel?.readyState ?? 'idle',
      lastUpdatedAt: Date.now(),
    };
    this.callbacks.onDiagnosticsChange(this.diagnostics);
  }

  private clearDisconnectTimer() {
    if (this.disconnectRestartTimer !== null) {
      window.clearTimeout(this.disconnectRestartTimer);
      this.disconnectRestartTimer = null;
    }
  }

  private clearFailedRecoveryTimers() {
    if (this.failedRetryTimer !== null) {
      window.clearTimeout(this.failedRetryTimer);
      this.failedRetryTimer = null;
    }
    if (this.failedRecoveryTimer !== null) {
      window.clearTimeout(this.failedRecoveryTimer);
      this.failedRecoveryTimer = null;
    }
  }

  public close() {
    this.closed = true;
    this.clearDisconnectTimer();
    this.clearFailedRecoveryTimers();
    if (this.statsTimer !== null) {
      window.clearInterval(this.statsTimer);
      this.statsTimer = null;
    }
    this.pendingIceCandidates = [];
    if (this.controlChannel) {
      try {
        this.controlChannel.close();
      } catch {
        // Ignore
      }
      this.controlChannel = null;
    }
    if (this.pc) {
      try {
        this.pc.close();
      } catch {
        // Ignore
      }
      this.pc = null;
    }
    if (this.remoteStream) {
      for (const t of this.remoteStream.getTracks()) {
        try {
          t.stop();
        } catch {
          // Ignore
        }
      }
      this.remoteStream = null;
    }
    this.videoSender = null;
    this.audioSender = null;
  }
}
