// EasyMCU Local Keil Agent
// Chuong trinh ho tro bien dich C51 tren may Windows cua nguoi dung.
// Chi lang nghe tren loopback, khong mo cong ra mang LAN/Internet.

import http from "node:http";
import os from "node:os";
import path from "node:path";
import fs from "node:fs/promises";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";

const HOST = "127.0.0.1";
const PORT = 17321;
const ALLOWED_ORIGIN = "https://vodanhhp.github.io";
const MAX_BODY = 150_000;
const ROOT = process.env.KEIL_C51_BIN || detectKeilBin();

function detectKeilBin() {
  const candidates = [
    "C:\\Keil_v5\\C51\\BIN",
    "C:\\Keil\\C51\\BIN",
    "C:\\Keil_v5\\C51\\BIN"
  ];
  return candidates.find(p => ["C51.EXE","BL51.EXE","OH51.EXE"].every(f => requireExists(path.join(p,f)))) || candidates[0];
}
function requireExists(p) {
  try { return !!(globalThis.__easyMcuSyncExists && globalThis.__easyMcuSyncExists(p)); }
  catch { return false; }
}
// Kiem tra file bang API bat dong bo de tuong thich Windows/Node.
async function exists(p) {
  try { await fs.access(p); return true; } catch { return false; }
}
function send(res, status, data, origin) {
  res.writeHead(status, {
    "Content-Type":"application/json; charset=utf-8",
    "Cache-Control":"no-store",
    "Access-Control-Allow-Origin": origin || ALLOWED_ORIGIN,
    "Vary":"Origin"
  });
  res.end(JSON.stringify(data));
}
function run(exe, args, cwd, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(exe, args, { cwd, env, windowsHide:true, shell:false });
    let output = "";
    child.stdout.on("data", d => output += d.toString());
    child.stderr.on("data", d => output += d.toString());
    child.on("error", reject);
    child.on("close", code => resolve({code, output}));
  });
}
function safeName(value) {
  return String(value || "EasyMCU_Project").replace(/[^a-zA-Z0-9_-]/g,"_").slice(0,48) || "EasyMCU_Project";
}
const server = http.createServer(async (req,res) => {
  const origin = req.headers.origin || "";
  if (origin !== ALLOWED_ORIGIN) return send(res,403,{ok:false,error:"Origin khong duoc phep."},ALLOWED_ORIGIN);

  res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
  res.setHeader("Access-Control-Allow-Methods","GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers","Content-Type");
  res.setHeader("Access-Control-Allow-Private-Network","true");
  res.setHeader("Vary","Origin");

  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
  if (req.method === "GET" && req.url === "/health") {
    const files = ["C51.EXE","BL51.EXE","OH51.EXE"];
    const available = {};
    for (const file of files) available[file] = await exists(path.join(ROOT,file));
    const inc = process.env.C51INC || path.resolve(ROOT,"..","INC");
    const lib = process.env.C51LIB || path.resolve(ROOT,"..","LIB");
    return send(res,200,{ok:Object.values(available).every(Boolean),tools:available,bin:ROOT,includeDir:inc,libraryDir:lib},ALLOWED_ORIGIN);
  }
  if (req.method !== "POST" || req.url !== "/compile") return send(res,404,{ok:false,error:"Khong tim thay endpoint."},ALLOWED_ORIGIN);

  try {
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > MAX_BODY) return send(res,413,{ok:false,error:"Ma nguon vuot qua gioi han."},ALLOWED_ORIGIN);
    }
    const body = JSON.parse(raw || "{}");
    const code = String(body.code || "");
    const mcu = String(body.mcu || "");
    if (!["AT89S52","AT89S51","AT89C51"].includes(mcu)) return send(res,400,{ok:false,error:"Vi dieu khien chua duoc ho tro."},ALLOWED_ORIGIN);
    if (!code || code.length > 120_000 || !/\\bvoid\\s+main\\s*\\(/.test(code)) return send(res,400,{ok:false,error:"Ma C khong hop le hoac thieu ham main()."},ALLOWED_ORIGIN);

    const compiler = path.join(ROOT,"C51.EXE");
    const linker = path.join(ROOT,"BL51.EXE");
    const hexTool = path.join(ROOT,"OH51.EXE");
    for (const exe of [compiler,linker,hexTool]) if (!(await exists(exe))) {
      return send(res,503,{ok:false,error:"Khong tim thay bo cong cu Keil C51. Hay kiem tra duong dan C:\\Keil_v5\\C51\\BIN hoac cau hinh KEIL_C51_BIN."},ALLOWED_ORIGIN);
    }
    const includeDir = process.env.C51INC || path.resolve(ROOT,"..","INC");
    const libraryDir = process.env.C51LIB || path.resolve(ROOT,"..","LIB");
    const runtimeLib = path.join(libraryDir,"C51S.LIB");
    if (!(await exists(runtimeLib))) return send(res,503,{ok:false,error:"Khong tim thay C51S.LIB. Hay kiem tra thu muc C51\\LIB cua Keil."},ALLOWED_ORIGIN);

    const work = await fs.mkdtemp(path.join(os.tmpdir(),"easymcu-"));
    const base = safeName(body.name);
    const source = path.join(work,base+".c");
    const object = path.join(work,base+".obj");
    const absolute = path.join(work,base+".abs");
    const hex = path.join(work,base+".hex");
    await fs.writeFile(source,code,{encoding:"ascii"});

    const env = {...process.env,C51INC:includeDir,C51LIB:libraryDir};
    const compile = await run(compiler,[source,"OBJECT("+object+")","PRINT("+path.join(work,base+".lst")+")"],work,env);
    if (compile.code !== 0 || !(await exists(object))) {
      return send(res,200,{ok:false,stage:"compile",log:compile.output || "Keil C51 khong tao duoc tep OBJ.",exitCode:compile.code},ALLOWED_ORIGIN);
    }
    const ramSize = mcu === "AT89S52" ? "256" : "128";
    const link = await run(linker,[object,runtimeLib,"TO",absolute,"RAMSIZE("+ramSize+")"],work,env);
    if (link.code !== 0 || !(await exists(absolute))) {
      return send(res,200,{ok:false,stage:"link",log:link.output || "BL51 khong tao duoc tep ABS.",exitCode:link.code},ALLOWED_ORIGIN);
    }
    const convert = await run(hexTool,[absolute,"HEXFILE("+hex+")"],work,env);
    if (convert.code !== 0 || !(await exists(hex))) {
      return send(res,200,{ok:false,stage:"hex",log:convert.output || "OH51 khong tao duoc tep HEX.",exitCode:convert.code},ALLOWED_ORIGIN);
    }
    const hexText = await fs.readFile(hex,"ascii");
    if (!hexText.includes(":00000001FF")) return send(res,200,{ok:false,stage:"verify",log:"Tep HEX khong co ban ghi ket thuc Intel HEX hop le."},ALLOWED_ORIGIN);
    return send(res,200,{ok:true,name:base+".hex",hex:hexText,log:[compile.output,link.output,convert.output].filter(Boolean).join("\\n"),mcu},ALLOWED_ORIGIN);
  } catch (error) {
    return send(res,500,{ok:false,error:error.message || "Loi local agent."},ALLOWED_ORIGIN);
  }
});
server.listen(PORT,HOST,() => {
  console.log("EasyMCU Keil Agent dang chay tai http://127.0.0.1:"+PORT);
  console.log("Keil C51 BIN: "+ROOT);
  console.log("Chi chap nhan yeu cau tu "+ALLOWED_ORIGIN);
});
