import { readFile } from "node:fs/promises";
import vm from "node:vm";

const html = await readFile(new URL("../../../index.html", import.meta.url), "utf8");
const server = await readFile(new URL("../src/server.ts", import.meta.url), "utf8");
const start = html.lastIndexOf("<script>");
const end = html.lastIndexOf("</script>");
if (start < 0 || end <= start) throw new Error("Could not locate the inline script in index.html");
new vm.Script(html.slice(start + 8, end), { filename: "index.html:inline-script" });
if (!html.includes('proteusRender(body);document.getElementById("proteusNativeRender").click()')) {
  throw new Error("Proteus native rendering must start automatically after project analysis");
}
if (html.includes('Hình bên dưới chỉ là bản dựng kỹ thuật từ tọa độ và kết nối')) {
  throw new Error("The approximate DSN drawing must not be used as a schematic fallback");
}
if (!html.includes('if(!result.previewSvg)')) {
  throw new Error("The original Proteus preview must control the initial sheet selection");
}
if (!html.includes('Đã có tham chiếu dây nhưng chưa xác định được Net')) {
  throw new Error("Pins with a wire reference but no expanded net must not be labelled disconnected");
}
if (server.includes('pinPosition') || server.includes('closest') && server.includes('component origin')) {
  throw new Error("Heuristic pin coordinates must not be exposed as exact pin positions");
}
console.log("EasyMCU Proteus workflow safeguards: OK");
console.log("EasyMCU index.html inline JavaScript syntax: OK");
