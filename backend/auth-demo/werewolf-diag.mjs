import express from 'express';
import cors from 'cors';
import initSqlJs from 'sql.js';
import { setupWerewolfRoutes } from './werewolf-routes.js';
const SQL = await initSqlJs();
const db = new SQL.Database();
function dbAll(sql,p=[]){const stmt=db.prepare(sql);if(p.length)stmt.bind(p);const a=[];while(stmt.step())a.push(stmt.getAsObject());stmt.free();return a;}
function dbGet(sql,p=[]){const a=dbAll(sql,p);return a.length?a[0]:null;}
function dbRun(sql,p=[]){const stmt=db.prepare(sql);if(p.length)stmt.bind(p);stmt.step();stmt.free();}
const app=express(); app.use(cors()); app.use(express.json());
setupWerewolfRoutes(app,{getDb:async()=>db,saveDb(){},dbAll,dbGet,dbRun,generateCode:()=>Math.random().toString(36).slice(2,8).toUpperCase()});
const server=app.listen(5194,'127.0.0.1');
await new Promise(r=>setTimeout(r,100));
async function j(method,path,body){const res=await fetch('http://127.0.0.1:5194'+path,{method,headers:body?{'content-type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined});let d=null;try{d=await res.json()}catch(e){}return {status:res.status,data:d};}
const names=['房主','小明','小红','小刚','小美'];
let cr=await j('POST','/api/werewolf/rooms',{host_name:'房主',wolf_count:1,civilian_count:2,angel_count:1,blank_count:1,room_name:'DIAG'});
let code=cr.data.room.code;
for(const p of names.slice(1)) console.log('join',p,(await j('POST','/api/werewolf/rooms/'+code+'/join',{name:p})).status);
let st=await j('POST','/api/werewolf/rooms/'+code+'/start',{name:'房主'});
console.log('start',JSON.stringify(st));
let room=dbGet('SELECT * FROM ww_rooms WHERE code=?',[code]);
let rows=dbAll('SELECT * FROM ww_players WHERE room_id=?',[room.id]);
let angel=rows.find(p=>p.role==='angel').name;
let set=await j('POST','/api/werewolf/rooms/'+code+'/set-words',{name:angel,wolf_word:'苹果',civilian_word:'香蕉',civilian_hint:'黄色水果',blank_hint:'水果'});
console.log('set',JSON.stringify(set));
room=dbGet('SELECT * FROM ww_rooms WHERE code=?',[code]);
console.log('room',JSON.stringify({phase:room.phase,speak_order_json:room.speak_order_json,current_speaker:room.current_speaker,speak_round:room.speak_round}));
console.log('cols',JSON.stringify(dbAll('PRAGMA table_info(ww_rooms)').map(x=>x.name)));
server.close(); await new Promise(r=>setTimeout(r,50));
