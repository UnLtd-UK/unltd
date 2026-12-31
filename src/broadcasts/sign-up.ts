// The "Email sign-up" block of the editor, for the Broadcasts plugin for EmDash.
// Copy this file and SignUp.astro into src/broadcasts/ as they are, and add the block to your Astro config.
// Guide: https://github.com/tjsheppard/broadcasts/blob/main/examples/sign-up/README.md
import { definePlugin } from "emdash";
import SignUp from "./SignUp.astro";

// The same as in SignUp.astro.
const PLUGIN = "r_sdkyw4qnairw5doc";

/** Draws the block wherever the site shows an entry with EmDash's <PortableText>. */
export const blockComponents = { "broadcasts-sign-up": SignUp };

/** The forms that an administrator made in Appearance, for the block. EmDash only lets a block ask its own plugin, so this asks Broadcasts. */
async function forms() {
	// Not at the top, as EmDash loads this file itself.
	const { withEmDashRuntime } = await import("emdash/middleware");
	const answer = await withEmDashRuntime((runtime) => runtime.handlePluginApiRoute(PLUGIN, "GET", "/sign-up/form", new Request("https://broadcasts.internal/")));
	const { forms } = ((answer.success && answer.data) || {}) as { forms?: Array<{ id: string; name: string }> };
	return { items: forms?.map(({ id, name }) => ({ id, name })) };
}

/**
 * Adds the block to the editor's / menu. An administrator makes the forms in Appearance, each with a design and topics, and an
 * editor only chooses one. Entries keep which one it is, so a change to a form also changes the entries that have it.
 */
export function createPlugin() {
	return definePlugin({
		id: "broadcasts-sign-up",
		version: "1.0.0",
		// Everyone who can write an entry can use the block. Without this, only administrators would see the forms.
		routes: { forms: { permission: "content:create", handler: forms } },
		admin: {
			portableTextBlocks: [
				{
					type: "broadcasts-sign-up",
					label: "Email sign-up",
					// The closest that EmDash has. It only knows video, code, link, link-external and form, and shows a cube for others.
					icon: "form",
					description: "A form to sign up for your emails. Its words are the same everywhere. Left out of the emails themselves.",
					category: "Sections",
					fields: [
						{
							type: "select",
							action_id: "form",
							label: "Form",
							// Only until the forms have loaded, or if they do not. Every site has this one.
							options: [{ label: "Default", value: "default" }],
							optionsRoute: "forms",
							initial_value: "default",
						},
					],
				},
			],
		},
	});
}
export default createPlugin;
