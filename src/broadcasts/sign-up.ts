// The "Newsletter sign-up" block of the editor, for the Broadcasts plugin for EmDash.
// Copy this file and SignUp.astro into src/broadcasts/ as they are, and add the block to your Astro config.
// Guide: https://github.com/tjsheppard/broadcasts/blob/main/examples/sign-up/README.md
import { definePlugin } from "emdash";
import SignUp from "./SignUp.astro";

/** Draws the block wherever the site shows an entry with EmDash's <PortableText>. */
export const blockComponents = { "broadcasts-sign-up": SignUp };

/** Adds the block to the editor's / menu. What people can sign up for is set in Broadcasts, in the Sign-up tab. */
export function createPlugin() {
	return definePlugin({
		id: "broadcasts-sign-up",
		version: "1.0.0",
		admin: {
			portableTextBlocks: [
				{
					type: "broadcasts-sign-up",
					label: "Newsletter sign-up",
					description: "A form to sign up for your emails. Left out of the emails themselves.",
					category: "Sections",
					fields: [
						{ type: "text_input", action_id: "heading", label: "Heading (optional)", placeholder: "Get our newsletter" },
						{ type: "text_input", action_id: "text", label: "Text (optional)", placeholder: "News and events, about once a month.", multiline: true },
						{ type: "text_input", action_id: "button", label: "Button (optional)", placeholder: "Sign up" },
						{
							type: "select",
							action_id: "layout",
							label: "Layout",
							options: [
								{ label: "Inline, as part of the text", value: "inline" },
								{ label: "Card, in a box of its own", value: "card" },
							],
							initial_value: "inline",
						},
					],
				},
			],
		},
	});
}
export default createPlugin;
