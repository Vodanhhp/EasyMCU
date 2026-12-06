import { readFile } from "node:fs/promises";
import { unzipSync } from "fflate";
import { parseDsn } from "../dist/format/dsn.js";
import { cdbPins } from "../dist/format/cdb.js";
import { buildNetlist, componentLabel } from "../dist/format/netlist.js";

const encoded = (await readFile(new URL("../test-fixtures/8led.pdsprj.base64.txt", import.meta.url), "utf8")).trim();
const archive = unzipSync(Buffer.from(encoded, "base64"));
const names = Object.keys(archive);
const dsnName = names.find(n => n.toUpperCase() === "ROOT.DSN");
const cdbName = names.find(n => n.toUpperCase() === "ROOT.CDB");
if (!dsnName) throw new Error("ROOT.DSN missing");
const dsn = Buffer.from(archive[dsnName]);
if (!dsn.toString("latin1", 0, 19).startsWith("ISIS SCHEMATIC FILE")) throw new Error("Unexpected DSN signature");
const model = parseDsn(dsn);
const cdb = cdbName ? Buffer.from(archive[cdbName]) : null;
const pins = c => cdb ? cdbPins(cdb, c.objectIndex, c.ref ?? "", c.pinRefs.length) : null;
const netlist = buildNetlist(model, pins);
const components = model.components.map(c => ({
  ref: componentLabel(c), value: c.value, device: c.device,
  pins: (pins(c) ?? []).map((p, i) => ({name:p.name,number:p.number,connected:!!c.pinRefs[i]}))
}));
const report = {
  archiveEntries: names,
  summary: {sheets:model.sections.length,components:components.length,wires:model.wires.length,terminals:model.terminals.length,junctions:model.junctions.length,nets:netlist.nets.length,unconnected:netlist.unconnected.length},
  components,
  nets: netlist.nets.map(n => ({name:n.name,nodes:n.nodes.map(p => p.ref+"."+p.pin+"("+p.number+")"),terminals:n.terminals})),
  warnings:[...model.warnings,...netlist.warnings]
};
if (!report.summary.components || !report.summary.wires || !report.summary.nets) {
  console.error(JSON.stringify(report,null,2));
  throw new Error("Parser returned no meaningful schematic topology");
}
console.log("PROTEUS_SAMPLE_REPORT="+JSON.stringify(report));
