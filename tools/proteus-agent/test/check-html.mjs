import { readFile } from "node:fs/promises";
import vm from "node:vm";

const html = await readFile(new URL("../../../index.html", import.meta.url), "utf8");
const scripts = [...html.matchAll(/<script(?:\\s[^>]*)?>([\\s\\S]*?)<\\/script>/gi)];
if (!scripts.length) throw new Error("No inline script found in index.html");
for (let i = 0; i < scripts.length; i++) new vm.Script(scripts[i][1], { filename: "index.html:inline-script-" + (i + 1) });
console.log("EasyMCU index.html inline JavaScript syntax: OK (" + scripts.length + " script block(s))");
