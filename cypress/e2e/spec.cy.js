describe("la page d'accueil", function() {
  it('contient comme titre du site', function() {
    cy.visit('/')
    cy.get("a").contains("Geocaptcha");
  })
})
