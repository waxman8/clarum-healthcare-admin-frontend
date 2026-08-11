describe('Underwriting preview calculator', () => {
  beforeEach(() => {
    cy.visit('/underwriting/preview', {
      onBeforeLoad(win) {
        win.sessionStorage.setItem('access_token', 'test-token')
        win.sessionStorage.setItem('refresh_token', 'test-refresh-token')
      },
    })

    cy.intercept('POST', '/api/v1/underwriting/preview', (req) => {
      const { date_of_birth, join_date } = req.body

      if (date_of_birth === '1988-01-15' && join_date === '2024-01-15') {
        req.reply({
          statusCode: 200,
          body: {
            general_waiting_end_date: '2024-04-15',
            condition_waiting_end_date: null,
            ljp_percentage: 25,
            ljp_bracket: '5+ years',
            explanation: 'Late joiner penalty applies at 25%.',
          },
        })
      } else {
        req.reply({
          statusCode: 200,
          body: {
            general_waiting_end_date: '2024-04-01',
            condition_waiting_end_date: null,
            ljp_percentage: 0,
            ljp_bracket: '0 years',
            explanation: 'No late joiner penalty applies.',
          },
        })
      }
    }).as('previewRequest')
  })

  it('shows the expected result panel values for sample underwriting inputs', () => {
    cy.get('input[type="date"]').eq(0).clear().type('1988-01-15')
    cy.get('input[type="date"]').eq(1).clear().type('2024-01-15')

    cy.contains('button', 'Calculate preview').click()

    cy.wait('@previewRequest')

    cy.contains('General waiting end date').should('be.visible')
    cy.contains('Condition waiting end date').should('be.visible')
    cy.contains('Late joiner penalty').should('be.visible')
    cy.contains('LJP bracket').should('be.visible')

    cy.contains('25%').should('be.visible')
    cy.contains('5+ years').should('be.visible')
    cy.contains('Late joiner penalty applies at 25%.').should('be.visible')
    cy.contains('Regulation 13(8)').should('be.visible')
  })
})
