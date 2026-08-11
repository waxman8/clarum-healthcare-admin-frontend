const { calculatePreviewOutcome, REGULATION_13_8_BANDS } = require('../src/utils/underwritingPreview')

describe('calculatePreviewOutcome', () => {
  it('returns no waiting period for continuous prior cover', () => {
    const result = calculatePreviewOutcome({
      effectiveDate: '2024-01-01',
      hasPriorCover: true,
      priorCoverBreakDays: 30,
      isLateJoiner: false,
    })

    expect(result.generalWaitingEndDate).toBeNull()
    expect(result.conditionWaitingEndDate).toBeNull()
    expect(result.ljpPercentage).toBe(0)
    expect(result.ljpBracket).toBe('0 years')
    expect(result.explanation).toContain('no general waiting period')
  })

  it('applies a 3 month general waiting period when prior cover has a gap over 90 days', () => {
    const result = calculatePreviewOutcome({
      effectiveDate: '2024-01-01',
      hasPriorCover: true,
      priorCoverBreakDays: 91,
      isLateJoiner: false,
    })

    expect(result.generalWaitingEndDate).toEqual('2024-04-01')
    expect(result.ljpPercentage).toBe(0)
  })

  it('uses the Regulation 13(8) table for 0 uncovered years', () => {
    const result = calculatePreviewOutcome({
      effectiveDate: '2024-01-01',
      hasPriorCover: false,
      isLateJoiner: true,
      lateJoinerUncoveredYears: 0,
    })

    expect(result.ljpPercentage).toBe(0)
    expect(result.ljpBracket).toBe('0 years')
  })

  it('uses the Regulation 13(8) table for 1 uncovered year', () => {
    const result = calculatePreviewOutcome({
      effectiveDate: '2024-01-01',
      hasPriorCover: false,
      isLateJoiner: true,
      lateJoinerUncoveredYears: 1,
    })

    expect(result.ljpPercentage).toBe(5)
    expect(result.ljpBracket).toBe('1+ years')
  })

  it('uses the Regulation 13(8) table for 4 uncovered years', () => {
    const result = calculatePreviewOutcome({
      effectiveDate: '2024-01-01',
      hasPriorCover: false,
      isLateJoiner: true,
      lateJoinerUncoveredYears: 4,
    })

    expect(result.ljpPercentage).toBe(5)
    expect(result.ljpBracket).toBe('1+ years')
  })

  it('uses the Regulation 13(8) table for 5 uncovered years', () => {
    const result = calculatePreviewOutcome({
      effectiveDate: '2024-01-01',
      hasPriorCover: false,
      isLateJoiner: true,
      lateJoinerUncoveredYears: 5,
    })

    expect(result.ljpPercentage).toBe(25)
    expect(result.ljpBracket).toBe('5+ years')
  })

  it('uses the Regulation 13(8) table for 9 uncovered years', () => {
    const result = calculatePreviewOutcome({
      effectiveDate: '2024-01-01',
      hasPriorCover: false,
      isLateJoiner: true,
      lateJoinerUncoveredYears: 9,
    })

    expect(result.ljpPercentage).toBe(25)
    expect(result.ljpBracket).toBe('5+ years')
  })

  it('uses the Regulation 13(8) table for 10 uncovered years', () => {
    const result = calculatePreviewOutcome({
      effectiveDate: '2024-01-01',
      hasPriorCover: false,
      isLateJoiner: true,
      lateJoinerUncoveredYears: 10,
    })

    expect(result.ljpPercentage).toBe(50)
    expect(result.ljpBracket).toBe('10+ years')
  })

  it('uses the Regulation 13(8) table for 14 uncovered years', () => {
    const result = calculatePreviewOutcome({
      effectiveDate: '2024-01-01',
      hasPriorCover: false,
      isLateJoiner: true,
      lateJoinerUncoveredYears: 14,
    })

    expect(result.ljpPercentage).toBe(50)
    expect(result.ljpBracket).toBe('10+ years')
  })

  it('uses the Regulation 13(8) table for 15 uncovered years', () => {
    const result = calculatePreviewOutcome({
      effectiveDate: '2024-01-01',
      hasPriorCover: false,
      isLateJoiner: true,
      lateJoinerUncoveredYears: 15,
    })

    expect(result.ljpPercentage).toBe(75)
    expect(result.ljpBracket).toBe('15+ years')
  })

  it('uses the Regulation 13(8) table for 20 uncovered years', () => {
    const result = calculatePreviewOutcome({
      effectiveDate: '2024-01-01',
      hasPriorCover: false,
      isLateJoiner: true,
      lateJoinerUncoveredYears: 20,
    })

    expect(result.ljpPercentage).toBe(75)
    expect(result.ljpBracket).toBe('15+ years')
  })

  it('handles the edge case of turning 35 on the join date', () => {
    const result = calculatePreviewOutcome({
      effectiveDate: '2024-01-01',
      joinDate: '2024-01-01',
      dateOfBirth: '1989-01-01',
      hasPriorCover: false,
      isLateJoiner: false,
    })

    expect(result.conditionWaitingEndDate).toBeNull()
    expect(result.explanation).toContain('35')
  })

  it('returns the same general waiting date for a 35-year-old with prior cover', () => {
    const result = calculatePreviewOutcome({
      effectiveDate: '2024-01-01',
      joinDate: '2024-01-01',
      dateOfBirth: '1989-01-01',
      hasPriorCover: true,
      priorCoverBreakDays: 30,
      isLateJoiner: false,
    })

    expect(result.generalWaitingEndDate).toBeNull()
    expect(result.ljpPercentage).toBe(0)
  })

  it('returns a 3-month general waiting period when there is no prior cover', () => {
    const result = calculatePreviewOutcome({
      effectiveDate: '2024-01-01',
      hasPriorCover: false,
      isLateJoiner: false,
    })

    expect(result.generalWaitingEndDate).toEqual('2024-04-01')
  })

  it('matches the Regulation 13(8) table exactly for all configured bands', () => {
    const expectations = [
      [0, 0, '0 years'],
      [1, 5, '1+ years'],
      [5, 25, '5+ years'],
      [10, 50, '10+ years'],
      [15, 75, '15+ years'],
    ]

    expectations.forEach(([years, percentage, bracket]) => {
      const result = calculatePreviewOutcome({
        effectiveDate: '2024-01-01',
        hasPriorCover: false,
        isLateJoiner: true,
        lateJoinerUncoveredYears: years,
      })

      expect(result.ljpPercentage).toBe(percentage)
      expect(result.ljpBracket).toBe(bracket)
    })
  })

  it('exposes the Regulation 13(8) bands table', () => {
    expect(REGULATION_13_8_BANDS).toEqual([
      { minYears: 15, percentage: 75 },
      { minYears: 10, percentage: 50 },
      { minYears: 5, percentage: 25 },
      { minYears: 1, percentage: 5 },
    ])
  })
})
