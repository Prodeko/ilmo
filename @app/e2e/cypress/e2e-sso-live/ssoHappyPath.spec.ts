/// <reference types="Cypress" />

/**
 * These specs need a server started with the three KEYCLOAK_* variables
 * pointing at a *reachable* Keycloak holding the realm in
 * `@app/e2e/keycloak/realm-ci.json` (`pnpm --filter @app/e2e run keycloak:up`
 * brings that container up locally; the CI job "Cypress (SSO live)" does the
 * same). Everything here is real: discovery, the PKCE code exchange, ID token
 * and nonce validation, the claim mapping and the user provisioning the
 * callback performs.
 *
 * The sibling directory `cypress/e2e-sso` covers the other half — what the
 * same routes do when the provider is *not* reachable — and therefore has to
 * keep running against a dead port in its own job.
 *
 * Keycloak answers on a second port of localhost, which is a separate origin,
 * so every command that touches its pages runs inside `cy.origin()`.
 */

const ROOT_URL: string = Cypress.expose("ROOT_URL")
const KEYCLOAK_ORIGIN: string = Cypress.expose("KEYCLOAK_ORIGIN")

const MEMBER = {
  username: "ci-member",
  password: "ci-member-password",
  name: "CI Member",
  locale: "fi",
}
const ADMIN = {
  username: "ci-admin",
  password: "ci-admin-password",
  name: "CI Admin",
  locale: "en",
}

/**
 * Fills Keycloak's login form. These ids are the ones the shipped login theme
 * has carried across major versions, which is what makes driving the real form
 * headlessly viable.
 */
function submitKeycloakForm(username: string, password: string) {
  cy.origin(
    KEYCLOAK_ORIGIN,
    { args: { username, password } },
    ({ username, password }) => {
      cy.get("#username").type(username)
      cy.get("#password").type(password)
      cy.get("#kc-login").click()
    }
  )
}

/** Asserts that the browser is on Keycloak and is being asked to log in. */
function expectKeycloakForm() {
  cy.origin(KEYCLOAK_ORIGIN, () => {
    cy.get("#username").should("be.visible")
  })
}

/**
 * Sends the browser to /login from the app page it is on. `cy.visit()` would
 * follow the redirect to Keycloak and make that the test's own origin, which
 * `cy.origin()` then refuses to enter.
 */
function goToLogin() {
  cy.window().then((win) => {
    win.location.href = ROOT_URL + "/login"
  })
}

function loginThroughKeycloak(user: typeof MEMBER) {
  cy.visit(ROOT_URL)
  goToLogin()
  submitKeycloakForm(user.username, user.password)
  cy.getCy("layout-dropdown-user").should("contain", user.name)
}

context("SSO login against a live Keycloak", () => {
  it("provisions a user from the id token and signs them in", () => {
    cy.visit(ROOT_URL)
    goToLogin()
    // The password form belongs to the local break-glass path; with SSO on,
    // /login hands straight over to the provider.
    expectKeycloakForm()

    submitKeycloakForm(MEMBER.username, MEMBER.password)

    cy.url().should("equal", ROOT_URL + "/")
    cy.getCy("header-login-button").should("not.exist")
    cy.getCy("layout-dropdown-user").should("contain", MEMBER.name)
    // The `locale` claim is mapped onto the cookie that drives next-translate.
    cy.getCookie("NEXT_LOCALE").should("have.property", "value", MEMBER.locale)
  })

  it("grants admin from the realm role in the id token", () => {
    loginThroughKeycloak(ADMIN)

    // This user's `locale` claim is en, so the landing page is the en-prefixed
    // one — the second half of the claim mapping, seen from the outside.
    cy.url().should("equal", `${ROOT_URL}/${ADMIN.locale}`)
    cy.getCy("layout-dropdown-user").click()
    cy.getCy("layout-link-admin").should("be.visible").click()
    cy.url().should("include", "/admin/event/list")
  })

  it("leaves a user without the realm role out of the admin area", () => {
    loginThroughKeycloak(MEMBER)

    cy.getCy("layout-dropdown-user").click()
    cy.getCy("layout-link-admin").should("not.exist")
    // Not an admin, so the layout bounces the request back to the front page.
    cy.visit(ROOT_URL + "/admin/event/list")
    cy.url().should("equal", ROOT_URL + "/")
  })

  it("re-authenticates silently while the keycloak session lives", () => {
    loginThroughKeycloak(MEMBER)

    // Dropping the app's session cookie leaves the provider session intact,
    // which is exactly the state that proves the round trip below is silent:
    // the browser goes out to Keycloak and comes back signed in, no form.
    cy.clearCookie("session")
    cy.visit(ROOT_URL + "/")
    cy.getCy("header-login-button").should("be.visible")

    goToLogin()
    cy.url().should("equal", ROOT_URL + "/")
    cy.getCy("layout-dropdown-user").should("contain", MEMBER.name)
  })

  it("ends the keycloak session on a force logout", () => {
    loginThroughKeycloak(MEMBER)

    // GET /logout is the recovery path for a failed logout mutation, so it
    // has to end the provider session too — otherwise /login would sign the
    // next visitor on this browser straight back in.
    cy.visit(ROOT_URL + "/logout")
    cy.url().should("equal", ROOT_URL + "/")
    cy.getCy("header-login-button").should("be.visible")

    goToLogin()
    expectKeycloakForm()
  })

  it("ends the keycloak session when the user logs out", () => {
    loginThroughKeycloak(MEMBER)

    cy.getCy("layout-dropdown-user").click()
    // The item carries no data-cy of its own; antd derives the attribute from
    // the menu key, which does identify it.
    cy.get("[data-menu-id$='logout']").click()

    // RP-initiated logout leaves through Keycloak's end-session endpoint and
    // comes back to the app, so the assertion waits out the whole chain.
    cy.url().should("equal", ROOT_URL + "/")
    cy.getCy("header-login-button").should("be.visible")

    // With the provider session gone, the next login has to ask for a password
    // again instead of bouncing straight back.
    goToLogin()
    expectKeycloakForm()
  })
})
