/**
 * Build one Gmail digest email from every triaged problem group in the batch.
 *
 * The Gmail Send endpoint wants the whole RFC 2822 message base64url-encoded
 * in a single "raw" field. Handlebars cannot encode a block that loops over
 * records, so the message is assembled and encoded here instead. The import
 * sends all groups in one batched request and its body reads only the first
 * record's "raw", so only that record carries it.
 *
 * Recipient and subject prefix come from the hook configuration on the import.
 */
function postMap(options) {
  var config = options.configuration || {};
  var to = config.to || "YOUR-EMAIL@gmail.com";
  var subjectPrefix = config.subjectPrefix || "AI Error Triage Summary";
  var groups = options.preMapData || [];
  var out = options.postMapData || [];
  var RULE = "------------------------------------------------------------";

  function text(value, max) {
    var s = value === undefined || value === null ? "" : String(value);
    return max && s.length > max ? s.substring(0, max) + "..." : s;
  }

  // Header values must stay on one line, or they would start a new header.
  function headerSafe(value) {
    return text(value).replace(/[\r\n]+/g, " ");
  }

  // UTF-8 encode, then base64url, without relying on Buffer or btoa.
  function base64url(input) {
    var bytes = [];
    for (var i = 0; i < input.length; i++) {
      var code = input.charCodeAt(i);
      if (code >= 0xd800 && code <= 0xdbff && i + 1 < input.length) {
        var low = input.charCodeAt(i + 1);
        if (low >= 0xdc00 && low <= 0xdfff) {
          code = 0x10000 + ((code - 0xd800) << 10) + (low - 0xdc00);
          i++;
        }
      }
      if (code < 0x80) {
        bytes.push(code);
      } else if (code < 0x800) {
        bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
      } else if (code < 0x10000) {
        bytes.push(
          0xe0 | (code >> 12),
          0x80 | ((code >> 6) & 0x3f),
          0x80 | (code & 0x3f)
        );
      } else {
        bytes.push(
          0xf0 | (code >> 18),
          0x80 | ((code >> 12) & 0x3f),
          0x80 | ((code >> 6) & 0x3f),
          0x80 | (code & 0x3f)
        );
      }
    }
    var chars =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    var result = "";
    for (var j = 0; j < bytes.length; j += 3) {
      var b1 = bytes[j];
      var b2 = j + 1 < bytes.length ? bytes[j + 1] : 0;
      var b3 = j + 2 < bytes.length ? bytes[j + 2] : 0;
      var n = (b1 << 16) | (b2 << 8) | b3;
      result += chars.charAt((n >> 18) & 63) + chars.charAt((n >> 12) & 63);
      if (j + 1 < bytes.length) result += chars.charAt((n >> 6) & 63);
      if (j + 2 < bytes.length) result += chars.charAt(n & 63);
    }
    return result;
  }

  var first = groups[0] || {};
  var errorsInPage = text(first.errorsInPage);
  var groupsInPage = text(first.groupsInPage);

  var lines = [
    "AI Error Triage Summary",
    "",
    "Errors in page: " + errorsInPage,
    "Problem groups: " + groupsInPage +
      " (triaged: " + text(first.groupsTriaged || groups.length) +
      ", compression: " + text(first.compression) + "x)",
    "",
    "Advisory only. Nothing was retried, resolved or edited.",
  ];

  groups.forEach(function (g, index) {
    lines.push(
      RULE,
      "Group " + (index + 1) + ": " + text(g.count) + " errors - " +
        text(g.code, 100),
      "Type: " + text(g.aiClassification) +
        "   Confidence: " + text(g.aiConfidence),
      "Retry as-is: " + text(g.aiRetrySafe) +
        "   Needs a human: " + text(g.aiNeedsHuman),
      "First seen: " + text(g.firstSeen) + "   Last seen: " + text(g.lastSeen),
      "",
      "Cause: " + text(g.aiRootCause, 1000),
      "",
      "Do this: " + text(g.aiAction, 800),
      "",
      "Evidence: " + text(g.aiEvidence, 1000)
    );
  });
  lines.push(RULE);

  var subject =
    subjectPrefix + ": " + errorsInPage + " errors in " + groupsInPage +
    " groups";

  var message = [
    "To: " + headerSafe(to),
    "Subject: " + headerSafe(subject),
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: 8bit",
    "",
    lines.join("\r\n"),
  ].join("\r\n");

  var raw = base64url(message);

  return out.map(function (record, index) {
    var data = record || {};
    if (index === 0) data.raw = raw;
    return { data: data };
  });
}
