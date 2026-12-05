/**
 * Flow 3 - Build and send the Outlook digest.
 *
 * Two functions, both postResponseMap hooks on steps of the triage flow:
 *   prepareDigestSection  on the AI agent step
 *   buildDigest           on the privacy guardrail step, the last check
 *
 * prepareDigestSection writes, for each problem group, the text that comes
 * from the error and the AI agent (error code, verdict, cause, fix, evidence),
 * and resets the guardrail flags. The two guardrail steps check exactly that
 * text. The "Where" line (integration, flow and step names) is the account's
 * own configuration, so it is kept apart and added after the checks; that way
 * a name such as "Jane - Orders" is not mistaken for personal data.
 * buildDigest puts every group that passed both checks into one email, lists
 * the location of the ones that did not, and builds the JSON request body
 * the Microsoft Graph sendMail endpoint expects, in the "payload" field.
 *
 * The email is built here, before the Outlook step, on purpose. The Outlook
 * import's body template is filled from the record as it arrives at that
 * step, so a value added later by an import hook (postMap) never reaches the
 * request. A postResponseMap change does reach every later step.
 *
 * Only code builds the email. The AI agent supplies the verdict fields; it
 * never writes the email itself.
 */

const RULE = '------------------------------------------------------------'

function text(value, max) {
  const s = value === undefined || value === null ? '' : String(value)
  return max && s.length > max ? s.substring(0, max) + '...' : s
}

function prepareDigestSection(options) {
  return (options.postResponseMapData || []).map((group) => {
    const where = [group.integrationName, group.flowName, group.stepName]
      .filter((part) => part)
      .join(' > ')
    const count = text(group.count) + (group.countIsPartial ? '+' : '')

    group.digestWhere = 'Where: ' + (where || 'unknown step')
    group.digestHeadline = count + ' errors'
    group.digestSection = [
      'Error code: ' + text(group.code, 100),
      'Type: ' + text(group.aiClassification) +
        '   Confidence: ' + text(group.aiConfidence),
      'Retry as-is: ' + text(group.aiRetrySafe) +
        '   Needs a human: ' + text(group.aiNeedsHuman),
      'First seen: ' + text(group.firstSeen) +
        '   Last seen: ' + text(group.lastSeen),
      '',
      'Cause: ' + text(group.aiRootCause, 1000),
      '',
      'How to fix: ' + text(group.aiAction, 800),
      '',
      'Evidence: ' + text(group.aiEvidence, 1000)
    ].join('\n')

    // The guardrail flags are not pre-set here. Each guardrail step's response
    // mapping writes piiFlagged / privacyFlagged as a new field; pre-setting
    // them left them null on a live run. buildDigest only shows a group when
    // both are exactly false, so a missing verdict still withholds it.
    delete group.piiFlagged
    delete group.privacyFlagged
    return group
  })
}

/**
 * Guardrail verdicts.
 *
 * A guardrail step's response mapping (extract "flagged") did not reach the
 * record on a live run, so the verdict is also read straight from the step's
 * own response here. Celigo documents the verdict as a top-level "flagged",
 * but it has also been seen under "_json", so every known place is checked.
 * Returns true or false, or undefined when no verdict was found, which keeps
 * the group withheld (fail closed).
 */
function readFlag(response) {
  const r = response || {}
  const j = r._json || {}
  for (const value of [r.flagged, j.flagged, j.flag]) {
    if (value === true || value === false) return value
    if (value === 'true') return true
    if (value === 'false') return false
  }
  return undefined
}

// Applies one guardrail step's verdicts to its records. It logs the shape of
// each response (field names and verdict) and the guardrail's own reasoning,
// which the guardrail is told to keep category-level and never to quote, cut
// to 200 characters. The checked text itself is never logged.
function applyVerdicts(options, field, label) {
  const records = options.postResponseMapData || []
  const responses = options.responseData || []
  const shapes = []

  records.forEach((record, index) => {
    const response = responses[index]
    const verdict = readFlag(response)
    if (verdict !== undefined) record[field] = verdict
    else if (record[field] !== true && record[field] !== false) delete record[field]
    shapes.push({
      keys: Object.keys(response || {}),
      jsonKeys: Object.keys((response && response._json) || {}),
      verdict: verdict === undefined ? 'none' : verdict,
      reasoning: text(
        (response && (response.reasoning || (response._json && response._json.reasoning))) || '',
        200
      )
    })
  })

  console.log(label + ' verdicts: ' + JSON.stringify(shapes))
  return records
}

// postResponseMap on the PII guardrail step.
function capturePiiVerdict(options) {
  return applyVerdicts(options, 'piiFlagged', 'PII guardrail')
}

