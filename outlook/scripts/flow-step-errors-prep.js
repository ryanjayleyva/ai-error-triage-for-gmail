/**
 * Flow 2 - Collect recent errors for each flow step.
 *
 * preSavePage on the "flow step inventory" storage export. It turns the
 * integration records saved by Flow 1 into one record per flow step, and adds
 * the lookback cutoff that the errors lookup sends as occurredAt_gte. The
 * cutoff is computed here, right before the errors are fetched.
 */
function preSavePage(options) {
  const settings = (options.settings && options.settings.integration) || {}
  const value = Number(settings.lookbackvalue)
  const interval = Number(settings.lookbackinterval)

  if (!(value > 0) || !(interval > 0)) {
    throw new Error(
      'Set Lookback value and Lookback interval in the integration settings.'
    )
  }

  const cutoff = new Date(Date.now() - value * interval).toISOString()
  const data = []

  for (const record of options.data || []) {
    for (const step of (record && record.steps) || []) {
      if (step && step.flowId && step.stepId) data.push({ ...step, cutoff })
    }
  }

  return {
    data,
    errors: options.errors,
    abort: false,
    newErrorsAndRetryData: []
  }
}

/**
 * postResponseMap on the recent errors lookup step. Keeps only the error
 * fields the grouping needs and caps each message, so the errors file Flow 3
 * reads stays small enough to arrive as one page and produce one digest.
 */
function trimErrors(options) {
  return (options.postResponseMapData || []).map((record) => {
    const errors = Array.isArray(record.openErrors) ? record.openErrors : []
    record.openErrors = errors.filter((error) => error).map((error) => ({
      errorId: error.errorId,
      code: error.code,
      source: error.source,
      classification: error.classification,
      occurredAt: error.occurredAt,
      message: String(error.message || '').substring(0, 1000)
    }))
    return record
  })
}
