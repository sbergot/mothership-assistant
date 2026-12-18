type Fn = (...args: any[]) => void;
class Events {
  handlers = new Map<string, Fn[]>();
  on(event: string, handler: Fn) { this.handlers.set(event, [...(this.handlers.get(event) || []),handler]); return this; }
  emit(event: string, ...args: any[]) { this.handlers.get(event)?.forEach(f=>f(...args)); }
}
export class DataConnection extends Events {
  open=false;
  constructor(public owner: Peer, public peer: string, public metadata: any, public id: string) { super(); }
  send(data: any) { if(!this.open) throw Error("not open"); this.owner.send({type:"data",to:this.peer,id:this.id,data}); }
  close() { if(this.open) this.owner.send({type:"close",to:this.peer,id:this.id}); this.open=false; this.emit("close"); }
}
export class Peer extends Events {
  id:string; destroyed=false; ws:WebSocket; channels=new Map<string,DataConnection>();
  constructor(id?: string|object) {
    super();this.id=typeof id==="string"?id:crypto.randomUUID();
    this.ws=new WebSocket("ws://127.0.0.1:9001");
    this.ws.onopen=()=>this.send({type:"register",peer:this.id});
    this.ws.onmessage=(event)=>{
      const m=JSON.parse(event.data);
      if(m.type==="ready") this.emit("open",this.id);
      if(m.type==="error") this.emit("error",Object.assign(Error(m.reason),{type:m.reason}));
      if(m.type==="offer") {
        const c=new DataConnection(this,m.from,m.metadata,m.id);this.channels.set(m.id,c);this.emit("connection",c);
        c.open=true;c.emit("open");this.send({type:"accept",to:m.from,id:m.id});
      }
      const c=this.channels.get(m.id);
      if(m.type==="accept"&&c){c.open=true;c.emit("open");}
      if(m.type==="data"&&c)c.emit("data",m.data);
      if(m.type==="close"&&c){c.open=false;c.emit("close");this.channels.delete(m.id);}
    };
    this.ws.onclose=()=>{if(!this.destroyed)this.emit("disconnected");};
  }
  send(message:any) { if(this.ws.readyState===1)this.ws.send(JSON.stringify(message)); }
  connect(peer:string, options:any) {const id=crypto.randomUUID();const c=new DataConnection(this,peer,options?.metadata,id);this.channels.set(id,c);this.send({type:"offer",to:peer,id,metadata:options?.metadata});return c;}
  destroy(){if(this.destroyed)return;this.destroyed=true;this.channels.forEach(c=>c.close());this.ws.close();this.emit("close");}
}
export default Peer;
