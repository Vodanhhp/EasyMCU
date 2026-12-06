import { readFile } from "node:fs/promises";
import vm from "node:vm";

const html = await readFile(new URL("../../../index.html", import.meta.url), "utf8");
const start = html.lastIndexOf("<script>");
const end = html.lastIndexOf("</script>");
if (start < 0 || end <= start) throw new Error("Could not locate the inline script in index.html");
new vm.Script(html.slice(start + 8, end), { filename: "index.html:inline-script" });
console.log("EasyMCU index.html inline JavaScript syntax: OK");
