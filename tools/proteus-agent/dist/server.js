import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { unzipSync } from "fflate";
import { parseDsn } from "./format/dsn.js";
import { cdbPart, cdbPins } from "./format/cdb.js";
import { buildNetlist, componentLabel } from "./format/netlist.js";
const PORT = Number(process.env.PORT || 8765);
const MAX_BODY = 32 * 1024 * 1024;
function send(res, status, body) {
    res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Cache-Control": "no-store"
    });
    res.end(JSON.stringify(body));
}
function renderWithProteus(base64) {
    if (process.platform !== "win32")
        throw new Error("Xuất sơ đồ nguyên bản cần chạy bộ đọc trên Windows có cài Proteus.");
    const tempDir = mkdtempSync(join(tmpdir(), "easymcu-proteus-"));
    const projectPath = join(tempDir, "EasyMCU-Render.pdsprj");
    const scriptPath = resolve(dirname(fileURLToPath(import.meta.url)), "../proteus-render.ps1");
    try {
        writeFileSync(projectPath, Buffer.from(base64, "base64"));
        const output = execFileSync("powershell.exe", [
            "-NoLogo", "-NoProfile", "-STA", "-ExecutionPolicy", "Bypass",
            "-File", scriptPath, "-ProjectPath", projectPath
        ], { encoding: "utf8", timeout: 150000, maxBuffer: 40 * 1024 * 1024, windowsHide: true });
        const imageData = output.split(/\r?\n/).map(line => line.trim())
            .find(line => line.length > 100 && /^[A-Za-z0-9+/]+=*$/.test(line));
        if (!imageData)
            throw new Error("Proteus không trả về dữ liệu ảnh hợp lệ.");
        return imageData;
    }
    catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        throw new Error("Không xuất được sơ đồ bằng Proteus: " + detail);
    }
    finally {
        rmSync(tempDir, { recursive: true, force: true });
    }
}
function analyze(base64) {
    const file = Buffer.from(base64, "base64");
    if (file.length < 4 || file[0] !== 0x50 || file[1] !== 0x4b)
        throw new Error("Tệp không có cấu trúc project Proteus 8 hợp lệ (không nhận diện được chữ ký ZIP).");
    const entries = unzipSync(new Uint8Array(file.buffer, file.byteOffset, file.byteLength));
    const names = Object.keys(entries);
    const previewName = names.find(name => name.replace(/\\/g, "/").toUpperCase() === "PREVIEW/ROOT.SVG");
    const previewBytes = previewName ? entries[previewName] : null;
    const previewText = previewBytes && previewBytes.length <= 8 * 1024 * 1024
        ? Buffer.from(previewBytes).toString("utf8") : null;
    const previewSvg = previewText && /<svg(?:\s|>)/i.test(previewText) ? previewText : null;
    const find = (name) => {
        const key = names.find(n => n.toUpperCase() === name.toUpperCase());
        return key ? Buffer.from(entries[key]) : null;
    };
    const dsn = find("ROOT.DSN");
    const cdb = find("ROOT.CDB");
    if (!dsn)
        throw new Error("Không tìm thấy ROOT.DSN trong project.");
    const magic = dsn.subarray(0, 19).toString("latin1");
    if (!magic.startsWith("ISIS SCHEMATIC FILE"))
        throw new Error("ROOT.DSN không có chữ ký ISIS SCHEMATIC FILE; phiên bản này chưa được bộ đọc hỗ trợ.");
    const model = parseDsn(dsn);
    const pinResolver = (c) => cdb ? cdbPins(cdb, c.objectIndex, c.ref ?? "", c.pinRefs.length) : null;
    const wireByOffset = new Map(model.wires.map(w => [w.offset, w]));
    const pinPosition = (c, wireRef) => {
        if (!wireRef)
            return null;
        const wire = wireByOffset.get(wireRef);
        if (!wire?.points?.length)
            return null;
        // A pin reference points to the wire attached to that pin. The closest
        // vertex to the component origin is the symbol-side connection point.
        let best = wire.points[0];
        let bestDistance = Number.POSITIVE_INFINITY;
        for (const point of wire.points) {
            const distance = Math.hypot(point.x - c.x, point.y - c.y);
            if (distance < bestDistance) {
                best = point;
                bestDistance = distance;
            }
        }
        return { x: best.x, y: best.y };
    };
    const components = model.components.map(c => {
        const ref = componentLabel(c);
        const pins = pinResolver(c);
        const part = cdb && c.ref && c.value !== null ? cdbPart(cdb, c.ref, c.value, c.device) : null;
        return {
            ref, value: c.value, device: c.device, package: c.properties.PACKAGE ?? part?.package ?? null,
            x: c.x, y: c.y, rotation: c.rotation, sheet: c.sheet, pinCount: c.pinRefs.length,
            properties: c.properties,
            pins: (pins ?? []).map((p, index) => ({ index: index + 1, name: p.name, number: p.number,
                connected: Boolean(c.pinRefs[index]), position: pinPosition(c, c.pinRefs[index]) }))
        };
    });
    const netlist = buildNetlist(model, pinResolver);
    return {
        format: "Proteus 8 project",
        archiveEntries: names.map(name => ({ name, size: entries[name].length })),
        // Ưu tiên bản xem trước SVG do chính Proteus xuất trong project; đây là hình gốc,
        // không phải hình được EasyMCU tự ước lượng lại từ netlist.
        previewSvg,
        previewSource: previewSvg ? "PREVIEW/ROOT.SVG" : null,
        summary: {
            sheets: model.sections.length, components: components.length, wires: model.wires.length,
            terminals: model.terminals.length, junctions: model.junctions.length,
            nets: netlist.nets.length, unconnectedPins: netlist.unconnected.length
        },
        components,
        // Giữ nguyên tọa độ hình học đọc từ ROOT.DSN để trình duyệt dựng lại sơ đồ.
        sheets: model.sections.map(s => ({ index: s.index, name: s.name ?? `Sheet ${s.index + 1}` })),
        wires: model.wires.map(w => ({ sheet: w.sheet, offset: w.offset, bus: w.bus, label: w.label?.text ?? null, points: w.points })),
        junctions: model.junctions.map(j => ({ sheet: j.sheet, x: j.x, y: j.y })),
        terminals: model.terminals.map(t => ({ sheet: t.sheet, kind: t.kind, label: t.label.text, x: t.x, y: t.y, rotation: t.rotation })),
        nets: netlist.nets, unconnected: netlist.unconnected,
        warnings: [...new Set([...model.warnings, ...netlist.warnings])],
        notes: [
            "Kết nối được dựng từ các tham chiếu dây trong dữ liệu Proteus và bảng chân ROOT.CDB.",
            "Chân nguồn ẩn có thể được ghép theo tên nguồn (VCC/GND...).",
            "Bus wire được thống kê nhưng chưa bung thành từng net tín hiệu."
        ]
    };
}
const server = createServer(async (req, res) => {
    if (req.method === "OPTIONS") {
        send(res, 204, {});
        return;
    }
    if (req.method === "GET" && req.url === "/api/health") {
        send(res, 200, { ok: true, service: "EasyMCU Proteus Reader", version: "0.1.0" });
        return;
    }
    if (req.method === "POST" && req.url === "/api/proteus/analyze") {
        try {
            let raw = "";
            for await (const chunk of req) {
                raw += chunk.toString();
                if (raw.length > MAX_BODY)
                    throw new Error("Tệp vượt giới hạn 24 MB của bản thử nghiệm.");
            }
            const payload = JSON.parse(raw);
            if (!payload.data)
                throw new Error("Thiếu dữ liệu tệp Proteus.");
            const result = analyze(payload.data);
            send(res, 200, { ok: true, fileName: payload.fileName ?? "project.pdsprj", result });
        }
        catch (error) {
            send(res, 400, { ok: false, error: error instanceof Error ? error.message : String(error) });
        }
        return;
    }
    if (req.method === "POST" && req.url === "/api/proteus/render") {
        try {
            let raw = "";
            for await (const chunk of req) {
                raw += chunk.toString();
                if (raw.length > MAX_BODY)
                    throw new Error("Tệp vượt giới hạn 24 MB của bản thử nghiệm.");
            }
            const payload = JSON.parse(raw);
            if (!payload.data)
                throw new Error("Thiếu dữ liệu tệp Proteus.");
            const imageData = renderWithProteus(payload.data);
            send(res, 200, { ok: true, fileName: payload.fileName ?? "project.pdsprj", mimeType: "image/png", imageData });
        }
        catch (error) {
            send(res, 400, { ok: false, error: error instanceof Error ? error.message : String(error) });
        }
        return;
    }
    send(res, 404, { ok: false, error: "Not found" });
});
server.listen(PORT, "127.0.0.1", () => {
    console.log(`EasyMCU Proteus Reader đang chạy tại http://127.0.0.1:${PORT}`);
    console.log("Giữ cửa sổ này mở khi dùng chức năng Đọc sơ đồ Proteus.");
});
