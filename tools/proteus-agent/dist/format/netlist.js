const POWER_PIN_NAMES = /^(VCC|VDD|VEE|GND|VSS|AVCC|AVDD|AGND|DGND|AVSS|V\+|V-)$/i;
class UnionFind {
    p = new Map();
    add(x) {
        if (!this.p.has(x))
            this.p.set(x, x);
    }
    find(x) {
        this.add(x);
        let r = x;
        while (this.p.get(r) !== r)
            r = this.p.get(r);
        let c = x;
        while (this.p.get(c) !== r) {
            const n = this.p.get(c);
            this.p.set(c, r);
            c = n;
        }
        return r;
    }
    union(a, b) {
        const ra = this.find(a), rb = this.find(b);
        if (ra !== rb)
            this.p.set(ra, rb);
    }
    keys() {
        return this.p.keys();
    }
}
export function terminalNetName(t) {
    if (t.kind === 'vprobe' || t.kind === 'iprobe' || t.kind === 'tape')
        return null;
    const label = t.label.text.trim();
    if (label)
        return label;
    if (t.kind === 'power')
        return 'VCC';
    if (t.kind === 'ground')
        return 'GND';
    return null;
}
function onSegment(px, py, ax, ay, bx, by) {
    if (px < Math.min(ax, bx) || px > Math.max(ax, bx) || py < Math.min(ay, by) || py > Math.max(ay, by))
        return false;
    return (bx - ax) * (py - ay) - (by - ay) * (px - ax) === 0;
}
export function componentLabel(c) {
    return c.ref || `${c.device}#${c.objectIndex}`;
}
export function buildNetlist(model, pinsOf, opts = {}) {
    const uf = new UnionFind();
    const warnings = [];
    const wireById = new Map();
    for (const w of model.wires)
        wireById.set(w.offset, w);
    const sig = (w) => `W:${w.offset}`;
    const wires = model.wires.filter((w) => !w.bus);
    for (const w of wires)
        uf.add(sig(w));
    // junctions
    for (const j of model.junctions) {
        const ws = j.refs.filter((r) => r && wireById.has(r) && !wireById.get(r).bus);
        for (let k = 1; k < ws.length; k++)
            uf.union(`W:${ws[0]}`, `W:${ws[k]}`);
    }
    // geometry within a sheet
    const bySheet = new Map();
    for (const w of wires) {
        if (!bySheet.has(w.sheet))
            bySheet.set(w.sheet, []);
        bySheet.get(w.sheet).push(w);
    }
    for (const list of opts.geometry ? bySheet.values() : []) {
        for (const a of list) {
            const ends = [a.points[0], a.points[a.points.length - 1]];
            for (const b of list) {
                if (a === b)
                    continue;
                for (const e of ends) {
                    let hit = false;
                    for (let k = 0; k + 1 < b.points.length && !hit; k++)
                        hit = onSegment(e.x, e.y, b.points[k].x, b.points[k].y, b.points[k + 1].x, b.points[k + 1].y);
                    if (b.points.length === 1)
                        hit = b.points[0].x === e.x && b.points[0].y === e.y;
                    if (hit)
                        uf.union(sig(a), sig(b));
                }
            }
        }
    }
    // named wires
    const displayName = new Map();
    const nameKey = (n) => `N:${n.toUpperCase()}`;
    const labelsByRoot = [];
    for (const w of wires) {
        if (w.label && w.label.text.trim()) {
            const n = w.label.text.trim();
            displayName.set(nameKey(n), n);
            uf.union(nameKey(n), sig(w));
            labelsByRoot.push([sig(w), n]);
        }
    }
    // terminals
    const termByKey = [];
    model.terminals.forEach((t, i) => {
        const key = `T:${i}`;
        uf.add(key);
        termByKey.push({ key, t });
        for (const r of [t.ref, ...t.extraRefs])
            if (r && wireById.has(r) && !wireById.get(r).bus)
                uf.union(key, `W:${r}`);
        const n = terminalNetName(t);
        if (n) {
            displayName.set(nameKey(n), displayName.get(nameKey(n)) ?? n);
            uf.union(key, nameKey(n));
        }
    });
    // pins
    const pinNodes = [];
    let busPins = 0;
    model.components.forEach((c, ci) => {
        const pins = pinsOf(c);
        if (!pins)
            warnings.push(`no pin names for ${componentLabel(c)} (${c.device}); using pin indices`);
        c.pinRefs.forEach((r, k) => {
            const p = pins?.[k];
            const node = { ref: componentLabel(c), pin: p?.name ?? String(k + 1), number: p?.number ?? '', index: k };
            const key = `P:${ci}:${k}`;
            uf.add(key);
            let connected = false;
            if (r && wireById.has(r)) {
                if (wireById.get(r).bus)
                    busPins++;
                else {
                    uf.union(key, `W:${r}`);
                    connected = true;
                }
            }
            else if (!r && p && POWER_PIN_NAMES.test(p.name)) {
                node.implicit = true;
                displayName.set(nameKey(p.name), displayName.get(nameKey(p.name)) ?? p.name.toUpperCase());
                uf.union(key, nameKey(p.name));
                connected = true;
            }
            pinNodes.push({ key, node, connected });
        });
    });
    if (busPins)
        warnings.push(`${busPins} pin(s) attach to bus wires; bus members are not expanded`);
    // collect nets
    const groups = new Map();
    const get = (root) => {
        let n = groups.get(root);
        if (!n) {
            n = { name: '', named: false, aliases: [], nodes: [], terminals: [], labels: [], sheets: [] };
            groups.set(root, n);
        }
        return n;
    };
    const names = new Map();
    for (const k of uf.keys()) {
        if (!k.startsWith('N:'))
            continue;
        const r = uf.find(k);
        if (!names.has(r))
            names.set(r, new Set());
        names.get(r).add(displayName.get(k) ?? k.slice(2));
    }
    const unconnected = [];
    for (const pn of pinNodes) {
        const r = uf.find(pn.key);
        const hasOther = pn.connected;
        if (!hasOther) {
            unconnected.push(pn.node);
            continue;
        }
        get(r).nodes.push(pn.node);
    }
    for (const { key, t } of termByKey) {
        const r = uf.find(key);
        const n = get(r);
        n.terminals.push({ kind: t.kind, label: t.label.text, sheet: t.sheet });
        if (!n.sheets.includes(t.sheet))
            n.sheets.push(t.sheet);
    }
    for (const [wkey, label] of labelsByRoot) {
        const n = get(uf.find(wkey));
        if (!n.labels.includes(label))
            n.labels.push(label);
    }
    for (const w of wires) {
        const n = groups.get(uf.find(sig(w)));
        if (n && !n.sheets.includes(w.sheet))
            n.sheets.push(w.sheet);
    }
    let auto = 0;
    const nets = [];
    for (const [root, n] of groups) {
        if (n.nodes.length === 0 && n.terminals.length === 0)
            continue;
        const nm = names.get(root);
        if (nm && nm.size) {
            const list = [...nm].sort();
            n.name = list[0];
            n.named = true;
            n.aliases = list.slice(1);
            const supply = list.filter((x) => /^(VCC|VDD|V\+|\+?\d+V\d*|AVCC|VBAT)$/i.test(x));
            const ground = list.filter((x) => /^(GND|VSS|AGND|DGND|0V|V-)$/i.test(x));
            if (supply.length && ground.length)
                warnings.push(`supply and ground joined in one net: ${list.join(', ')}`);
        }
        nets.push(n);
    }
    // stable ordering: named nets first (alphabetical), then by first node
    const firstNode = (n) => (n.nodes[0] ? `${n.nodes[0].ref}.${n.nodes[0].index}` : '');
    nets.sort((a, b) => (a.named === b.named ? (a.named ? a.name.localeCompare(b.name) : firstNode(a).localeCompare(firstNode(b))) : a.named ? -1 : 1));
    for (const n of nets)
        if (!n.named)
            n.name = `#${String(auto++).padStart(5, '0')}`;
    for (const n of nets)
        n.nodes.sort((a, b) => a.ref.localeCompare(b.ref, undefined, { numeric: true }) || a.index - b.index);
    return { nets, unconnected, busWires: model.wires.filter((w) => w.bus).length, warnings };
}
