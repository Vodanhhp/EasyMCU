/* EasyMCU Request Analyzer - deterministic Vietnamese rule engine (v2).
 * No network/API calls. It separates explicit facts, inferred behavior and unknowns.
 * Groups: LED đơn, nhiều LED, nút nhấn, LED 7 đoạn, LCD, Timer, ngắt, UART.
 */
(function (root) {
  "use strict";

  var DEFAULT_VOCAB = {
    led: ["led", "den led", "den"],
    sequential: ["lan luot", "chay duoi", "sang lan luot", "tung led", "tung den", "tung chiec"],
    pingpong: ["dao chieu", "chay qua lai", "qua lai", "chay nguoc lai", "quay nguoc", "den cuoi roi quay lai", "roi dao chieu", "roi quay lai"],
    blink: ["nhap nhay", "chop tat", "nhay lien tuc", "blink"],
    button: ["nut nhan", "nut bam", "cong tac", "button"],
    left: ["tu trai sang phai", "trai sang phai", "sang phai", "tu trai qua phai", "trai qua phai"],
    right: ["tu phai sang trai", "phai sang trai", "sang trai", "tu phai qua trai", "phai qua trai"],
    repeat: ["lap lai", "lap vo han", "lien tuc", "mai mai", "khong dung", "quay lai"]
  };

  var vocabulary = {};
  Object.keys(DEFAULT_VOCAB).forEach(function (k) { vocabulary[k] = DEFAULT_VOCAB[k].slice(); });
  var ready = (typeof fetch === "function" ? fetch("./data/request-vocabulary-vi.json") : Promise.reject(new Error("fetch unavailable")))
    .then(function (response) { if (!response.ok) throw new Error("Vocabulary HTTP " + response.status); return response.json(); })
    .then(function (data) {
      if (data && data.synonyms) {
        Object.keys(data.synonyms).forEach(function (key) {
          if (Array.isArray(data.synonyms[key])) vocabulary[key] = unique((DEFAULT_VOCAB[key] || []).concat(data.synonyms[key].map(ascii)));
        });
      }
    })
    .catch(function () { /* Dung tu dien mac dinh neu khong tai duoc JSON. */ });

  function ascii(text) {
    return String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[đĐ]/g, function (c) { return c === "đ" ? "d" : "D"; })
      .toLowerCase().replace(/[–—]/g, "-").replace(/\s+/g, " ").trim();
  }
  function hasAny(text, list) {
    return list.some(function (term) { return text.indexOf(term) !== -1; });
  }
  function unique(list) { return Array.from(new Set(list)); }
  function wordNum(w) {
    var map = { mot: 1, hai: 2, ba: 3, bon: 4, nam: 5, sau: 6, bay: 7, tam: 8, chin: 9, muoi: 10 };
    return map[w] || null;
  }
  function toMs(n, unit) {
    var v = Number(String(n).replace(",", "."));
    return /^(ms|mili)/i.test(unit || "") ? Math.round(v) : Math.round(v * 1000);
  }
  function parseDelay(text) {
    var m = text.match(/(?:moi|cach)\s*(\d+(?:[.,]\d+)?)\s*(mili\s*giay|ms|giay|s)\b/i);
    if (m) return toMs(m[1], m[2]);
    m = text.match(/(\d+(?:[.,]\d+)?)\s*(mili\s*giay|ms|giay|s)\b/i);
    if (m) return toMs(m[1], m[2]);
    if (/\bmoi\s+giay\b/.test(text) && !/\blan\s+moi\s+giay\b/.test(text)) return 1000;
    return null;
  }
  function parseOnOff(text) {
    var m = text.match(/sang\s*(\d+(?:[.,]\d+)?)\s*(mili\s*giay|ms|giay|s)?\s*roi\s*tat\s*(\d+(?:[.,]\d+)?)\s*(mili\s*giay|ms|giay|s)?/i);
    if (!m) return null;
    var unit = m[2] || m[4] || "ms";
    return { on_ms: toMs(m[1], m[2] || unit), off_ms: toMs(m[3], m[4] || unit) };
  }
  function parseRate(text) {
    var m = text.match(/(\d+)\s*lan\s*moi\s*giay/i);
    return m ? Number(m[1]) : null;
  }
  function parseFrequency(text) {
    var m = text.match(/(\d+(?:[.,]\d+)?)\s*(khz|hz)\b/i);
    if (!m) return null;
    var v = Number(m[1].replace(",", "."));
    return /khz/i.test(m[2]) ? Math.round(v * 1000) : Math.round(v);
  }
  function parsePort(text) {
    var m = text.match(/\bport\s*([0-3])\b/i);
    return m ? "P" + m[1] : null;
  }
  function portFromPin(pin) {
    var m = String(pin || "").match(/^P([0-3])/i);
    return m ? "P" + m[1] : null;
  }
  function parsePins(text) {
    var out = [], re = /\bp\s*([0-3])\s*[.\^]\s*([0-7])\b/ig, m;
    while ((m = re.exec(text))) {
      var pin = "P" + m[1] + "." + m[2];
      if (!out.some(function (x) { return x.pin === pin; })) out.push({ pin: pin, index: m.index });
    }
    return out;
  }
  function pinNear(text, kwRegex, pins) {
    var m = kwRegex.exec(text);
    if (!m) return null;
    var best = null, bestDist = 1e9;
    pins.forEach(function (p) {
      var d = p.index - m.index;
      if (d >= 0 && d < 80 && d < bestDist) { best = p.pin; bestDist = d; }
    });
    if (best) return best;
    pins.forEach(function (p) {
      var d = m.index - p.index;
      if (d >= 0 && d < 40 && d < bestDist) { best = p.pin; bestDist = d; }
    });
    return best;
  }
  function pinsNearAll(text, kwRegex, pins) {
    var out = [], re = new RegExp(kwRegex.source, "g"), m;
    while ((m = re.exec(text))) {
      var best = null, bestDist = 1e9;
      pins.forEach(function (p) {
        var d = p.index - m.index;
        if (d >= 0 && d < 60 && d < bestDist) { best = p.pin; bestDist = d; }
      });
      if (best && out.indexOf(best) === -1) out.push(best);
    }
    return out;
  }
  function parseLedCount(text) {
    var m = text.match(/\b(\d+|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi)\s*(?:con|chiec|bong)?\s*(?:led|den)\b(?!\s*7\s*doan)/);
    if (m) {
      var n = /^\d+$/.test(m[1]) ? Number(m[1]) : wordNum(m[1]);
      if (n) return n;
    }
    m = text.match(/\b(?:led|den)\s*(?:x|:)?\s*(\d+)\b(?!\s*doan)/);
    if (m) return Number(m[1]);
    if (/\bled don\b/.test(text)) return 1;
    return null;
  }
  function parseButtonCount(text) {
    var m = text.match(/\b(\d+|mot|hai|ba|bon)\s*(?:nut nhan|nut bam|nut|cong tac)\b/);
    if (m) {
      var n = /^\d+$/.test(m[1]) ? Number(m[1]) : wordNum(m[1]);
      if (n) return n;
    }
    var c = (text.match(/\bnut\b/g) || []).length;
    return c >= 2 ? 2 : 1;
  }
  function parseLevel(text) {
    if (/\bmuc cao\b|\bhigh\b/.test(text)) return "high";
    if (/\bmuc thap\b|\blow\b/.test(text)) return "low";
    return null;
  }
  function extractLcdLines(original) {
    var lines = [];
    var two = original.match(/dòng\s*1\s*(?:là|:)?\s*(.+?)\s*,\s*dòng\s*2\s*(?:là|:)?\s*(.+?)\s*(?:trên|ở|$)/i);
    if (two) return [two[1].trim(), two[2].trim()];
    var one = original.match(/dòng chữ\s+(.+?)\s*(?:trên|ở|$)/i) || original.match(/chữ\s+([A-Za-z0-9 ]+?)\s*(?:trên|ở|$)/i);
    if (one) lines.push(one[1].trim());
    return lines;
  }

  function analyze(input) {
    var original = String(input || "").trim();
    var text = ascii(original);
    var facts = [], interpretations = [], unknowns = [], warnings = [], components = [];
    var pins = parsePins(text);
    var pinNames = pins.map(function (p) { return p.pin; });
    var port = parsePort(text);
    var delay = parseDelay(text);
    var level = parseLevel(text);
    var onOff = parseOnOff(text);
    var rate = parseRate(text);
    var freq = parseFrequency(text);

    var isLcd = /\blcd\b/.test(text) || (/\bman hinh\b/.test(text) && /16x2|1602/.test(text));
    var is7seg = /7\s*doan|bay doan|seven\s*segment/.test(text);
    var isTimer = (/\btimer\b|bo dinh thoi/.test(text)) && !/\bngat\b/.test(text);
    var isInterrupt = /\bngat\b|\binterrupt\b|\bint[01]\b/.test(text);
    var isUart = /\buart\b|truyen thong noi tiep|\bserial\b/.test(text);
    var isButton = hasAny(text, vocabulary.button) || /\bnhan nut\b|\bnut\b/.test(text);
    var isLed = hasAny(text, vocabulary.led) || /\bden\b/.test(text);
    var isGpio = /xuat muc (cao|thap)|xuat tin hieu/.test(text);

    var kind = "unknown";
    var mode = null;
    var downstream = false;
    var behavior = { mode: null, led_count: null, delay_ms: delay, repeat: null };
    var hardware = { mcu: null, port: port, pins: pinNames, led_active_level: level };

    if (isLcd && !isUart) {
      kind = "lcd_display"; mode = "lcd";
      var size = (text.match(/\b(16x2|16x4|20x4|20x2|8x2)\b/) || [])[1] || null;
      var iface = /4\s*bit|4-bit/.test(text) ? "4bit" : (/8\s*bit/.test(text) ? "8bit" : null);
      var lcdSub = "text";
      if (/xoa man hinh/.test(text)) lcdSub = "clear";
      else if (/nhiet do/.test(text)) lcdSub = "temperature";
      else if (/hai dong|2 dong/.test(text)) lcdSub = "two_lines";
      else if (/so dem|dem tang|gia tri dem/.test(text)) lcdSub = "counter";
      var lines = extractLcdLines(original);
      components.push({ type: "lcd", size: size, certainty: "explicit" });
      facts.push("Thiết bị hiển thị: LCD" + (size ? " " + size : "") + ".");
      if (port) facts.push("Cổng điều khiển được nêu rõ: " + port + ".");
      if (iface) facts.push("Chế độ giao tiếp LCD: " + iface + ".");
      if (lines.length) facts.push("Nội dung hiển thị: " + lines.join(" / ") + ".");
      if (lcdSub === "counter" && delay !== null) facts.push("Thời gian cập nhật: " + delay + " ms.");
      interpretations.push("Hệ thống hiểu đây là bài hiển thị thông tin lên LCD" + (size ? " " + size : "") + ".");
      if (!port) unknowns.push("Chưa xác định cổng/chân nối LCD.");
      if (!iface) unknowns.push("Chưa xác định giao tiếp LCD 4 bit hay 8 bit.");
      unknowns.push("Chưa xác định các chân RS, RW, EN và D4–D7 nối với MCU.");
      if (!lines.length && (lcdSub === "text" || lcdSub === "two_lines")) unknowns.push("Chưa xác định nội dung chữ cần hiển thị.");
      if (lcdSub === "counter" && delay === null) unknowns.push("Chưa xác định thời gian giữa các lần cập nhật số đếm.");
      if (lcdSub === "temperature") unknowns.push("Chưa xác định loại cảm biến nhiệt độ và cách đọc.");
      behavior = { mode: "lcd", subtype: lcdSub, lcd_size: size, interface: iface, lines: lines, delay_ms: delay, repeat: null };
      downstream = false;
    } else if (is7seg) {
      kind = "led_7seg"; mode = "seven_segment";
      var dg = text.match(/\b(\d+)\s*(?:led\s*)?7\s*doan/) || text.match(/\b(?:led\s*)?7\s*doan\s*(?:x|:)?\s*(\d+)/);
      var digits = dg ? Number(dg[1]) : 1;
      if (!digits || digits < 1) digits = 1;
      var common = /anode chung/.test(text) ? "common_anode" : (/cathode chung/.test(text) ? "common_cathode" : null);
      var segSub = "single_digit", from = null, to = null, chars = null;
      var range = text.match(/tu\s*(\d+)\s*den\s*(\d+)/);
      var charMatch = text.match(/chu\s+([a-z](?:\s*,\s*[a-z])+)/);
      if (range) { segSub = "count_up"; from = Number(range[1]); to = Number(range[2]); }
      else if (charMatch) { segSub = "chars"; chars = charMatch[1].split(/\s*,\s*/); }
      else if (/dem/.test(text)) { segSub = "count_up"; from = 0; to = 9; }
      else { var num = text.match(/so\s*(\d+)/); if (num) { segSub = "single_digit"; from = Number(num[1]); to = Number(num[1]); } }
      if (digits > 1 || /quet dong/.test(text)) segSub = "multiplex";
      components.push({ type: "led_7_segment", quantity: digits, certainty: "explicit" });
      facts.push("Thiết bị hiển thị: LED 7 đoạn, số chữ số: " + digits + ".");
      if (port) facts.push("Cổng điều khiển được nêu rõ: " + port + ".");
      if (common) facts.push("Loại LED 7 đoạn: " + (common === "common_anode" ? "anode chung" : "cathode chung") + ".");
      if (segSub === "count_up") facts.push("Dải số cần hiển thị: " + from + " đến " + to + ".");
      if (segSub === "chars") facts.push("Các ký tự cần hiển thị: " + chars.join(", ") + ".");
      if (segSub === "single_digit" && from !== null) facts.push("Số cần hiển thị: " + from + ".");
      if (delay !== null) facts.push("Thời gian được đề cập: " + delay + " ms.");
      interpretations.push("Hệ thống hiểu đây là bài điều khiển LED 7 đoạn" + (segSub === "multiplex" ? " nhiều chữ số (quét động)" : "") + ".");
      if (!port) unknowns.push("Chưa xác định cổng nối LED 7 đoạn.");
      if (!common) unknowns.push("Chưa xác định LED 7 đoạn loại anode chung hay cathode chung.");
      unknowns.push("Chưa xác định thứ tự chân đoạn a–g (và dp) nối với MCU.");
      if (segSub === "count_up" && delay === null) unknowns.push("Chưa xác định thời gian giữa các số.");
      if (segSub === "multiplex") unknowns.push("Chưa xác định các chân chọn chữ số và thời gian quét.");
      if (digits > 2) warnings.push("Nhiều LED 7 đoạn cần thêm mạch giải mã hoặc nhiều chân điều khiển; cần kiểm tra số chân khả dụng.");
      behavior = { mode: "seven_segment", subtype: segSub, digits: digits, common: common, from: from, to: to, chars: chars, delay_ms: delay, repeat: null };
      downstream = false;
    } else if (isTimer) {
      kind = "timer"; mode = "timer";
      var tPort = port || (pinNames.length ? portFromPin(pinNames[0]) : null);
      hardware.port = tPort;
      var tNo = (text.match(/\btimer\s*([01])\b/) || [])[1];
      tNo = tNo !== undefined ? Number(tNo) : null;
      var tMode = (text.match(/che do\s*([0-3])\b/) || [])[1];
      tMode = tMode !== undefined ? Number(tMode) : null;
      var tSub = "delay";
      if (/dem so xung|dem xung|dem su kien/.test(text)) tSub = "counter";
      else if (/xung vuong|tao xung/.test(text)) tSub = "square_wave";
      else if (isLed && hasAny(text, vocabulary.blink)) tSub = "blink";
      else if (/delay|tao tre|\btre\b/.test(text)) tSub = "delay";
      var tLedPin = pinNear(text, /\bled\b/, pins);
      components.push({ type: "timer", index: tNo, certainty: tNo !== null ? "explicit" : "inferred" });
      facts.push("Sử dụng Timer" + (tNo !== null ? " " + tNo : "") + ".");
      if (tMode !== null) facts.push("Chế độ Timer: " + tMode + ".");
      if (delay !== null) facts.push("Thời gian được đề cập: " + delay + " ms.");
      if (freq !== null) facts.push("Tần số được đề cập: " + freq + " Hz.");
      if (tPort) facts.push("Cổng điều khiển được nêu rõ: " + tPort + ".");
      if (tLedPin) facts.push("Chân LED được nêu rõ: " + tLedPin + ".");
      interpretations.push("Hệ thống hiểu đây là bài dùng Timer" + (tNo !== null ? " " + tNo : "") + " của 8051" +
        (tSub === "delay" ? " để tạo thời gian trễ" : tSub === "square_wave" ? " để tạo xung vuông" : tSub === "counter" ? " để đếm xung ngoài" : " để tạo nhịp nhấp nháy LED") + ".");
      if (tNo === null) unknowns.push("Chưa xác định dùng Timer 0 hay Timer 1.");
      if (tMode === null) unknowns.push("Chưa xác định chế độ Timer (0–3).");
      if (tSub === "delay" && delay === null) unknowns.push("Chưa xác định thời gian trễ cần tạo.");
      if (tSub === "square_wave" && freq === null) unknowns.push("Chưa xác định tần số xung cần tạo.");
      if (tSub === "square_wave" && !tLedPin) unknowns.push("Chưa xác định chân xuất xung.");
      if (tSub === "counter") unknowns.push("Chưa xác định chân đếm xung (T0/T1) và cách hiển thị kết quả.");
      unknowns.push("Chưa xác định giá trị nạp lại thanh ghi Timer theo tần số thạch anh.");
      hardware.led_pin = tLedPin;
      behavior = { mode: "timer", subtype: tSub, timer: tNo, timer_mode: tMode, delay_ms: delay, frequency_hz: freq, led_pin: tLedPin, repeat: null };
      downstream = false;
    } else if (isInterrupt) {
      kind = "interrupt"; mode = "interrupt";
      var intSource = "external", intNo = null;
      if (/ngat\s*timer/.test(text) || (/\bngat\b/.test(text) && /timer\s*[01]/.test(text))) {
        intSource = "timer";
        intNo = Number((text.match(/timer\s*([01])/) || [])[1]);
      } else if (/\bint0\b/.test(text)) { intSource = "external"; intNo = 0; }
      else if (/\bint1\b/.test(text)) { intSource = "external"; intNo = 1; }
      var intPin = intSource === "external" ? (intNo === 0 ? "P3.2" : intNo === 1 ? "P3.3" : null) : null;
      var explicitIntPin = pinNear(text, /\bint[01]\b/, pins);
      if (explicitIntPin) intPin = explicitIntPin;
      var iLedPin = pinNear(text, /\bled\b/, pins);
      var iLedCount = parseLedCount(text);
      var iPort = port || (iLedPin ? portFromPin(iLedPin) : null);
      hardware.port = iPort;
      var iSub = "toggle";
      if (/uu tien/.test(text)) iSub = "priority";
      else if (/dem so lan|dem/.test(text)) iSub = "count";
      else if (/trong\s*\d+\s*(ms|giay)/.test(text)) iSub = "pulse";
      else if (/dao trang thai|bat tat/.test(text)) iSub = "toggle";
      else if (/bat/.test(text)) iSub = "turn_on";
      components.push({ type: "interrupt", source: intSource, index: intNo, certainty: intNo !== null ? "explicit" : "inferred" });
      if (iLedCount !== null) components.push({ type: "led", quantity: iLedCount, certainty: "explicit" });
      facts.push("Sử dụng ngắt " + (intSource === "timer" ? "Timer" + (intNo !== null ? " " + intNo : "") : (intNo === 0 ? "ngoài INT0" : intNo === 1 ? "ngoài INT1" : "ngoài")) + ".");
      if (intPin) facts.push("Chân ngắt ngoài theo chuẩn 8051: " + intPin + ".");
      if (iLedPin) facts.push("Chân LED được nêu rõ: " + iLedPin + ".");
      if (iPort) facts.push("Cổng điều khiển được nêu rõ: " + iPort + ".");
      if (iLedCount !== null) facts.push("Số lượng LED được nêu rõ: " + iLedCount + ".");
      if (delay !== null) facts.push("Thời gian được đề cập: " + delay + " ms.");
      if (/\bint1\b/.test(text) && intNo === 0) facts.push("Đề bài có nhắc thêm INT1 (chân P3.3 theo chuẩn 8051).");
      interpretations.push("Hệ thống hiểu đây là bài dùng ngắt " + (intSource === "timer" ? "Timer" : "ngoài") + " của 8051 để " +
        (iSub === "toggle" ? "đảo trạng thái LED" : iSub === "count" ? "đếm số lần nhấn" : iSub === "pulse" ? "bật LED trong một khoảng thời gian rồi tắt" : iSub === "priority" ? "xét mức ưu tiên giữa các ngắt" : "bật LED") + ".");
      if (intNo === null) unknowns.push("Chưa xác định dùng ngắt INT0 hay INT1.");
      if (intSource === "external" && !explicitIntPin) unknowns.push("Chưa xác định chân nút nhấn nối với chân ngắt (INT0 = P3.2, INT1 = P3.3).");
      if (!iLedPin && iLedCount === null) unknowns.push("Chưa xác định chân hoặc thiết bị đầu ra.");
      if (iSub === "count") unknowns.push("Chưa xác định cách hiển thị số lần nhấn (LED hay LCD).");
      if (iSub === "priority") unknowns.push("Chưa xác định hành động cụ thể của từng ngắt.");
      unknowns.push("Chưa xác định kiểu tác động ngắt (mức thấp, sườn xuống hoặc sườn lên).");
      hardware.interrupt_pin = intPin;
      hardware.led_pin = iLedPin;
      behavior = { mode: "interrupt", subtype: iSub, source: intSource, interrupt: intNo, interrupt_pin: intPin, led_pin: iLedPin, led_count: iLedCount, delay_ms: delay, repeat: null };
      downstream = false;
    } else if (isUart) {
      kind = "uart"; mode = "uart";
      var baud = (text.match(/(\d+)\s*baud/) || [])[1];
      baud = baud ? Number(baud) : null;
      var uSub = "send_text";
      if (/nhan lenh|lenh qua uart|dieu khien led/.test(text)) uSub = "command_led";
      else if (/hien thi ky tu nhan duoc len lcd|len lcd/.test(text)) uSub = "lcd_echo";
      else if (/nhan duoc.*tro lai|gui ky tu nhan duoc|echo/.test(text)) uSub = "echo";
      else if (/gia tri dem|dem tang/.test(text)) uSub = "send_counter";
      else if (/gui dong chu|gui chu|hello/.test(text)) uSub = "send_text";
      var uLedPin = pinNear(text, /\bled\b/, pins);
      var uPort = port || (uLedPin ? portFromPin(uLedPin) : null);
      hardware.port = uPort;
      components.push({ type: "uart", baud: baud, certainty: "explicit" });
      facts.push("Sử dụng giao tiếp UART" + (baud ? " " + baud + " baud" : "") + ".");
      if (uPort) facts.push("Cổng điều khiển được nêu rõ: " + uPort + ".");
      if (uLedPin) facts.push("Chân LED được nêu rõ: " + uLedPin + ".");
      if (delay !== null) facts.push("Thời gian được đề cập: " + delay + " ms.");
      interpretations.push("Hệ thống hiểu đây là bài dùng UART của 8051 để " +
        (uSub === "send_text" ? "gửi dòng chữ ra máy tính" : uSub === "echo" ? "gửi lại ký tự nhận được" : uSub === "command_led" ? "nhận lệnh điều khiển LED" : uSub === "send_counter" ? "gửi giá trị đếm" : "hiển thị ký tự nhận được lên LCD") + ".");
      if (baud === null) unknowns.push("Chưa xác định tốc độ baud.");
      if (uSub === "send_text") unknowns.push("Chưa xác định nội dung chữ cần gửi.");
      if (uSub === "command_led") unknowns.push("Chưa xác định cú pháp lệnh nhận qua UART.");
      if (uSub === "lcd_echo") unknowns.push("Chưa xác định kết nối LCD và định dạng dữ liệu nhận.");
      unknowns.push("Chưa xác định cấu hình chân TXD/RXD và thạch anh dùng cho tốc độ baud.");
      hardware.led_pin = uLedPin;
      behavior = { mode: "uart", subtype: uSub, baud: baud, led_pin: uLedPin, delay_ms: delay, repeat: null };
      downstream = false;
    } else if (isButton && isLed) {
      kind = "button_led"; mode = "button_led";
      var btnCount = parseButtonCount(text);
      var btnPins = pinsNearAll(text, /\bnut\b/, pins);
      var bLedPin = pinNear(text, /\bled\b/, pins);
      var bPort = port || (bLedPin ? portFromPin(bLedPin) : null);
      hardware.port = bPort;
      var bSub = "control";
      if ((/nut\s*(?:nhan\s*)?(?:on|bat)\b/.test(text) && /nut\s*(?:nhan\s*)?(?:off|tat)\b/.test(text)) || /\bon\s*\/\s*off\b/.test(text) || (btnPins.length >= 2 && /bat/.test(text) && /tat/.test(text))) bSub = "two_button_on_off";
      else if (/dem so lan nhan|dem so lan/.test(text)) bSub = "count_presses";
      else if (/giu.*sang|tha.*tat|giu thi|tha thi/.test(text)) bSub = "hold";
      else if (/nhan lan nua|dao trang thai|bat\/tat|bat tat/.test(text)) bSub = "toggle";
      else if (/dieu khien/.test(text)) bSub = "control";
      else if (/bat/.test(text) && /tat/.test(text)) bSub = "toggle";
      else if (/bat/.test(text)) bSub = "turn_on";
      var bLedCount = parseLedCount(text);
      components.push({ type: "button", quantity: btnCount, certainty: "explicit" });
      components.push({ type: "led", quantity: bLedCount, certainty: bLedCount !== null ? "explicit" : "explicit_type" });
      facts.push("Số nút nhấn: " + btnCount + ".");
      if (bLedCount !== null) facts.push("Số lượng LED được nêu rõ: " + bLedCount + ".");
      if (btnPins.length) facts.push("Chân nút nhấn được nêu rõ: " + btnPins.join(", ") + ".");
      if (bLedPin) facts.push("Chân LED được nêu rõ: " + bLedPin + ".");
      if (bPort) facts.push("Cổng điều khiển được nêu rõ: " + bPort + ".");
      interpretations.push("Hệ thống hiểu đây là bài dùng nút nhấn điều khiển LED: " +
        (bSub === "two_button_on_off" ? "một nút bật LED và một nút tắt LED." :
          bSub === "toggle" ? "mỗi lần nhấn nút thì LED đảo trạng thái bật/tắt." :
            bSub === "hold" ? "giữ nút thì LED sáng, thả nút thì LED tắt." :
              bSub === "count_presses" ? "đếm số lần nhấn nút và hiển thị kết quả." :
                bSub === "turn_on" ? "nhấn nút thì bật LED." : "cần làm rõ quan hệ điều khiển giữa nút nhấn và LED."));
      if (bSub === "control") unknowns.push("Chưa xác định nút nhấn là tín hiệu vào của 8051 hay đóng/ngắt trực tiếp mạch LED.");
      if (bSub === "control" || bSub === "toggle" || bSub === "hold") unknowns.push("Chưa xác định kiểu tác động nút nhấn (nhấn = LOW hay HIGH).");
      if (!bLedPin && bLedCount === null) unknowns.push("Chưa xác định chân LED.");
      if (bSub === "two_button_on_off" && btnPins.length < 2) unknowns.push("Chưa xác định chân cho từng nút ON và OFF.");
      if (bSub === "count_presses") unknowns.push("Chưa xác định cách hiển thị số lần nhấn.");
      hardware.button_pins = btnPins;
      hardware.on_pin = bSub === "two_button_on_off" ? (btnPins[0] || null) : null;
      hardware.off_pin = bSub === "two_button_on_off" ? (btnPins[1] || null) : null;
      hardware.led_pin = bLedPin;
      behavior = { mode: "button_led", button_mode: bSub, button_count: btnCount, led_count: bLedCount, delay_ms: delay, repeat: null };
      downstream = bSub === "two_button_on_off" || bSub === "control" || bSub === "turn_on" || bSub === "toggle" || bSub === "hold";
    } else if (isLed || isGpio) {
      var count = parseLedCount(text);
      if (count === null && pins.length === 1) {
        count = 1;
        interpretations.push("Có một chân LED được nêu nên hiểu là 1 LED.");
      }
      var pingpong = hasAny(text, vocabulary.pingpong) || (hasAny(text, vocabulary.sequential) && hasAny(text, vocabulary.left) && hasAny(text, vocabulary.right));
      var sequential = hasAny(text, vocabulary.sequential);
      var alternate = /xen ke|chan le/.test(text);
      var allAtOnce = /dong thoi|cung luc/.test(text);
      var blink = hasAny(text, vocabulary.blink) || !!onOff || rate !== null;
      var action = /xuat muc/.test(text) ? "set" : (/tat/.test(text) && !/bat/.test(text) ? "off" : (/bat|sang/.test(text) ? "on" : null));
      var dir = null;
      if (hasAny(text, vocabulary.left)) dir = "left_to_right";
      if (hasAny(text, vocabulary.right)) dir = "right_to_left";
      if (pingpong && dir) dir = dir + "_then_reverse";
      var explicitRepeat = hasAny(text, vocabulary.repeat);
      var ledPin = pinNear(text, /\b(?:led|den)\b/, pins) || (pins.length === 1 ? pins[0].pin : null);
      var ledPort = port || (pins.length ? portFromPin(pins[0].pin) : null);
      hardware.port = ledPort;

      if (isGpio && !isLed) {
        kind = "gpio_output"; mode = "output";
        components.push({ type: "gpio_output", certainty: "explicit" });
        facts.push("Yêu cầu xuất mức logic ra chân " + (pinNames[0] || "chưa xác định") + ".");
        if (level) facts.push("Mức logic được nêu rõ: " + (level === "high" ? "cao (HIGH)" : "thấp (LOW)") + ".");
        interpretations.push("Hệ thống hiểu đây là bài xuất mức " + (level === "low" ? "thấp" : "cao") + " ra một chân GPIO.");
        if (!pinNames.length) unknowns.push("Chưa xác định chân cần xuất mức.");
        if (!level) unknowns.push("Chưa xác định mức logic cần xuất.");
        hardware.led_pin = pinNames[0] || null;
        behavior = { mode: "output", action: "set", led_count: null, delay_ms: delay, repeat: null };
        downstream = true;
      } else if (pingpong) {
        kind = "led_ping_pong"; mode = "ping_pong";
        components.push({ type: "led", quantity: count, certainty: count !== null ? "explicit" : "explicit_type" });
        if (count !== null) facts.push("Số lượng LED được nêu rõ: " + count + ".");
        if (ledPort) facts.push("Cổng điều khiển được nêu rõ: " + ledPort + ".");
        if (delay !== null) facts.push("Thời gian chuyển LED được đề cập: " + delay + " ms.");
        if (dir) facts.push("Chiều chạy được nêu rõ: " + (dir.indexOf("right") === 0 ? "từ phải sang trái, sau đó đảo chiều" : "từ trái sang phải, sau đó đảo chiều") + ".");
        if (explicitRepeat) facts.push("Người dùng có nêu yêu cầu lặp lại/liên tục.");
        interpretations.push("Hệ thống hiểu đây là hiệu ứng LED chạy tuần tự theo một chiều, đến cuối dãy thì đổi hướng chạy ngược lại.");
        interpretations.push("Đề xuất cách hiểu: mỗi thời điểm chỉ có một LED sáng. Đây là giả định chức năng, cần người dùng xác nhận.");
        if (count === null) unknowns.push("Chưa xác định số lượng LED.");
        if (!ledPort) unknowns.push("Chưa xác định cổng điều khiển LED.");
        unknowns.push("Chưa xác định thứ tự LED vật lý từ trái sang phải tương ứng với các chân MCU.");
        unknowns.push("Chưa xác định có lặp lại LED ở hai đầu khi đổi hướng hay không.");
        if (!explicitRepeat) unknowns.push("Chưa rõ chu trình có lặp liên tục sau khi quay về đầu hay chỉ chạy một lượt.");
        if (!level) unknowns.push("Chưa xác định LED tác động mức HIGH hay LOW.");
        if (delay === null) unknowns.push("Chưa xác định thời gian chuyển từ LED này sang LED tiếp theo.");
        behavior = { mode: "ping_pong", led_count: count, delay_ms: delay, direction: dir, repeat: explicitRepeat ? true : null };
        downstream = true;
      } else if (sequential) {
        kind = "led_sequential"; mode = "sequential";
        components.push({ type: "led", quantity: count, certainty: count !== null ? "explicit" : "explicit_type" });
        if (count !== null) facts.push("Số lượng LED được nêu rõ: " + count + ".");
        if (ledPort) facts.push("Cổng điều khiển được nêu rõ: " + ledPort + ".");
        if (delay !== null) facts.push("Thời gian chuyển LED được đề cập: " + delay + " ms.");
        if (dir) facts.push("Chiều chạy được nêu rõ: " + (dir === "right_to_left" ? "từ phải sang trái" : "từ trái sang phải") + ".");
        if (explicitRepeat) facts.push("Người dùng có nêu yêu cầu lặp lại/liên tục.");
        interpretations.push("Hệ thống hiểu đây là hiệu ứng LED sáng lần lượt theo một chiều, sau đó lặp lại từ đầu.");
        if (count === null) unknowns.push("Chưa xác định số lượng LED.");
        if (!ledPort) unknowns.push("Chưa xác định cổng điều khiển LED.");
        unknowns.push("Chưa xác định thứ tự LED vật lý tương ứng với các chân MCU.");
        if (!level) unknowns.push("Chưa xác định LED tác động mức HIGH hay LOW.");
        if (delay === null) unknowns.push("Chưa xác định thời gian chuyển từ LED này sang LED tiếp theo.");
        behavior = { mode: "sequential", led_count: count, delay_ms: delay, direction: dir || "left_to_right", repeat: explicitRepeat ? true : null };
        downstream = true;
      } else if (alternate) {
        kind = "led_alternate"; mode = "alternate";
        components.push({ type: "led", quantity: count, certainty: count !== null ? "explicit" : "explicit_type" });
        if (count !== null) facts.push("Số lượng LED được nêu rõ: " + count + ".");
        if (ledPort) facts.push("Cổng điều khiển được nêu rõ: " + ledPort + ".");
        if (delay !== null) facts.push("Thời gian đảo trạng thái được đề cập: " + delay + " ms.");
        interpretations.push("Hệ thống hiểu đây là hiệu ứng LED sáng xen kẽ hai nhóm chẵn và lẻ, đảo trạng thái theo chu kỳ.");
        if (count === null) unknowns.push("Chưa xác định số lượng LED.");
        if (!ledPort) unknowns.push("Chưa xác định cổng điều khiển LED.");
        if (!level) unknowns.push("Chưa xác định LED tác động mức HIGH hay LOW.");
        if (delay === null) unknowns.push("Chưa xác định thời gian giữa hai lần đảo trạng thái.");
        behavior = { mode: "alternate", led_count: count, delay_ms: delay, repeat: true };
        downstream = true;
      } else if (allAtOnce && (/tat/.test(text) || delay !== null || blink)) {
        kind = "led_all_blink"; mode = "all_blink";
        components.push({ type: "led", quantity: count, certainty: count !== null ? "explicit" : "explicit_type" });
        if (count !== null) facts.push("Số lượng LED được nêu rõ: " + count + ".");
        if (ledPort) facts.push("Cổng điều khiển được nêu rõ: " + ledPort + ".");
        if (delay !== null) facts.push("Thời gian được đề cập: " + delay + " ms.");
        interpretations.push("Hệ thống hiểu đây là hiệu ứng tất cả LED sáng đồng thời rồi tắt đồng thời theo chu kỳ.");
        if (count === null) unknowns.push("Chưa xác định số lượng LED.");
        if (!ledPort) unknowns.push("Chưa xác định cổng điều khiển LED.");
        if (!level) unknowns.push("Chưa xác định LED tác động mức HIGH hay LOW.");
        if (delay === null) unknowns.push("Chưa xác định thời gian sáng/tắt.");
        behavior = { mode: "all_blink", led_count: count, delay_ms: delay, repeat: true };
        downstream = true;
      } else if (blink) {
        kind = "led_blink"; mode = "blink";
        components.push({ type: "led", quantity: count, certainty: count !== null ? "explicit" : "explicit_type" });
        var half = null, period = null, speed = null;
        if (onOff) { half = onOff.on_ms; period = onOff.on_ms + onOff.off_ms; }
        else if (rate) { period = Math.round(1000 / rate); half = Math.round(period / 2); }
        else if (delay !== null) { period = delay; half = Math.round(delay / 2); }
        else if (/nhanh/.test(text)) speed = "fast";
        else if (/cham/.test(text)) speed = "slow";
        if (count !== null) facts.push("Số lượng LED được nêu rõ: " + count + ".");
        if (ledPort) facts.push("Cổng điều khiển được nêu rõ: " + ledPort + ".");
        if (pinNames.length) facts.push("Các chân được nêu rõ: " + pinNames.join(", ") + ".");
        if (delay !== null) facts.push("Thời gian được đề cập: " + delay + " ms.");
        if (onOff) facts.push("Thời gian sáng " + onOff.on_ms + " ms, tắt " + onOff.off_ms + " ms.");
        if (rate) facts.push("Tần số nhấp nháy được nêu: " + rate + " lần mỗi giây.");
        interpretations.push("LED được yêu cầu bật/tắt lặp lại để tạo hiệu ứng nhấp nháy.");
        if (period !== null) interpretations.push("Chu kỳ nhấp nháy " + period + " ms; mỗi pha sáng/tắt khoảng " + half + " ms.");
        if (speed === "fast") interpretations.push("Nhấp nháy nhanh: gợi ý mỗi pha khoảng 100 ms, cần người dùng xác nhận.");
        if (speed === "slow") interpretations.push("Nhấp nháy chậm: gợi ý mỗi pha khoảng 1000 ms, cần người dùng xác nhận.");
        if (count === null) unknowns.push("Chưa xác định số lượng LED.");
        if (!pinNames.length && !ledPort) unknowns.push("Chưa xác định chân hoặc cổng điều khiển LED.");
        if (half === null) unknowns.push("Chưa xác định chu kỳ hoặc thời gian bật/tắt.");
        if (!level) unknowns.push("Chưa xác định LED tác động mức HIGH hay LOW.");
        behavior = { mode: "blink", led_count: count, delay_ms: half, period_ms: period, on_ms: onOff ? onOff.on_ms : null, off_ms: onOff ? onOff.off_ms : null, speed: speed, repeat: true };
        downstream = true;
      } else {
        kind = "led_output"; mode = "output";
        components.push({ type: "led", quantity: count, certainty: count !== null ? "explicit" : "explicit_type" });
        if (count !== null) facts.push("Số lượng LED được nêu rõ: " + count + ".");
        if (ledPort) facts.push("Cổng điều khiển được nêu rõ: " + ledPort + ".");
        if (pinNames.length) facts.push("Các chân được nêu rõ: " + pinNames.join(", ") + ".");
        if (level) facts.push("Mức logic được nêu rõ: " + (level === "high" ? "cao (HIGH)" : "thấp (LOW)") + ".");
        if (delay !== null) facts.push("Thời gian được đề cập: " + delay + " ms.");
        if (action === "on") interpretations.push("Hệ thống hiểu yêu cầu là bật LED ở mức " + (level === "low" ? "thấp (LOW)" : "cao (HIGH)") + ".");
        else if (action === "off") interpretations.push("Hệ thống hiểu yêu cầu là tắt LED ở mức " + (level === "low" ? "thấp (LOW)" : "cao (HIGH)") + ".");
        else if (action === "set") interpretations.push("Hệ thống hiểu yêu cầu là xuất mức " + (level === "low" ? "thấp" : "cao") + " ra chân.");
        else interpretations.push("Nhận diện được LED nhưng chưa đủ thông tin về hành vi cần thực hiện.");
        if (!pinNames.length && !ledPort) unknowns.push("Chưa xác định chân hoặc cổng điều khiển LED.");
        if (!action) unknowns.push("Chưa xác định trạng thái hoặc quy luật điều khiển LED.");
        if (!level && action !== "off") unknowns.push("Chưa xác định LED tác động mức HIGH hay LOW.");
        if (count === null) unknowns.push("Chưa xác định số lượng LED.");
        behavior = { mode: "output", action: action, led_count: count, delay_ms: delay, repeat: null };
        downstream = true;
      }
      hardware.led_pin = ledPin;
    } else if (isButton) {
      kind = "button_input"; mode = "button";
      var onlyCount = parseButtonCount(text);
      components.push({ type: "button", quantity: onlyCount, certainty: "explicit" });
      facts.push("Số nút nhấn: " + onlyCount + ".");
      if (pinNames.length) facts.push("Các chân được nêu rõ: " + pinNames.join(", ") + ".");
      interpretations.push("Nhận diện được nút nhấn/công tắc nhưng chưa xác định thiết bị đầu ra và hành vi.");
      unknowns.push("Chưa xác định thiết bị đầu ra và phản ứng khi nhấn/thả.");
      behavior = { mode: "button", button_count: onlyCount, delay_ms: delay, repeat: null };
      downstream = false;
    }

    if (delay !== null && facts.indexOf("Thời gian được đề cập: " + delay + " ms.") === -1) facts.push("Thời gian được đề cập: " + delay + " ms.");
    if (count !== undefined && count !== null && count > 8 && ledPort) warnings.push("Một cổng 8051 có 8 bit; số LED vượt quá 8 cần phân bổ thêm chân hoặc mạch mở rộng.");
    if (kind === "led_ping_pong" || kind === "led_sequential" || kind === "led_alternate" || kind === "led_all_blink") {
      if (count !== null && count > 0 && count <= 8 && ledPort) interpretations.push("Số LED nằm trong phạm vi một port 8 bit; việc gán từng chân sẽ thực hiện ở bước cấu hình phần cứng.");
    }

    var recognized = kind !== "unknown";
    return {
      schema_version: "2.0.0",
      original: original,
      normalized: text,
      intent: kind,
      facts: facts,
      interpretations: interpretations,
      components: components,
      hardware: hardware,
      behavior: behavior,
      unknowns: unique(unknowns),
      warnings: warnings,
      recognized: recognized,
      downstream_supported: downstream,
      status: !recognized ? "not_understood" : unknowns.length ? "needs_confirmation" : "recognized"
    };
  }

  root.EasyMCURequestAnalyzer = {
    analyze: analyze,
    ready: ready,
    normalize: ascii,
    version: "2.0.0"
  };
})(typeof window !== "undefined" ? window : globalThis);
