/**
 * Flow 3 - Collapse every flow step's recent errors into problem groups.
 *
 * preSavePage on the "flow step errors" storage export. Each input record is
 * one flow step with its recent open errors. The fingerprint is the step plus
 * the error code plus the message with its volatile parts masked: record ids,
 * quoted values and numbers differ on every record but say nothing about what
 * is wrong, so masking them is what makes 900 errors read as a handful of
 * decisions. The step is part of the key because the same message on two
 * different steps usually needs two different fixes.
 *
 * Groups are ranked by error count and capped by the Max groups setting, so
 * the AI agent runs once per group, never once per error. Totals for the whole
 * run are copied onto every group, so the digest can say what was left out.
 */
function preSavePage(options) {
  const settings = (options.settings && options.settings.integration) || {}
  const requested = parseInt(settings.maxGroups, 10)
  const GROUP_CAP = Math.min(Math.max(requested > 0 ? requested : 20, 1), 25)

  const groups = {}
  const order = []
  const flows = {}
  const integrations = {}
  let errorsInWindow = 0
  let stepsWithErrors = 0
  let stepsTruncated = 0

  // The sample message is forwarded to the model, so mask obvious secrets and
  // personal data before it leaves this step.
  function sanitize(text) {
    return text
      .replace(/Bearer\s+[A-Za-z0-9._~+\/=-]+/gi, 'Bearer [redacted]')
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]')
      .replace(/\b[A-Fa-f0-9]{24,}\b/g, '[id]')
      .replace(/\b[A-Za-z0-9_-]{32,}\b/g, '[token]')
      .replace(/\b\d{9,}\b/g, '[number]')
  }

  for (const step of options.data || []) {
    const errors = (step && step.openErrors) || []
    if (!errors.length) continue

    stepsWithErrors += 1
    errorsInWindow += errors.length
    if (step.moreErrorsURL) stepsTruncated += 1
    flows[step.flowId] = true
    integrations[step.integrationId] = true

    for (const error of errors) {
      if (!error) continue
      const message = String(error.message || '')
      const pattern = sanitize(message)
        .replace(/\d+/g, '#')
        .replace(/'[^']*'/g, "'X'")
        .replace(/"[^"]*"/g, '"X"')
        .substring(0, 200)
      const key = [
        step.stepId,
        error.code || 'unknown',
        error.source || '',
        pattern
      ].join('|')

      if (!groups[key]) {
        groups[key] = {
          fingerprint: key,
          integrationId: step.integrationId,
          integrationName: step.integrationName || '',
          flowId: step.flowId,
          flowName: step.flowName || '',
          stepId: step.stepId,
          stepType: step.stepType || '',
          stepName: step.stepName || '',
          code: error.code || 'unknown',
          pattern,
          source: error.source || '',
          priorClassification: error.classification || '',
          count: 0,
          countIsPartial: Boolean(step.moreErrorsURL),
          firstSeen: error.occurredAt,
          lastSeen: error.occurredAt,
          sampleMessage: sanitize(message),
          sampleErrorIds: []
        }
        order.push(key)
      }

      const group = groups[key]
      group.count += 1
      if (error.occurredAt && (!group.firstSeen || error.occurredAt < group.firstSeen)) {
        group.firstSeen = error.occurredAt
      }
      if (error.occurredAt && (!group.lastSeen || error.occurredAt > group.lastSeen)) {
        group.lastSeen = error.occurredAt
      }
      if (group.sampleErrorIds.length < 3 && error.errorId) {
        group.sampleErrorIds.push(error.errorId)
      }
    }
  }

  const all = order.map((key) => groups[key])
  all.sort((a, b) => b.count - a.count)
  const kept = all.slice(0, GROUP_CAP)

  const totals = {
    errorsInWindow,
    stepsWithErrors,
    stepsTruncated,
    flowsWithErrors: Object.keys(flows).length,
    integrationsWithErrors: Object.keys(integrations).length,
    groupsTotal: all.length,
    groupsTriaged: kept.length,
    groupsOmitted: all.length - kept.length,
    lookbackvalue: settings.lookbackvalue,
    lookbackinterval: settings.lookbackinterval,
    // A very large run can span more than one page; each page sends its own
    // digest, and the digest says which part it is.
    pageIndex: Number(options.pageIndex) || 0
  }
  for (const group of kept) Object.assign(group, totals)

  return {
    data: kept,
    errors: options.errors,
    abort: false,
    newErrorsAndRetryData: []
  }
}
