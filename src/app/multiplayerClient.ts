import { NETWORK_PROTOCOL_VERSION, type ClientPacket, type MultiplayerStatus, type ServerPacket } from "../sim-api/networkProtocol";
import type { SimClient, SimSnapshot } from "../worker/simClient";

export interface MultiplayerClientOptions {
  readonly sim: SimClient;
  readonly onSnapshot: (snapshot: SimSnapshot) => void;
  readonly onStatus: (status: MultiplayerStatus) => void;
}

interface PendingRequest {
  readonly resolve: (packet: ServerPacket) => void;
  readonly reject: (error: Error) => void;
  readonly timer: number;
}

/** Taşıma olaylarını worker aynasına sıralı uygular; online tick otoritesi sunucudadır. */
export class MultiplayerClient {
  private socket: WebSocket | null = null;
  private state: MultiplayerStatus["state"] = "disconnected";
  private roomCode = "";
  private resumeToken = "";
  private sequence = 0;
  private latestHash = "";
  private peerStatus = "diğer oyuncu bekleniyor";
  private requestSequence = 0;
  private processing = Promise.resolve();
  private keepaliveTimer: number | null = null;
  private readonly requests = new Map<string, PendingRequest>();

  constructor(private readonly options: MultiplayerClientOptions) {}

  get inRoom(): boolean {
    return this.state === "in-room";
  }

  get sessionActive(): boolean {
    return this.roomCode !== "";
  }

  async createRoom(url: string): Promise<void> {
    await this.connect(url);
    await this.request({ type: "room.create", requestId: this.nextRequestId() });
  }

  async joinRoom(url: string, roomCode: string): Promise<void> {
    await this.connect(url);
    await this.request({ type: "room.join", requestId: this.nextRequestId(), roomCode: roomCode.trim() });
  }

  async resumeRoom(url: string): Promise<void> {
    if (this.roomCode === "" || this.resumeToken === "") throw new Error("Bu tarayıcıda devam ettirilecek oda yok");
    await this.connect(url);
    await this.request({ type: "room.resume", requestId: this.nextRequestId(), roomCode: this.roomCode, resumeToken: this.resumeToken });
  }

  async submit(command: unknown): Promise<void> {
    if (!this.inRoom) throw new Error("Önce çevrimiçi odaya bağlanın");
    const packet = await this.request({ type: "command.submit", requestId: this.nextRequestId(), command });
    if (packet.type !== "command.result" || !packet.accepted) {
      throw new Error(packet.type === "command.result" ? `${packet.code ?? "komut_rejected"}: ${packet.detail ?? "komut reddedildi"}` : "komut yanıtı geçersiz");
    }
  }

  close(): void {
    this.socket?.close();
    this.socket = null;
    if (this.keepaliveTimer !== null) window.clearInterval(this.keepaliveTimer);
    this.keepaliveTimer = null;
    this.setStatus("disconnected", "bağlantı kapatıldı");
    for (const pending of this.requests.values()) {
      window.clearTimeout(pending.timer);
      pending.reject(new Error("Sunucu bağlantısı kapandı"));
    }
    this.requests.clear();
  }

  async leaveRoom(): Promise<void> {
    if (this.inRoom) {
      try { await this.request({ type: "room.leave", requestId: this.nextRequestId() }); }
      catch { /* Kopuk oturumda sunucu üyeliği reconnect süresi bitince temizler. */ }
    }
    this.roomCode = "";
    this.resumeToken = "";
    this.close();
  }

  private connect(url: string): Promise<void> {
    if (this.socket?.readyState === WebSocket.OPEN) return Promise.resolve();
    if (this.socket?.readyState === WebSocket.CONNECTING) return new Promise((resolve, reject) => {
      const wait = window.setInterval(() => {
        if (this.socket?.readyState === WebSocket.OPEN) { window.clearInterval(wait); resolve(); }
        else if (this.socket === null || this.socket.readyState === WebSocket.CLOSED) { window.clearInterval(wait); reject(new Error("Sunucuya bağlanılamadı")); }
      }, 50);
    });
    let target: URL;
    try { target = new URL(url); } catch { throw new Error("Sunucu adresi URL olmalı"); }
    if (!(["ws:", "wss:"].includes(target.protocol)) || target.pathname !== "/multiplayer") throw new Error("Adres ws(s)://host:port/multiplayer biçiminde olmalı");
    if (location.protocol === "https:" && target.protocol !== "wss:") throw new Error("HTTPS sayfasında güvenli WSS adresi gerekir");
    this.setStatus("connecting", "sunucu başlatılıyor veya bağlanıyor");
    this.socket = new WebSocket(target);
    return new Promise((resolve, reject) => {
      const socket = this.socket!;
      const timer = window.setTimeout(() => { socket.close(); reject(new Error("Sunucu 90 saniyede bağlanmadı")); }, 90000);
      socket.addEventListener("open", () => {
        window.clearTimeout(timer);
        this.setStatus("connected", "sunucuya bağlandı");
        this.keepaliveTimer = window.setInterval(() => {
          if (this.socket?.readyState === WebSocket.OPEN) {
            void this.request({ type: "session.ping", requestId: this.nextRequestId() }).catch(() => this.socket?.close());
          }
        }, 60000);
        resolve();
      }, { once: true });
      socket.addEventListener("error", () => { window.clearTimeout(timer); this.setStatus("disconnected", "sunucu bağlantı hatası"); reject(new Error("Sunucu bağlantı hatası")); }, { once: true });
      socket.addEventListener("close", () => {
        if (this.keepaliveTimer !== null) window.clearInterval(this.keepaliveTimer);
        this.keepaliveTimer = null;
        this.setStatus("disconnected", "sunucu bağlantısı kesildi");
        for (const pending of this.requests.values()) { window.clearTimeout(pending.timer); pending.reject(new Error("Sunucu bağlantısı kesildi")); }
        this.requests.clear();
      });
      socket.addEventListener("message", (event) => {
        this.processing = this.processing.then(() => this.handleMessage(event.data)).catch((error: unknown) => {
          this.setStatus(this.inRoom ? "in-room" : "connected", error instanceof Error ? error.message : "ağ paketi işlenemedi");
        });
      });
    });
  }