function lookbackLabel(value, interval) {
  const units = { 60000: 'minute', 3600000: 'hour', 86400000: 'day' }
  const unit = units[Number(interval)]
  const n = Number(value)
  if (!unit || !(n > 0)) return 'the lookback window'
  return 'the last ' + n + ' ' + unit + (n === 1 ? '' : 's')
}

function buildDigest(options) {
  const settings = (options.settings && options.settings.integration) || {}
  const to = text(settings.recipient).trim()
  const subjectPrefix = text(settings.subjectPrefix || 'AI Error Triage Summary')
  // This hook runs on the privacy guardrail step, so take its verdict first.
  const groups = applyVerdicts(options, 'privacyFlagged', 'Privacy guardrail')

  // The subject must stay on one line.
  const headerSafe = (value) => text(value).replace(/[\r\n]+/g, ' ')

  // The shipped placeholder must never be used as a real address: it could
  // belong to someone, and the digest describes this account's errors.
  // Throwing fails this page with the message below instead of sending.
  if (
    !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(to) ||
    /^your-email@/i.test(to)
  ) {
    throw new Error(
      'missing_recipient: Set Digest recipient in the integration settings to a real address.'
    )
  }

  const first = groups[0] || {}
  const window = lookbackLabel(first.lookbackvalue, first.lookbackinterval)
  const passed = groups.filter(
    (g) => g.piiFlagged === false && g.privacyFlagged === false && g.digestSection
  )
  const withheld = groups.length - passed.length
  const notReached = Math.max(Number(first.groupsTriaged || 0) - groups.length, 0)
  const truncated = Number(first.stepsTruncated || 0)

  const lines = [
    'AI Error Triage Summary',
    '',
    'Window: ' + window,
    'Errors: ' + text(first.errorsInWindow) + (truncated ? '+' : '') +
      ' across ' + text(first.stepsWithErrors) + ' steps in ' +
      text(first.flowsWithErrors) + ' flows and ' +
      text(first.integrationsWithErrors) + ' integrations',
    'Problem groups: ' + text(first.groupsTotal) +
      ' (shown below: ' + passed.length + ')',
    '',
    'Advisory only. Nothing was retried, resolved or edited.'
  ]

  passed.forEach((group, index) => {
    lines.push(
      RULE,
      'Group ' + (index + 1) + ': ' + text(group.digestHeadline),
      text(group.digestWhere),
      group.digestSection
    )
  })
  lines.push(RULE)

  const notes = []
  if (withheld > 0) {
    notes.push(withheld + ' group(s) withheld. Review them in integrator.io:')
    groups
      .filter((g) => !passed.includes(g))
      .forEach((g) => {
        const flagged = g.piiFlagged === true || g.privacyFlagged === true
        const reason = flagged
          ? 'flagged by the privacy check'
          : 'no privacy check verdict was returned'
        notes.push('  - ' + text(g.digestHeadline) + ' at ' +
          text(g.digestWhere).replace(/^Where: /, '') + ' (' + reason + ')')
      })
  }
  if (notReached > 0) {
    notes.push(notReached + ' group(s) could not be triaged. See the flow run errors in integrator.io.')
  }
  if (Number(first.groupsOmitted) > 0) {
    notes.push(text(first.groupsOmitted) + ' smaller group(s) not shown. Raise Max groups in the integration settings to see more.')
  }
  if (truncated > 0) {
    notes.push(truncated + ' step(s) had more than 1000 recent errors; only the newest 1000 were read, so counts marked + are minimums.')
  }
  const part = Number(first.pageIndex) > 0 ? ' - part ' + (Number(first.pageIndex) + 1) : ''
  if (part) {
    notes.push('This run had too many errors for one email, so it was split. This is' + part.replace(' - ', ' ') + '; counts above cover this part only.')
  }
  if (notes.length) lines.push('', ...notes)

  const subject =
    subjectPrefix + part + ': ' + text(first.errorsInWindow) + (truncated ? '+' : '') +
    ' errors in ' + text(first.groupsTotal) + ' groups (' + window + ')'

  // Graph's sendMail request body, serialized here so the import can send it
  // as is. The digest is plain text, so no HTML escaping is needed.
  const payload = JSON.stringify({
    message: {
      subject: headerSafe(subject),
      body: { contentType: 'Text', content: lines.join('\n') },
      toRecipients: [{ emailAddress: { address: headerSafe(to) } }]
    },
    saveToSentItems: true
  })

  // The Outlook import sends all groups in one batched request and its body
  // reads only the first record's payload field, so only that record carries it.
  return groups.map((group, index) => {
    if (index === 0) group.payload = payload
    return group
  })
}
