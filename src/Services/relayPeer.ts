/** Same-origin, server-relayed data channels. No WebRTC or external signaling required.
 * The relay is selected only when served by the bundled multiplayer server. */
import {uuidv4} from "./storageServices";
type Listener=(...args:any[])=>void;
class Events {
 private handlers=new Map<string,Listener[]>();
 on(name:string,fn:Listener){this.handlers.set(name,[...(this.handlers.get(name)??[]),fn]);return this;}
 emit(name:string,...args:any[]){for(const fn of this.handlers.get(name)??[])fn(...args);}
}
type RelayEvent={type:"offer"|"accept"|"data"|"close";id:string;peer?:string;metadata?:unknown;data?:unknown};
type Reply={id?:string;token?:string;events?:RelayEvent[];error?:string};
export function usingLocalRelay(){return typeof window!=="undefined"&&(window as Window&{__MOTHERSHIP_RELAY__?:boolean}).__MOTHERSHIP_RELAY__===true;}
export function localRelayAddresses():string[]{return usingLocalRelay()?((window as Window&{__MOTHERSHIP_LAN_ADDRESSES__?:string[]}).__MOTHERSHIP_LAN_ADDRESSES__??[]):[];}
export class RelayChannel extends Events {
 open=false;
 closed=false;
 constructor(private owner:RelayPeer,public peer:string,public metadata:unknown,public id:string){super();}
 send(data:unknown){if(!this.open||this.closed)throw Error("Channel is not open");this.owner.enqueue("send",{id:this.id,data},this);}
 close(){if(this.closed)return;this.owner.enqueue("close",{id:this.id},this);this.finish();}
 finish(){if(this.closed)return;this.closed=true;this.open=false;this.owner.channels.delete(this.id);this.emit("close");}
}
export class RelayPeer extends Events {
 destroyed=false;
 id="";
 channels=new Map<string,RelayChannel>();
 private token="";
 private abort=new AbortController();
 private queue=Promise.resolve();
 private queued=0;
 private onPageHide=()=>this.destroy();
 constructor(host?:string){super();window.addEventListener("pagehide",this.onPageHide);void this.register(host);}
 private async request(action:string,data:object,signal?:AbortSignal):Promise<Reply>{
  const controller=new AbortController();
  const cancel=()=>controller.abort();signal?.addEventListener("abort",cancel,{once:true});if(signal?.aborted)cancel();
  const timer=setTimeout(cancel,action==="poll"?30000:20000);
  try{
   const response=await fetch("/__mothership/"+action,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),signal:controller.signal});
   const result=await response.json() as Reply;if(!response.ok)throw Object.assign(Error(result.error??"Relay error"),{type:result.error,status:response.status});return result;
  }finally{clearTimeout(timer);signal?.removeEventListener("abort",cancel);}
 }
 private async register(host?:string){
  try{
   const r=await this.request("register",{host});
   if(!r.token||!r.id)throw Error("Invalid relay registration");
   this.token=r.token;this.id=r.id;
   if(this.destroyed){void this.request("leave",{token:this.token}).catch(()=>{});return;}
   this.emit("open",this.id);void this.poll();
  }catch(e){if(!this.destroyed)this.emit("error",e);}
 }
 private async poll(){
  try{
   while(!this.destroyed){
    const r=await this.request("poll",{token:this.token},this.abort.signal);
    if(this.destroyed)return;
    for(const event of r.events??[]){
     if(this.destroyed)return;
     if(event.type==="offer"&&event.peer){
      const c=new RelayChannel(this,event.peer,event.metadata,event.id);this.channels.set(c.id,c);this.emit("connection",c);if(!c.closed){c.open=true;c.emit("open");}
     }else{
      const c=this.channels.get(event.id);if(!c||c.closed)continue;
      if(event.type==="accept"){c.open=true;c.emit("open");}
      else if(event.type==="data")c.emit("data",event.data);
      else if(event.type==="close")c.finish();
     }
    }
   }
  }catch(e){if(!this.destroyed)this.emit("error",e);}
 }
 connect(peer:string,options:{metadata?:unknown}={}){
  const c=new RelayChannel(this,peer,options.metadata,uuidv4());this.channels.set(c.id,c);this.enqueue("connect",{to:peer,id:c.id,metadata:options.metadata},c);return c;
 }
 enqueue(action:string,data:object,channel:RelayChannel){
  if(this.destroyed)return;
  if(this.queued>=512){this.emit("error",Error("Relay send queue full"));return;}
  this.queued++;
  this.queue=this.queue.then(async()=>{
   if(this.destroyed)return;
   try{await this.request(action,{...data,token:this.token},this.abort.signal);}
   catch(e){
    if(this.destroyed)return;
    if(action==="connect"||(e as Error).message==="Peer expired; reconnect"){this.emit("error",e);}
    else if(action!=="close"){channel.finish();void this.request("close",{id:channel.id,token:this.token}).catch(()=>{});}
   }
  }).finally(()=>{this.queued--;});
 }
 destroy(){
  if(this.destroyed)return;this.destroyed=true;window.removeEventListener("pagehide",this.onPageHide);this.abort.abort();for(const c of [...this.channels.values()])c.finish();
  if(this.token)void fetch("/__mothership/leave",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:this.token}),keepalive:true}).catch(()=>{});
  this.emit("close");
 }
}