  private async handleMessage(data: unknown): Promise<void> {
    if (typeof data !== "string" || new TextEncoder().encode(data).byteLength > 5 * 1024 * 1024) throw new Error("Sunucu paketi sınırı aştı");
    const packet = JSON.parse(data) as ServerPacket;
    if (packet.type === "room.joined") {
      if (packet.protocolVersion !== NETWORK_PROTOCOL_VERSION) throw new Error("Sunucu protokol sürümü uyumsuz");
      this.roomCode = packet.roomCode;
      this.resumeToken = packet.resumeToken;
      this.sequence = packet.sequence;
      this.latestHash = packet.hash;
      this.peerStatus = "diğer oyuncu bekleniyor";
      this.setStatus("in-room", `oda: ${packet.roomCode} · ${this.peerStatus}`);
      const snapshot = await this.options.sim.sync(packet.state);
      if (snapshot.hash !== packet.hash || snapshot.tick !== packet.tick) throw new Error("sunucu başlangıç durumu eşleşmiyor");
      this.latestTick = packet.tick;
      this.options.onSnapshot(snapshot);
      this.resolveRequest(packet.requestId, packet);
    } else if (packet.type === "command.accepted") {
      if (packet.sequence !== this.sequence + 1) throw new Error("komut sıra numarası atlandı; yeniden bağlanın");
      const snapshot = await this.options.sim.enqueue([packet.command]);
      if (snapshot.hash !== packet.hash) throw new Error("şehir durumu eşleşmiyor; yeniden bağlanın");
      this.sequence = packet.sequence;
      this.latestHash = snapshot.hash;
      this.setStatus("in-room", `oda: ${this.roomCode} · ${this.peerStatus} · komut sırası ${this.sequence}`);
      this.options.onSnapshot(snapshot);
    } else if (packet.type === "room.clock") {
      const ticks = packet.tick - this.latestTick;
      if (ticks < 0 || ticks > 120) throw new Error("sunucu saati beklenmeyen aralıkta");
      const snapshot = ticks === 0 ? null : await this.options.sim.advance(ticks);
      const localHash = snapshot?.hash ?? this.latestHash;
      if (localHash !== packet.hash) throw new Error("şehir durumu eşleşmiyor; yeniden bağlanın");
      this.latestTick = packet.tick;
      this.latestHash = packet.hash;
      this.setStatus("in-room", `oda: ${this.roomCode} · ${this.peerStatus} · eşit tick ${packet.tick}`);
      if (snapshot !== null) this.options.onSnapshot(snapshot);
    } else if (packet.type === "room.peer") {
      this.peerStatus = packet.state === "joined" ? "diğer oyuncu bağlandı" : packet.state === "disconnected" ? "diğer oyuncunun bağlantısı kesildi" : "diğer oyuncu odadan ayrıldı";
      this.setStatus("in-room", `oda: ${this.roomCode} · ${this.peerStatus}`);
    } else if (packet.type === "command.result" || packet.type === "protocol.error" || packet.type === "room.left" || packet.type === "session.pong") {
      if (packet.requestId !== undefined) this.resolveRequest(packet.requestId, packet);
    }
  }

  private latestTick = 0;

  private request(packet: ClientPacket): Promise<ServerPacket> {
    if (this.socket?.readyState !== WebSocket.OPEN) return Promise.reject(new Error("Sunucu bağlantısı açık değil"));
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        this.requests.delete(packet.requestId);
        reject(new Error("Sunucu isteği zaman aşımına uğradı"));
      }, 10000);
      this.requests.set(packet.requestId, { resolve, reject, timer });
      this.socket!.send(JSON.stringify(packet));
    });
  }

  private resolveRequest(requestId: string, packet: ServerPacket): void {
    const pending = this.requests.get(requestId);
    if (pending === undefined) return;
    this.requests.delete(requestId);
    window.clearTimeout(pending.timer);
    if (packet.type === "protocol.error") pending.reject(new Error(packet.code));
    else pending.resolve(packet);
  }

  private nextRequestId(): string {
    this.requestSequence += 1;
    return `browser-${this.requestSequence}`;
  }

  private setStatus(state: MultiplayerStatus["state"], message: string): void {
    this.state = state;
    this.options.onStatus({ state, roomCode: this.roomCode, message });
  }
}

export function defaultServerUrl(): string {
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const localDevPort = location.port === "5173" || location.port === "4173";
  return localDevPort
    ? `${protocol}//${location.hostname}:8787/multiplayer`
    : `${protocol}//${location.host}/multiplayer`;
}
