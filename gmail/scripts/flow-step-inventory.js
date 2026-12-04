/**
 * Flow 1 - Build flow step inventory.
 *
 * Three functions, each wired to a different hook:
 *   preSavePage    on the "integrator.io integrations" export
 *   hasOpenErrors  input filter on the "integrator.io integration flows" lookup
 *   buildSteps     postResponseMap on the flow's integration flows lookup step
 *
 * The result is one record per integration, holding the export and import
 * steps of its enabled flows that have open errors. Flows with no open errors
 * are skipped here, so Flow 2 never asks for errors that do not exist.
 */

// Keep integrations that are not sandbox. A missing sandbox value is treated
// as production, so integrations that never set it are not silently skipped.
function preSavePage(options) {
  const data = (options.data || [])
    .filter((integration) => integration && integration.sandbox !== true)
    .map((integration) => ({
      integrationId: integration._id,
      integrationName: integration.name || ''
    }))

  return {
    data,
    errors: options.errors,
    abort: false,
    newErrorsAndRetryData: []
  }
}

// Only read an integration's flows when its error summary shows open errors.
function hasOpenErrors(options) {
  const summary = (options.record && options.record.flowErrorSummary) || []
  return summary.some((row) => Number(row && row.numError) > 0)
}

// List every export and import step of each enabled flow with open errors.
function buildSteps(options) {
  return (options.postResponseMapData || []).map((record) => {
    const openErrorsByFlow = {}
    for (const row of record.flowErrorSummary || []) {
      const count = Number(row && row.numError)
      if (row && row._flowId && count > 0) openErrorsByFlow[row._flowId] = count
    }

    const steps = []
    for (const flow of record.flows || []) {
      if (!flow || flow.disabled !== false || !openErrorsByFlow[flow._id]) continue

      const addStep = (stepId, stepType) => {
        if (!stepId) return
        steps.push({
          integrationId: record.integrationId,
          integrationName: record.integrationName,
          flowId: flow._id,
          flowName: flow.name || '',
          flowOpenErrors: openErrorsByFlow[flow._id],
          stepId,
          stepType
        })
      }
      const addProcessor = (step) => {
        if (!step) return
        if (step.type === 'import') addStep(step._importId, 'import')
        else addStep(step._exportId, 'export')
      }

      for (const step of flow.pageGenerators || []) addStep(step && step._exportId, 'export')
      for (const step of flow.pageProcessors || []) addProcessor(step)
      for (const router of flow.routers || []) {
        for (const branch of (router && router.branches) || []) {
          for (const step of branch.pageProcessors || []) addProcessor(step)
        }
      }
    }

    // Only what Flow 2 needs is kept; the raw flow documents are dropped.
    return {
      integrationId: record.integrationId,
      integrationName: record.integrationName,
      steps
    }
  })
}
