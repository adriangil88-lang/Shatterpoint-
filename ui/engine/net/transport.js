// Transportes. MockTransport (tests), RTCTransport (WebRTC DataChannel con señalización por copiar/pegar o QR) y PeerJS opcional.
export class MockTransport{
  constructor(){this.peer=null;this.onMessage=()=>{};this.q=[];}
  static pair(){const a=new MockTransport(),b=new MockTransport();a.peer=b;b.peer=a;return[a,b];}
  send(m){const msg=JSON.parse(JSON.stringify(m));this.peer.q.push(msg);setTimeout(()=>this.peer._drain(),0);}
  _drain(){if(this._busy)return;this._busy=true;(async()=>{while(this.q.length){await this.onMessage(this.q.shift());}this._busy=false;})();}
}
// WebRTC: createOffer() → texto para pegar en el otro lado; acceptOffer(text) → respuesta; acceptAnswer(text). STUN público por defecto.
export class RTCTransport{
  constructor(iceServers=[{urls:'stun:stun.l.google.com:19302'}]){this.pc=new RTCPeerConnection({iceServers});this.onMessage=()=>{};this.onOpen=()=>{};this.dc=null;this.buf=[];}
  _setup(dc){this.dc=dc;dc.onopen=()=>{this.onOpen();this.buf.forEach(x=>dc.send(x));this.buf=[];};dc.onmessage=e=>this.onMessage(JSON.parse(e.data));}
  send(m){const x=JSON.stringify(m);if(this.dc&&this.dc.readyState==='open')this.dc.send(x);else this.buf.push(x);}
  _wait(){return new Promise(r=>{if(this.pc.iceGatheringState==='complete')return r();this.pc.onicegatheringstatechange=()=>{if(this.pc.iceGatheringState==='complete')r();};setTimeout(r,4000);});}
  async createOffer(){this._setup(this.pc.createDataChannel('shatterpoint',{ordered:true}));await this.pc.setLocalDescription(await this.pc.createOffer());await this._wait();return btoa(JSON.stringify(this.pc.localDescription));}
  async acceptOffer(t){this.pc.ondatachannel=e=>this._setup(e.channel);await this.pc.setRemoteDescription(JSON.parse(atob(t)));await this.pc.setLocalDescription(await this.pc.createAnswer());await this._wait();return btoa(JSON.stringify(this.pc.localDescription));}
  async acceptAnswer(t){await this.pc.setRemoteDescription(JSON.parse(atob(t)));}
}
// PeerJS (opcional, requiere <script src="peerjs.min.js">): conexión por código de sala.
export class PeerJSTransport{
  constructor(Peer,id){this.onMessage=()=>{};this.onOpen=()=>{};this.peer=new Peer(id);this.conn=null;this.buf=[];}
  host(){return new Promise(r=>{this.peer.on('open',id=>r(id));this.peer.on('connection',c=>this._setup(c));});}
  join(id){return new Promise(r=>{this.peer.on('open',()=>{this._setup(this.peer.connect(id,{reliable:true}));r();});});}
  _setup(c){this.conn=c;c.on('open',()=>{this.onOpen();this.buf.forEach(x=>c.send(x));this.buf=[];});c.on('data',d=>this.onMessage(d));}
  send(m){if(this.conn&&this.conn.open)this.conn.send(m);else this.buf.push(m);}
}
