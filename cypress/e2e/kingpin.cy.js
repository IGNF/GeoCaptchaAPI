describe('Kingpin', function () {
  beforeEach(function () {
    cy.visit('/simple.html');
    cy.get('button').click();

    // wait for aria-disabled = loading is ok
    cy.get('.button-verify').should('not.have.attr', 'aria-disabled');
  });

  it('should dispatch angle value between input range and grab', function () {
    cy.get('.layer-stacked').as('layer');
    cy.get('.captcha-kingpin > input').as('input');

    // from grab to input
    cy.get('@layer').realMouseDown();
    cy.get('@layer').realMouseMove(50, 50);
    cy.get('@layer').realMouseUp();
    cy.get('@input')
      .invoke('val')
      .should('satisfy', (val) => Number(val) > 0);

    // from input to grab
    cy.get('@input').invoke('val', 42).trigger('input', { force: true });
    cy.get('@layer')
      .invoke('attr', 'style')
      .should('match', /transform: rotate\(-42deg\)/);
  });
});
