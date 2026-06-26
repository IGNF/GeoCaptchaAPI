/* eslint-disable mocha/max-top-level-suites */

describe('Simple integration', function () {
  beforeEach(function () {
    // default attempt = OK
    cy.intercept('**/attempt?value=*', {
      result: true,
    });
  });

  context('one captcha', function () {
    beforeEach(function () {
      cy.visit('/simple.html');
      cy.get('button').click();
    });

    it('should open geocaptcha', function () {
      cy.get('dialog').should('exist');
    });

    it('should validate when ok', function () {
      // wait for aria-disabled = loading is ok
      cy.get('.button-verify').should('not.have.attr', 'aria-disabled');
      cy.get('.button-verify').click();

      // dialog should be removed
      cy.get('dialog').should('not.exist');
      // input hidden with token
      cy.get('[name=geocaptchaToken]')
        .should('exist')
        .invoke('val')
        .should('match', /^eyJhbGciOi/);
      // submit function add #result
      cy.get('#result').should('exist');
    });

    it('should fail when not ok', function () {
      // force fail
      cy.intercept('**/attempt?value=*', {
        result: false,
      });

      // wait for aria-disabled = loading is ok
      cy.get('.button-verify').should('not.have.attr', 'aria-disabled');
      cy.get('.button-verify').click();

      cy.get('dialog').should('exist');
      cy.get('[name=geocaptchaToken]').should('not.exist');
      cy.get('#result').should('not.exist');
    });
  });

  context('multi captchas', function () {
    beforeEach(function () {
      cy.visit('/multi.html');
    });

    it('should handle multiple geocaptcha', function () {
      [1, 2].forEach((nb) => {
        cy.get(`#form${nb} button`).click();
        cy.get('dialog').should('exist');
        cy.get('.button-verify').should('not.have.attr', 'aria-disabled');
        cy.get('.button-verify').click();
        cy.get('dialog').should('not.exist');
        // token in correct form
        cy.get(`#form${nb}`)
          .get('[name=geocaptchaToken]')
          .should('exist')
          .invoke('val')
          .should('match', /^eyJhbGciOi/);
        // correct submit function executed ?
        cy.get(`#result${nb}`).should('exist');
      });
    });
  });

  context('fail', function () {
    beforeEach(function () {
      cy.visit('/simple-fail.html');
    });

    it('should not fail if submit function does not exist', function () {
      [1, 2].forEach((nb) => {
        cy.get(`#form${nb} button`).click();
        cy.get('.button-verify').should('not.have.attr', 'aria-disabled');
        cy.get('.button-verify').click();
      });
    });

    it('should not fail if submit function fails', function () {
      // catch error but fail silently
      cy.on('uncaught:exception', () => {
        return false;
      });
      let nb = 3;
      cy.get(`#form${nb} button`).click();
      cy.get('.button-verify').should('not.have.attr', 'aria-disabled');
      cy.get('.button-verify').click();

      // when error, dialog should be removed
      cy.get('dialog').should('not.exist');
    });
  });
});

describe('Advanced integration', function () {
  beforeEach(function () {
    // default attempt = OK
    cy.intercept('**/attempt?value=*', {
      result: true,
    });

    cy.visit('/avance.html');
  });

  it('should open geocaptcha', function () {
    cy.get('#form button').click();
    cy.get('dialog').should('exist');
  });

  it('should validate when ok', function () {
    cy.get('#form button').click();
    // wait for aria-disabled = loading is ok
    cy.get('.button-verify').should('not.have.attr', 'aria-disabled');
    cy.get('.button-verify').click();

    // dialog should be removed
    cy.get('dialog').should('not.exist');
    // submit function add #result with token
    cy.get('#result')
      .should('exist')
      .invoke('text')
      .should('match', /^eyJhbGciOi/);
    // input hidden should not exist
    cy.get('[name=geocaptchaToken]').should('not.exist');
  });

  it('should add token to form if specified', function () {
    cy.get('#form_with_form button').click();
    // wait for aria-disabled = loading is ok
    cy.get('.button-verify').should('not.have.attr', 'aria-disabled');
    cy.get('.button-verify').click();

    // input hidden should exist
    cy.get('#form_with_form [name=geocaptchaToken]')
      .should('exist')
      .invoke('val')
      .should('match', /^eyJhbGciOi/);
  });

  it('should call cancel function if specified', function () {
    cy.get('#form_cancel button').click();
    // close geocaptcha
    cy.get('.button-close').click();
    // dialog should be removed
    cy.get('dialog').should('not.exist');

    // cancel element should exist (cancel callback is called)
    cy.get('#cancel').should('exist');
  });
});

describe('DSFR integration', function () {
  beforeEach(function () {
    cy.visit('/dsfr.html');
  });

  it('should load dsfr version', function () {
    cy.get('#form button').click();
    cy.get('dialog').should('exist');
    cy.get('.geocaptcha-wrapper').should('have.attr', 'data-fr-theme').and('equal', 'light');
  });

  it('should inherit theme from hosted website', function () {
    cy.get('#buttonThemeDark').click();
    cy.get('#form button').click();
    cy.get('.geocaptcha-wrapper').should('have.attr', 'data-fr-theme').and('equal', 'dark');
  });
});
