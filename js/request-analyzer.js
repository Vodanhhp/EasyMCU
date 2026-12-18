/* EasyMCU Request Analyzer - deterministic Vietnamese rule engine.
 * No network/API calls. It separates explicit facts, inferred behavior and unknowns.
 */
(function (root) {
  "use strict";

  var DEFAULT_VOCAB = {
    led: ["led", "den led", "den"],
    sequential: ["lan luot", "chay duoi", "sang lan luot", "tung led", "tung den"],
    pingpong: ["dao chieu", "chay qua lai", "qua lai", "chay nguoc lai", "quay nguoc", "den cuoi roi quay lai", "roi dao chieu"],
    blink: ["nhap nhay", "chop tat", "nhay lien tuc", "blink"],
    button: ["nut nhan", "nut bam", "cong tac", "button"],
    left: ["tu trai sang phai", "trai sang phai", "sang phai"],
    right: ["tu phai sang trai", "phai sang trai", "sang trai"],
    repeat: ["lap lai", "lap vo han", "lien tuc", "mai mai", "khong dung"]
  };

  var vocabulary = DEFAULT_VOCAB;
  var ready = (typeof fetch === "function" ? fetch("./data/request-vocabulary-vi.json") : Promise.reject(new Error("fetch unavailable")))
    .then(function (response) { if (!response.ok) throw new Error("Vocabulary HTTP " + response.status); return response.json(); })
    .then(function (data) { if (data && data.synonyms) { Object.keys(data.synonyms).forEach(function (key) { if (Array.isArray(data.synonyms[key])) vocabulary[key] = unique(DEFAULT_VOCAB[key] || []).concat(data.synonyms[key].map(ascii)); }); } })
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
  function parseDelay(text) {
    var m = text.match(/(?:moi|cach)\s*(\d+(?:[.,]\d+)?)\s*(mili\s*giay|ms|giay|s)\b/i) ||
      text.match(/(\d+(?:[.,]\d+)?)\s*(mili\s*giay|ms|giay|s)\b/i);
    if (!m) return null;
    var n = Number(m[1].replace(",", "."));
    return /^(ms|mili)/i.test(m[2]) ? Math.round(n) : Math.round(n * 1000);
  }
  function parsePort(raw) {
    var m = raw.match(/\bport\s*([0-3])\b/i) || raw.match(/\bp\s*([0-3])\b/i);
    return m ? "P" + m[1] : null;
  }
  function parsePins(raw) {
    var matches = raw.match(/\bP\s*([0-3])\s*[.\^]\s*([0-7])\b/ig) || [];
    return unique(matches.map(function (p) {
      return p.toUpperCase().replace(/\s+/g, "").replace("^", ".");
    }));
  }
  function analyze(input) {
    var original = String(input || "").trim();
    var text = ascii(original);
    var facts = [], interpretations = [], unknowns = [], warnings = [];
    var components = [];
    var countMatch = text.match(/(?:\b(\d+)\s*(?:con|chiec|bong)?\s*(?:led|den)\b|\b(?:led|den)\s*(?:x|:)?\s*(\d+)\b)/i);
    var count = countMatch ? Number(countMatch[1] || countMatch[2]) : null;
    var isLed = hasAny(text, vocabulary.led);
    var port = parsePort(text);
    var pins = parsePins(original);
    var pingpong = hasAny(text, vocabulary.pingpong) ||
      (hasAny(text, vocabulary.sequential) && hasAny(text, vocabulary.left) && hasAny(text, vocabulary.right));
    var blink = hasAny(text, vocabulary.blink);
    var button = hasAny(text, vocabulary.button);
    var delay = parseDelay(text);
    var explicitRepeat = hasAny(text, vocabulary.repeat);

    if (count !== null && isLed) {
      facts.push("Số lượng LED được nêu rõ: " + count + ".");
      components.push({ type: "led", quantity: count, certainty: "explicit" });
    } else if (isLed) {
      components.push({ type: "led", quantity: null, certainty: "explicit_type" });
      unknowns.push("Chưa xác định số lượng LED.");
    }
    if (port) facts.push("Cổng điều khiển được nêu rõ: " + port + ".");
    else if (isLed) unknowns.push("Chưa xác định cổng điều khiển LED.");
    if (pins.length) facts.push("Các chân được nêu rõ: " + pins.join(", ") + ".");

    var kind = "unknown";
    if (isLed && pingpong) {
      kind = "led_ping_pong";
      interpretations.push("Hệ thống hiểu đây là hiệu ứng LED chạy tuần tự theo một chiều, đến cuối dãy thì đổi hướng chạy ngược lại.");
      interpretations.push("Đề xuất cách hiểu: mỗi thời điểm chỉ có một LED sáng. Đây là giả định chức năng, cần người dùng xác nhận.");
      unknowns.push("Chưa xác định thứ tự LED vật lý từ trái sang phải tương ứng với các chân MCU.");
      unknowns.push("Chưa xác định có lặp lại LED ở hai đầu khi đổi hướng hay không.");
      if (!explicitRepeat) unknowns.push("Chưa rõ chu trình có lặp liên tục sau khi quay về đầu hay chỉ chạy một lượt.");
      unknowns.push("Chưa xác định LED tác động mức HIGH hay LOW.");
      if (delay === null) unknowns.push("Chưa xác định thời gian chuyển từ LED này sang LED tiếp theo.");
    } else if (isLed && blink) {
      kind = "led_blink";
      interpretations.push("LED được yêu cầu bật/tắt lặp lại để tạo hiệu ứng nhấp nháy.");
      if (delay === null) unknowns.push("Chưa xác định chu kỳ hoặc thời gian bật/tắt.");
      unknowns.push("Chưa xác định LED tác động mức HIGH hay LOW.");
    } else if (button && isLed) {
      kind = "button_led";
      interpretations.push("Đề bài có nút nhấn/công tắc và LED; cần làm rõ quan hệ điều khiển giữa chúng.");
      unknowns.push("Chưa xác định số nút nhấn và chức năng từng nút.");
    } else if (isLed) {
      kind = "led_output";
      interpretations.push("Nhận diện được LED nhưng chưa đủ thông tin về hành vi cần thực hiện.");
      unknowns.push("Chưa xác định trạng thái hoặc quy luật điều khiển LED.");
    } else if (button) {
      kind = "button_input";
      interpretations.push("Nhận diện được nút nhấn/công tắc nhưng chưa xác định thiết bị đầu ra và hành vi.");
      unknowns.push("Chưa xác định thiết bị đầu ra và phản ứng khi nhấn/thả.");
    }

    if (delay !== null) facts.push("Thời gian được đề cập: " + delay + " ms.");
    if (explicitRepeat) facts.push("Người dùng có nêu yêu cầu lặp lại/liên tục.");
    if (!port && pins.length) facts.push("Có thể suy ra nhóm cổng từ các chân được nêu, nhưng không tự gán thêm chân.");
    if (count !== null && port && count > 8) warnings.push("Một cổng 8051 có 8 bit; số LED vượt quá 8 cần phân bổ thêm chân hoặc mạch mở rộng.");
    if (count !== null && count > 0 && count <= 8 && port) {
      interpretations.push("Số LED nằm trong phạm vi một port 8 bit; việc gán từng chân sẽ thực hiện ở bước cấu hình phần cứng.");
    }

    var recognized = kind !== "unknown";
    var downstreamSupported = kind === "led_blink" || kind === "led_output" || kind === "button_led" || kind === "led_ping_pong";
    return {
      schema_version: "1.0.0",
      original: original,
      normalized: text,
      intent: kind,
      facts: facts,
      interpretations: interpretations,
      components: components,
      hardware: { mcu: null, port: port, pins: pins, led_active_level: null },
      behavior: {
        mode: kind === "led_ping_pong" ? "ping_pong" : kind === "led_blink" ? "blink" : null,
        led_count: count,
        one_led_at_a_time: kind === "led_ping_pong" ? null : null,
        direction: pingpong ? (hasAny(text, DEFAULT_VOCAB.left) ? "left_to_right_then_reverse" : hasAny(text, DEFAULT_VOCAB.right) ? "right_to_left_then_reverse" : null) : null,
        delay_ms: delay,
        repeat: explicitRepeat ? true : (pingpong || blink ? null : null)
      },
      unknowns: unique(unknowns),
      warnings: warnings,
      recognized: recognized,
      downstream_supported: downstreamSupported,
      status: !recognized ? "not_understood" : unknowns.length ? "needs_confirmation" : "recognized"
    };
  }

  root.EasyMCURequestAnalyzer = {
    analyze: analyze,
    ready: ready,
    normalize: ascii,
    version: "1.0.0"
  };
})(typeof window !== "undefined" ? window : globalThis);
