import { afterEach, describe, expect, it, vi } from "vitest";
import type Peer from "peerjs";
import { stamp } from "./messageServices";
import { hostSessionCode, isStampedMessage, mergeSessionMessages, normalizeSessionCode, playerConnectionKey, startPeerLifecycle } from "./sessionTransport";

class FakePeer {
  destroyed = false;
  listeners = new Map<string, ((...args: any[]) => void)[]>();
  on(event: string, handler: (...args: any[]) => void) {
    this.listeners.set(event, [...(this.listeners.get(event) || []), handler]);
    return this;
  }
  emit(event: string, ...args: any[]) { this.listeners.get(event)?.forEach((fn) => fn(...args)); }
  destroy() { this.destroyed = true; this.emit("close"); }
}

afterEach(() => { vi.useRealTimers(); });

describe("session transport", () => {
  it("uses a stable, PeerJS-compatible code for each saved game", () => {
    expect(normalizeSessionCode("  MS-1234-ABCD  ")).toBe("ms-1234-abcd");
    expect(hostSessionCode("game / legacy")).toMatch(/^ms-[a-f0-9]+$/);
    expect(hostSessionCode("game / legacy")).toBe(hostSessionCode("game / legacy"));
    expect(hostSessionCode("game / legacy")).not.toBe(hostSessionCode("another game"));
  });
  it("keeps characters from the same browser separate and recognizes a reconnect", () => {
    const alpha = playerConnectionKey({ browserId: "browser", characterId: "alpha" }, "peer-1");
    expect(alpha).toBe(playerConnectionKey({ browserId: "browser", characterId: "alpha" }, "peer-2"));
    expect(alpha).not.toBe(playerConnectionKey({ browserId: "browser", characterId: "beta" }, "peer-2"));
    expect(playerConnectionKey(undefined, "peer-3")).not.toBe(playerConnectionKey(undefined, "peer-4"));
  });
  it("merges history with locally visible rolls, deduplicating the Warden echo", () => {
    const a = stamp({id:"alpha",name:"Alpha"}, {type:"SimpleMessage",props:{content:"A"}});
    const b = stamp({id:"alpha",name:"Alpha"}, {type:"SimpleMessage",props:{content:"A"}});
    expect(isStampedMessage(a)).toBe(true);
    expect(isStampedMessage({type:"UpdateChar",props:{}})).toBe(false);
    expect(mergeSessionMessages([a], [a, b])).toHaveLength(2);
  });
  it("only reports connected after the handshake and retries timed-out attempts", () => {
    vi.useFakeTimers();
    const instances: FakePeer[] = [];
    const onStatus = vi.fn();
    const onReset = vi.fn();
    let confirm = () => {};
    const lifecycle = startPeerLifecycle(undefined, {
      onStatus, onReset, onOpen: (_peer, ready) => { confirm = ready; },
    }, () => {
      const instance = new FakePeer(); instances.push(instance); return instance as unknown as Peer;
    });
    vi.advanceTimersByTime(0);
    instances[0].emit("open");
    expect(onStatus.mock.calls.at(-1)?.[0]).toBe("connecting");
    vi.advanceTimersByTime(20000);
    expect(instances[0].destroyed).toBe(true);
    expect(onStatus.mock.calls.at(-1)?.[0]).toBe("error");
    vi.advanceTimersByTime(1500);
    instances[1].emit("open");
    confirm();
    expect(onStatus.mock.calls.at(-1)?.[0]).toBe("connected");
    instances[0].emit("error", Error("late error"));
    expect(onStatus.mock.calls.at(-1)?.[0]).toBe("connected");
    lifecycle.stop();
    vi.advanceTimersByTime(30000);
    expect(instances).toHaveLength(2);
    expect(onReset).toHaveBeenCalledTimes(1);
  });
  it("does not reset all Warden connections for an unrelated WebRTC or offer error",()=>{
    vi.useFakeTimers();const peer=new FakePeer(),reset=vi.fn(),status=vi.fn();
    const lifecycle=startPeerLifecycle("ms-test",{onStatus:status,onReset:reset,onOpen:(_,ready)=>ready()},()=>peer as unknown as Peer);
    vi.advanceTimersByTime(0);peer.emit("open");
    peer.emit("error",Object.assign(Error("one crew offer failed"),{type:"peer-unavailable"}));
    peer.emit("error",Object.assign(Error("one ICE failure"),{type:"webrtc"}));
    expect(reset).not.toHaveBeenCalled();expect(peer.destroyed).toBe(false);expect(lifecycle.isConnected()).toBe(true);lifecycle.stop();
  });
  it("restores signaling in place without dropping existing channels",()=>{
    vi.useFakeTimers();
    class ReconnectingPeer extends FakePeer {
      disconnected=false;
      reconnect=vi.fn(()=>{this.disconnected=false;this.emit("open");});
    }
    const peer=new ReconnectingPeer(),reset=vi.fn(),open=vi.fn((_:Peer,ready:()=>void)=>ready());
    const lifecycle=startPeerLifecycle("ms-test",{onStatus:vi.fn(),onReset:reset,onOpen:open},()=>peer as unknown as Peer);
    vi.advanceTimersByTime(0);peer.emit("open");peer.disconnected=true;peer.emit("disconnected");vi.advanceTimersByTime(2500);
    expect(peer.reconnect).toHaveBeenCalledTimes(1);expect(open).toHaveBeenCalledTimes(1);expect(reset).not.toHaveBeenCalled();expect(peer.destroyed).toBe(false);lifecycle.stop();
  });
  it("pauses after admission refusal until the player explicitly retries", () => {
    vi.useFakeTimers();
    const instances: FakePeer[] = [];
    const onStatus = vi.fn();
    const lifecycle = startPeerLifecycle(undefined, {onStatus,onReset:vi.fn(),onOpen:(_,ready)=>ready()}, () => {
      const instance = new FakePeer(); instances.push(instance); return instance as unknown as Peer;
    });
    vi.advanceTimersByTime(0);
    lifecycle.pause("Session locked");
    expect(lifecycle.isPaused()).toBe(true);
    expect(onStatus.mock.calls.at(-1)).toEqual(["rejected","Session locked"]);
    lifecycle.lost("channel closed");
    vi.advanceTimersByTime(60000);
    expect(instances).toHaveLength(1);
    lifecycle.retry();
    vi.advanceTimersByTime(0);
    expect(instances).toHaveLength(2);
    expect(lifecycle.isPaused()).toBe(false);
    lifecycle.stop();
  });
  it("reconnects the same hosting ID and prevents cleanup from scheduling another peer", () => {
    vi.useFakeTimers();
    const ids: (string | undefined)[] = [];
    const instances: FakePeer[] = [];
    const lifecycle = startPeerLifecycle("ms-test", { onStatus:vi.fn(), onReset:vi.fn(), onOpen:(_,ready)=>ready() }, (id) => {
      ids.push(id); const instance = new FakePeer(); instances.push(instance); return instance as unknown as Peer;
    });
    vi.advanceTimersByTime(0);
    instances[0].emit("open");
    instances[0].emit("disconnected");
    vi.advanceTimersByTime(1500);
    instances[1].emit("open");
    lifecycle.stop();
    vi.advanceTimersByTime(30000);
    expect(ids).toEqual(["ms-test","ms-test"]);
    expect(instances.every((instance) => instance.destroyed)).toBe(true);
  });
});
