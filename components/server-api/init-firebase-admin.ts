import admin from "firebase-admin"
import { first } from "lodash"
import { runAgainstEmulators } from "scripts/configure"

// Initialize the Firebase Admin SDK
const initialized = first(admin.apps)
if (
  !initialized &&
  process.env.NODE_ENV !== "production" &&
  process.env.NEXT_PUBLIC_USE_EMULATOR
) {
  runAgainstEmulators()
}

/** Settings that tell the SDK its project already. */
const PROJECT_KNOWN = [
  "GOOGLE_CLOUD_PROJECT",
  "GCLOUD_PROJECT",
  "GOOGLE_APPLICATION_CREDENTIALS"
]

const clientProject = (): string => {
  const config = process.env.NEXT_PUBLIC_FIREBASE_CONFIG
  return config ? JSON.parse(config).projectId : "digital-testimony-dev"
}

let app: admin.app.App
if (initialized) {
  app = initialized
} else {
  // Get the service account key JSON data from the environment variable
  const serviceAccount = process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON

  const init: any = {}
  if (serviceAccount) {
    init.credential = admin.credential.cert(JSON.parse(serviceAccount))
  } else if (!PROJECT_KNOWN.some(name => process.env[name])) {
    // Without a key it can still check who is signed in: that takes only the
    // project's name, which the site's own Firebase settings have.
    init.projectId = clientProject()
  }
  app = admin.initializeApp(init)
}

export const db = app.firestore()
export const auth = app.auth()
