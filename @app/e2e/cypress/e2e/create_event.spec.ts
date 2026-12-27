/// <reference types="Cypress" />

import dayjs from "dayjs"
import slugify from "slugify"

context("Create event", () => {
  beforeEach(() => cy.serverCommand("clearTestUsers"))
  beforeEach(() => cy.serverCommand("clearTestEventData"))
  beforeEach(() => cy.serverCommand("clearTestOrganizations"))

  it("admin can create an event", () => {
    // Setup
    cy.serverCommand("createTestEventData", {
      eventSignupUpcoming: true,
      userIsAdmin: true,
    }).as("createEventDataResult")

    // Action
    cy.get("@createEventDataResult").then(() => {
      cy.login({
        username: "testuser",
        password: "DOESNT MATTER",
        existingUser: true,
      })

      cy.getCy("layout-dropdown-user").click()
      cy.getCy("layout-link-admin").click()
      cy.url().should("equal", Cypress.expose("ROOT_URL") + "/admin/event/list")
      cy.getCy("admin-sider-events").click()
      cy.getCy("admin-sider-create-event").click()
      cy.url().should(
        "equal",
        Cypress.expose("ROOT_URL") + "/admin/event/create"
      )

      cy.get(".ant-tabs-tab").as("tabs")

      // General tab

      // Both languages are selected by default. Click twice to make sure
      // the select works.
      cy.getCy("eventform-select-language").click()
      cy.getCy("eventform-select-language-option-en").click()
      cy.getCy("eventform-select-language-option-en").click()
      cy.getCy("eventform-select-language").click()

      cy.getCy("eventform-select-organization-id").click()
      cy.getCy("eventform-select-organization-id-option-0").click()

      cy.getCy("eventform-select-category-id").click()
      cy.getCy("eventform-select-category-id-option-0").click()

      cy.getCy("eventform-input-name-fi").type("Testitapahtuma")
      cy.getCy("eventform-input-name-en").type("Test event")

      cy.get("[data-slate-editor=true]").type("Testikuvaus")
      cy.getCy("editor-languageselect-dropdown").click()
      cy.getCy("editor-languageselect-en").click()
      cy.get("[data-slate-editor=true]").type("Test description")

      cy.getCy("eventform-input-location").type("Testikatu 123")

      const format = "YYYY-MM-DD HH:MM:ss"
      const today = dayjs()

      // antd v5 RangePicker quirks vs v4:
      // - data-cy is spread onto BOTH inner inputs, so the selector matches
      //   twice; index directly instead of using within().
      // - With showTime, the OK button needs two clicks to close: first
      //   acknowledges the date pane, second commits the time pane.
      // - Multiple picker portals are mounted; filter to the visible dropdown.
      const confirmPicker = () => {
        cy.get(
          ".ant-picker-dropdown:not(.ant-picker-dropdown-hidden) .ant-picker-ok button"
        ).click()
        cy.get(
          ".ant-picker-dropdown:not(.ant-picker-dropdown-hidden) .ant-picker-ok button"
        ).click()
      }

      cy.getCy("eventform-input-event-time").eq(0).click()
      cy.getCy("eventform-input-event-time")
        .eq(0)
        .type(today.add(2, "day").format(format), { force: true })
      cy.getCy("eventform-input-event-time")
        .eq(1)
        .click()
        .type(today.add(3, "day").format(format), { force: true })
      confirmPicker()

      cy.getCy("eventform-input-registration-time").eq(0).click()
      cy.getCy("eventform-input-registration-time")
        .eq(0)
        .type(today.add(-1, "day").format(format), { force: true })
      cy.getCy("eventform-input-registration-time")
        .eq(1)
        .click()
        .type(today.add(1, "day").format(format), { force: true })
      confirmPicker()

      cy.getCy("eventform-switch-save-as-draft").click()

      cy.getCy("eventform-header-image-upload").selectFile(
        "cypress/fixtures/kitten.jpg",
        {
          action: "drag-drop",
          force: true,
        }
      )
      cy.get(".img-crop-modal button").contains("OK").click()

      // Quotas tab
      cy.get("@tabs").eq(1).click()

      // Test removing quota works
      cy.getCy("eventform-quotas-add-quota").click()
      cy.getCy("eventform-input-quotas-title-fi-0").should("be.visible")
      cy.getCy("eventform-input-quotas-title-en-0").should("be.visible")
      cy.getCy("eventform-quotas-remove-quota").click()
      cy.getCy("eventform-input-quotas-title-fi-0").should("not.exist")
      cy.getCy("eventform-input-quotas-title-en-0").should("not.exist")

      // Open quota
      cy.getCy("eventform-input-quotas-openquota-size").should("be.disabled")
      cy.getCy("eventform-quotas-switch-is-open-quota").click()
      cy.getCy("eventform-input-quotas-openquota-size").should("be.enabled")
      cy.getCy("eventform-input-quotas-openquota-size").type("5")

      // Test adding quotas works
      // prettier-ignore
      for (var i = 0; i < 3; i++) {
        cy.getCy("eventform-quotas-add-quota").click()
        cy.getCy(`eventform-input-quotas-title-fi-${i}`).type(`Testikiintiö ${i + 1}`)
        cy.getCy(`eventform-input-quotas-title-en-${i}`).type(`Test quota ${i + 1}`)
        cy.getCy(`eventform-input-quotas-size-${i}`).type(`${i}`)
      }

      // Questions tab
      cy.get("@tabs").eq(2).click()

      // Test removing question works
      cy.getCy("eventform-questions-add-question").click()
      cy.getCy("eventform-select-questions-type-0").should("be.visible")
      cy.getCy("eventform-questions-remove-question").click()
      cy.getCy("eventform-select-questions-type-0").should("not.exist")

      const options = ["a", "b", "c"]
      // prettier-ignore
      for (var i = 0; i < 3; i++) {
        cy.getCy("eventform-questions-add-question").click()
        cy.getCy(`eventform-select-questions-type-${i}`).click()
        cy.getCy(`eventform-select-questions-type-${i}-option-${i}`).click()
        cy.getCy(`eventform-input-questions-${i}-fi-label`).should("be.visible")
        cy.getCy(`eventform-input-questions-${i}-en-label`).should("be.visible")
        cy.getCy(`eventform-input-questions-${i}-fi-label`).type(`Testikysymys ${i + 1}`)
        cy.getCy(`eventform-input-questions-${i}-en-label`).type(`Test question ${i + 1}`)
        if (i < 2) {
          for (var j = 0; j < 3; j++) {
            if(j < 2) {
              cy.getCy(`eventform-questions-${i}-add-option`).click()
            }
            cy.getCy(`eventform-input-questions-${i}-data-${j}-fi`).should("be.visible")
            cy.getCy(`eventform-input-questions-${i}-data-${j}-en`).should("be.visible")
            cy.getCy(`eventform-input-questions-${i}-data-${j}-fi`).type(options[j])
            cy.getCy(`eventform-input-questions-${i}-data-${j}-en`).type(options[j])
          }
        }
      }

      // Email tab
      cy.get("@tabs").eq(3).click()

      // Back to general tab
      cy.get("@tabs").eq(0).click()

      cy.getCy("eventform-button-submit").click()

      const daySlug = dayjs(today.add(2, "day")).format("YYYY-M-D")
      const slug = slugify(`${daySlug}-testitapahtuma}`, {
        lower: true,
      })

      // Assertion
      cy.url().should("equal", Cypress.expose("ROOT_URL") + "/admin/event/list")
      cy.getCy("adminpage-events-open").should("contain", "Testitapahtuma")
      cy.visit(Cypress.expose("ROOT_URL"))
      cy.getCy("homepage-signup-open-events").should(
        "contain",
        "Testitapahtuma"
      )

      // Event should not be highlighted
      cy.getCy("eventcard-is-highlighted").should("not.exist")
      cy.getCy(`eventcard-eventpage-link-${slug}`).click()

      cy.url().should("equal", Cypress.expose("ROOT_URL") + `/event/${slug}`)

      // Header image should be visible
      cy.getCy("eventpage-header-image").should("be.visible")

      // Quotas should exist and be ordered correctly
      cy.getCy("eventpage-quotas-card")
        .children()
        .eq(1) // Get the card body
        .children()
        .first()
        .should("contain", "Testikiintiö 1")
        .next()
        .should("contain", "Testikiintiö 2")
        .next()
        .should("contain", "Testikiintiö 3")

      // Click first quota to go to registration page. Wait for the button to not be disabled
      // as the server time is being fetched
      // prettier-ignore
      cy.get("[data-cy=eventpage-quotas-link-0]", { timeout: 5000 }).should("not.be.disabled")
      cy.getCy("eventpage-quotas-link-0").click()

      // Questions should exist on registration page
      // prettier-ignore
      for (var i = 0; i < 3; i++) {
        if (i < 2) {
          // CHECKBOX and RADIO questions
          for (var j = 0; j < 3; j++) {
            cy.getCy(`eventregistrationform-questions-${i}-input-option-${j}`)
              .should("exist")
            cy.getCy(`eventregistrationform-questions-${i}-input-option-${j}`)
              .parent()
              .parent()
              .should("contain", options[j])
          }
        } else if (i == 2) {
          // TEXT question
          cy.getCy(`eventregistrationform-questions-${i}-input`).should("be.visible")
        }
      }
    })
  })

  it("keeps the chosen languages when the page data arrives late", () => {
    // The form renders from cached data while the page query is in flight.
    // Hold the response back so that it arrives after the language is changed.
    cy.intercept("POST", "/graphql", (req) => {
      if (req.body.operationName === "CreateEventPage") {
        req.alias = "createEventPageQuery"
        req.on("response", (res) => {
          res.setDelay(3000)
        })
      }
    })
    cy.serverCommand("createTestEventData", {
      eventSignupUpcoming: true,
      userIsAdmin: true,
    })
    cy.login({
      username: "testuser",
      password: "DOESNT MATTER",
      existingUser: true,
    })

    cy.getCy("layout-dropdown-user").click()
    cy.getCy("layout-link-admin").click()
    cy.getCy("admin-sider-events").click()
    cy.getCy("admin-sider-create-event").click()

    cy.getCy("eventform-select-language").click()
    cy.getCy("eventform-select-language-option-en").click()
    cy.getCy("eventform-input-name-en").should("not.exist")

    // The category options come only from the delayed response
    cy.wait("@createEventPageQuery")
    cy.getCy("eventform-select-category-id").click()
    cy.getCy("eventform-select-category-id-option-0").should("exist")
    cy.getCy("eventform-input-name-fi").should("exist")
    cy.getCy("eventform-input-name-en").should("not.exist")
  })
})
