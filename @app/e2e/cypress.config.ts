import { defineConfig } from "cypress"

const { ROOT_URL, KEYCLOAK_ORIGIN, CI } = process.env

if (!ROOT_URL) {
  throw new Error("ROOT_URL envvar is not set; run Cypress through `pnpm cy`")
}

export default defineConfig({
  // CI seems to be pretty slow, lets be more forgiving
  defaultCommandTimeout: CI ? 30000 : 20000,
  requestTimeout: CI ? 20000 : 5000,
  projectId: "85q5jk",
  // Off by default since Cypress 13; CI uploads the videos of failed runs.
  video: true,
  // Public values the specs read with Cypress.expose().
  expose: {
    ROOT_URL,
    KEYCLOAK_ORIGIN: KEYCLOAK_ORIGIN || "http://localhost:8080",
  },
  e2e: {
    specPattern: "cypress/e2e/**/*.{js,jsx,ts,tsx}",
  },
})
