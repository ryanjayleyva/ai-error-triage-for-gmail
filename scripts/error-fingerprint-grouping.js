/**
 * Collapse a page of flow-step errors into problem groups.
 *
 * The fingerprint is the error code plus the message with its volatile parts
 * masked: record ids, quoted values and numbers differ on every record but say
 * nothing about what is wrong, so masking them is what makes 900 errors read
 * as a handful of decisions. Everything downstream consumes groups, never
 * individual errors, which is what caps AI spend during an error storm.
 */
function preSavePage(options) {
  var GROUP_CAP = 6;
  var groups = {};
  var order = [];
  var errors = options.data || [];

  // The sample message is forwarded to the model and to the digest email, so mask
  // obvious secrets and personal data before it leaves this step.
  function sanitize(text) {
    return text
      .replace(/Bearer\s+[A-Za-z0-9._~+\/=-]+/gi, "Bearer [redacted]")
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email]")
      .replace(/\b[A-Fa-f0-9]{24,}\b/g, "[id]")
      .replace(/\b[A-Za-z0-9_-]{32,}\b/g, "[token]")
      .replace(/\b\d{9,}\b/g, "[number]");
  }

  errors.forEach(function (error) {
    var message = String(error.message || "");
    var pattern = sanitize(message)
      .replace(/\d+/g, "#")
      .replace(/'[^']*'/g, "'X'")
      .replace(/"[^"]*"/g, '"X"')
      .substring(0, 200);
    var key =
      (error.code || "unknown") + "|" + (error.source || "") + "|" + pattern;

    if (!groups[key]) {
      groups[key] = {
        fingerprint: key,
        code: error.code || "unknown",
        pattern: pattern,
        source: error.source || "",
        priorClassification: error.classification || "",
        count: 0,
        firstSeen: error.occurredAt,
        lastSeen: error.occurredAt,
        sampleMessage: sanitize(message),
        sampleErrorIds: [],
      };
      order.push(key);
    }

    var group = groups[key];
    group.count += 1;
    if (error.occurredAt && error.occurredAt < group.firstSeen) {
      group.firstSeen = error.occurredAt;
    }
    if (error.occurredAt && error.occurredAt > group.lastSeen) {
      group.lastSeen = error.occurredAt;
    }
    if (group.sampleErrorIds.length < 3 && error.errorId) {
      group.sampleErrorIds.push(error.errorId);
    }
  });

  var all = order.map(function (key) {
    return groups[key];
  });
  all.sort(function (a, b) {
    return b.count - a.count;
  });

  var kept = all.slice(0, GROUP_CAP);
  kept.forEach(function (group) {
    group.errorsInPage = errors.length;
    group.groupsInPage = all.length;
    group.groupsTriaged = kept.length;
    group.compression =
      errors.length && all.length ? Math.round(errors.length / all.length) : 0;
  });
  return { data: kept };
}
