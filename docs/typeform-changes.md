# Typeform changes for the eligibility pop-up

The awards page now runs the Typeforms in a pop-up. These are the changes to make in
Typeform to go with it. The wording under "Currently says" is what the forms said on
1 January 2027.

Steps 1 and 2 can be done before the site goes live. Step 3 must wait until after.

## Don't change

**The checker's redirect addresses.** The pop-up works out the result from them:

- Eligible: `https://unltd.org.uk/awards/<stage>?email=...`
- Not eligible: `https://unltd.org.uk/resources/other-funding-and-support-available-for-social-entrepreneurs/`

## 1. Awards | Eligibility Checker (before going live)

[Public form](https://unltduk.typeform.com/awards-checker)

People think that giving their email creates a portal account. The current wording
says they are being given access to the portal.

- [ ] **Welcome screen**
  - Currently says: "If you are eligible to apply for an Award, we'll ask for your email address. You'll receive a link to our application portal, and helpful guidance and resources to support you in preparing your application."
  - Change to: "If you're eligible, we'll ask for your email address so we can send you confirmation and your next steps."
- [ ] **Email question description** ("You are eligible to apply!")
  - Currently says: "We will send you an email giving you access to our application portal, application guidance and links to information you may find useful when preparing your application."
  - Change to: "We'll email you to confirm you're eligible, with a link to your next steps. **This doesn't create a portal account.** You'll create one the first time you apply."

## 2. Future Pathways Accelerator (before going live)

[Public form](https://unltduk.typeform.com/to/KPEULcvI)

This form is the whole application, so there is no portal, but it says there is.

- [ ] **Welcome screen**
  - Change to: "If you're eligible, you'll complete your application here in this form."
- [ ] **Email question description** ("You are eligible to apply!")
  - Change to: "We'll use this to contact you about your application. Carry on to complete it here. You don't need a portal account."
- [ ] **Ending "Not eligible as we are only accepting scaling up"**
  - It has no redirect, so the site never learns the result.
  - Set it to redirect to the same address as the other not eligible endings:

    ```
    https://unltd.org.uk/resources/other-funding-and-support-available-for-social-entrepreneurs/
    ```

## 3. Future Pathways Accelerator (only after the live site is deployed)

The new page doesn't exist on the live site until then.

- [ ] **Ending "Awards page": change the redirect**
  - Currently: `https://unltd.org.uk/awards/{{var:award_trade}}?email={{field:...}}`
  - Change to: `https://unltd.org.uk/awards/application-sent?stage={{var:award_trade}}`
  - `award_trade` is a Typeform variable, so keep the one already in the address rather
    than typing it. Change `/awards/` in front of it to `/awards/application-sent?stage=`,
    and delete `?email=...` after it.

Without `?stage=`, the page still says "Application sent", but can't list their Awards.

## Also check

- [ ] The confirmation email sent after the checker, for the same portal account wording.
      It couldn't be checked from here. Leave the link in it as it is.

## After each change

- [ ] Checker: take it from the awards page as someone eligible, then as someone not
      eligible. The pop-up should show the matching screen.
- [ ] Step 3: send a test application from Future Pathways. The pop-up should say
      "Application sent" and list Awards.

On a local copy or a branch preview the pop-up uses Typeform's test mode, so nothing is
recorded and no email is sent. On the live site, and in "Open in a new tab" from the live
site, tests are real submissions.
