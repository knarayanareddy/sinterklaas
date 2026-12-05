import {describe,it,expect} from "vitest";
import {RaceRoom} from "../src/lib/race/room";
describe("solo phone pairing",()=>{
 it("allows one phone, reconnects by token, and forwards only validated controls to the host",()=>{
  const room=new RaceRoom("ABCD","host",{now:1000,mode:"solo"});
  const joined=room.join("Player","fietsenmaker",undefined,1000);
  expect(joined.ok).toBe(true); if(!joined.ok) return;
  expect(room.join("Other","haring",undefined,1000)).toMatchObject({ok:false,reason:"full"});
  expect(room.join("Player","haring",joined.token,1000)).toMatchObject({ok:true,resumed:true});
  room.drain();
  expect(room.soloInput(0,"held",{left:true,right:"yes",attack:true,evil:true},1100)).toBe(true);
  expect(room.drain()).toEqual([{to:"host",type:"soloInput",data:{kind:"held",value:{left:true,right:false,down:false,jump:false,attack:true}}}]);
  expect(room.soloInput(0,"tap","interact",1100)).toBe(true);
  expect(room.soloInput(0,"tap","arbitrary",1100)).toBe(false);
  expect(room.soloInput(1,"tap","interact",1100)).toBe(false);
  room.tick(20000); expect(room.phase).toBe("lobby");
 });
 it("does not accept solo input in a race room",()=>{
  const room=new RaceRoom("ABCD","host",{now:1000});room.join("Player","haring",undefined,1000);
  expect(room.soloInput(0,"tap","pause",1100)).toBe(false);
 });
});
