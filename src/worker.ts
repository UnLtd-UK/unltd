// EmDashWorker is the default export so scheduled Workers Cache purges work.
// PluginBridge must be exported so EmDash's sandboxed (registry) plugins can
// resolve their bridge through the LOADER binding. EmDashRoom and
// EmDashRoomSite run co-editing rooms (EMDASH_ROOMS binding).
export {
  EmDashWorker as default,
  EmDashRoom,
  EmDashRoomSite,
  PluginBridge,
} from "@emdash-cms/cloudflare/worker";

// NewsletterConsent serialises newsletter consent changes per email address
// (NEWSLETTER_CONSENT binding, see src/lib/newsletter/consent.ts).
export { NewsletterConsent } from "./lib/newsletter/consent-object";
