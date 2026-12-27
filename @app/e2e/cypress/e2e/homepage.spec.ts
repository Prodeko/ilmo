/// <reference types="Cypress" />

context("HomePage", () => {
  it("renders correctly", () => {
    // Setup
    cy.visit(Cypress.expose("ROOT_URL"))

    // Action

    // Assertions
    cy.url().should("equal", Cypress.expose("ROOT_URL") + "/")
    cy.getCy("header-login-button").should("exist")
    cy.contains("Ilmoittautuminen auki").should("be.visible")
    cy.contains("Ilmoittautuminen tulossa").should("be.visible")
    cy.contains("Ilmoittautuminen päättynyt").should("be.visible")
  })
})
