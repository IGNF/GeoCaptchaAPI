describe('GeoCaptcha - Usage', function () {
  beforeEach(function () {
    cy.visit('/simple.html');
    cy.get('button').click();

    // aliases (only elements already here)
    cy.get('dialog').as('dialog');
    cy.get('.button-close').as('buttonClose');
    cy.get('.button-verify').as('buttonVerify');
  });

  it('should close dialog when click on close button', function () {
    cy.get('@buttonClose').click();
    cy.get('@dialog').should('not.exist');
  });

  it('should add/remove aria-disabled when challenge is loading', function () {
    cy.get('@buttonVerify').should('have.attr', 'aria-disabled');
    cy.get('.layer-base').then(($el) => {
      if ($el.css('backgroundImage')) {
        cy.intercept('**/attempt?value=*', {
          result: true,
        });
        cy.get('@buttonVerify').should('not.have.attr', 'aria-disabled');
      }
    });
  });

  it('should handle focus when verification fails', function () {
    cy.intercept('**/attempt?value=*', {
      result: false,
    });
    // wait for aria-disabled = loading is ok
    cy.get('.button-verify').should('not.have.attr', 'aria-disabled');
    cy.get('.button-verify').click();

    // there should be a button with focus to retry
    cy.get('.button-invalid').should('have.focus');
    // focus is trap ?
    cy.realPress('Tab');
    cy.get('.button-close').should('have.focus');
    cy.realPress('Tab');
    cy.get('.button-invalid').should('have.focus');
    cy.realPress(['Shift', 'Tab']);
    cy.get('.button-close').should('have.focus');
    cy.realPress(['Shift', 'Tab']);
    cy.get('.button-invalid').should('have.focus');
  });
});
