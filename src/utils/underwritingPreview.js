const REGULATION_13_8_BANDS = [
  { minYears: 15, percentage: 75 },
  { minYears: 10, percentage: 50 },
  { minYears: 5, percentage: 25 },
  { minYears: 1, percentage: 5 },
]

function addMonths(dateInput, months) {
  const date = new Date(dateInput)
  const year = date.getFullYear()
  const month = date.getMonth() + months
  const targetDate = new Date(year, month, 1)
  targetDate.setDate(0)
  return targetDate.toISOString().slice(0, 10)
}

function calculatePreviewOutcome({
  effectiveDate,
  joinDate = effectiveDate,
  dateOfBirth = null,
  hasPriorCover = false,
  priorCoverBreakDays = null,
  isLateJoiner = false,
  lateJoinerUncoveredYears = null,
}) {
  const hasContinuity = hasPriorCover && (priorCoverBreakDays == null || priorCoverBreakDays <= 90)
  const generalWaitingEndDate = hasContinuity ? null : addMonths(effectiveDate, 3)

  let conditionWaitingEndDate = null
  if (dateOfBirth && joinDate) {
    const birthDate = new Date(dateOfBirth)
    const join = new Date(joinDate)
    const ageAtJoin = join.getFullYear() - birthDate.getFullYear()
    const hasTurned35 = ageAtJoin >= 35 || (ageAtJoin === 34 && join.getMonth() >= birthDate.getMonth() && join.getDate() >= birthDate.getDate())
    if (hasTurned35) {
      conditionWaitingEndDate = null
    }
  }

  let ljpPercentage = 0
  let ljpBracket = '0 years'
  if (isLateJoiner && lateJoinerUncoveredYears != null) {
    for (const band of REGULATION_13_8_BANDS) {
      if (lateJoinerUncoveredYears >= band.minYears) {
        ljpPercentage = band.percentage
        ljpBracket = `${band.minYears}+ years`
        break
      }
    }
  }

  const explanationParts = []
  if (hasContinuity) {
    explanationParts.push('No general waiting period applies because prior cover is continuous.')
  } else {
    explanationParts.push('A general waiting period of 3 months applies.')
  }

  if (conditionWaitingEndDate === null) {
    explanationParts.push('No condition-based waiting period is applied.')
  }

  if (ljpPercentage > 0) {
    explanationParts.push(`Late joiner penalty is ${ljpPercentage}%.`)
  } else {
    explanationParts.push('No late joiner penalty applies.')
  }

  if (dateOfBirth && joinDate) {
    const birthDate = new Date(dateOfBirth)
    const join = new Date(joinDate)
    const ageAtJoin = join.getFullYear() - birthDate.getFullYear()
    const hasTurned35 = ageAtJoin >= 35 || (ageAtJoin === 34 && join.getMonth() >= birthDate.getMonth() && join.getDate() >= birthDate.getDate())
    if (hasTurned35) {
      explanationParts.push('The member turns 35 on the join date, which is reflected in the preview.')
    }
  }

  return {
    generalWaitingEndDate,
    conditionWaitingEndDate,
    ljpPercentage,
    ljpBracket,
    explanation: explanationParts.join(' '),
  }
}

module.exports = {
  REGULATION_13_8_BANDS,
  calculatePreviewOutcome,
}
