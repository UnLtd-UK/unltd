import { Popover } from '@headlessui/react';
import React, { useState } from 'react';
import { CheckCircle } from '@phosphor-icons/react/dist/ssr/CheckCircle'
import { Warning } from '@phosphor-icons/react/dist/ssr/Warning'
import { Lightbulb } from '@phosphor-icons/react/dist/ssr/Lightbulb'
import { DotsThree } from '@phosphor-icons/react/dist/ssr/DotsThree'
import { XCircle } from '@phosphor-icons/react/dist/ssr/XCircle'

export default function FeedbackPopover() {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [isError, setIsError] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setIsSubmitting(true);
        setIsError(false);

        try {
            const formData = new FormData(event.target);
            const response = await fetch('/feedback', {
                method: 'POST',
                body: formData,
            });

            if (response.ok) {
                setIsSubmitted(true);
            } else {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Network response was not ok');
            }
        } catch (error) {
            setIsError(true);
            console.error('Submission error:', error);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Popover className="relative">
            <Popover.Button className="cursor-pointer inline-flex items-center gap-x-1.5 rounded-md border border-border bg-muted px-2.5 py-1.5 text-xs font-semibold text-foreground shadow-xs hover:bg-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                Give Feedback
            </Popover.Button>
            <Popover.Panel className="absolute -left-56 mt-2 z-10 border bg-background border-border max-w-lg p-4 rounded-2xl shadow-6xl w-84">
                {isSubmitted ? (
                    <p className="flex gap-1"><CheckCircle weight="fill" aria-hidden="true" className="text-green-500" /><span className="text-xs text-foreground">Feedback sent. You have received a confirmation email.</span></p>
                ) : (
                    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                        <h3 className="text-md text-foreground">Got feedback about this page?</h3>
                        <p className="text-xs text-muted-foreground">Let us know if something's unclear, incorrect, or could be improved. For general enquiries or anything else, please visit our <a href="/contact" className="text-foreground hover:text-foreground">Contact Us</a> page.</p>
                        <div className="">
                            <fieldset>
                                <legend className="text-foreground text-xs mb-2">Type</legend>

                                <div className="flex justify-stretch">
                                    <input type="radio" id="issue" name="type" disabled={isSubmitting} value="issue" className="hidden peer/option1" />
                                    <label htmlFor="issue" className="flex gap-1 items-center cursor-pointer bg-card px-4 py-2 text-xs font-sans border-2 border-input rounded-full peer-checked/option1:bg-primary/20 peer-checked/option1:border-highlight peer-focus/option1:border-dashed hover:bg-muted transition"><Warning weight="fill" aria-hidden="true" className="text-highlight" /><span className="text-highlight">Issue</span></label>
                                    <input type="radio" id="improvement" name="type" disabled={isSubmitting} value="improvement" className="hidden peer/option2" />
                                    <label htmlFor="improvement" className="flex gap-1 items-center cursor-pointer bg-card px-4 py-2 text-xs font-sans border-2 border-input rounded-full peer-checked/option2:bg-primary/20 peer-checked/option2:border-highlight peer-focus/option2:border-dashed hover:bg-muted transition"><Lightbulb weight="fill" aria-hidden="true" className="text-highlight" /><span className="text-foreground">Improvement</span></label>
                                    <input type="radio" id="other" name="type" disabled={isSubmitting} value="other" className="hidden peer/option3" />
                                    <label htmlFor="other" className="flex gap-1 items-center cursor-pointer bg-card px-4 py-2 text-xs font-sans border-2 border-input rounded-full peer-checked/option3:bg-primary/20 peer-checked/option3:border-highlight peer-focus/option3:border-dashed hover:bg-muted transition"><DotsThree weight="bold" aria-hidden="true" className="text-highlight" /><span className="text-foreground">Other</span></label>
                                </div>
                            </fieldset>
                        </div>
                        <div className="">
                            <label htmlFor="feedback-email" className="block text-xs font-medium text-foreground">Email</label>
                            <input disabled={isSubmitting} id="feedback-email" name="email" type="email" className="p-2 mt-1 block w-full rounded-md border border-border text-body shadow-sm focus:border-ring focus:ring-ring sm:text-sm" />
                        </div>
                        <div className="">
                            <label htmlFor="feedback-message" className="block text-xs font-medium text-foreground">Message</label>
                            <textarea disabled={isSubmitting} id="feedback-message" name="message" rows="4" className="p-2 mt-1 block w-full rounded-md border border-border text-body shadow-sm focus:border-ring focus:ring-ring sm:text-sm"></textarea>
                        </div>

                        <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer
                        ></script>
                        <div className="sm:col-span-2">
                            <div className="flex justify-between text-sm leading-6">
                                <label
                                    htmlFor="Cloudflare"
                                    className="block text-xs font-medium text-foreground"
                                >Verification</label>
                            </div>
                            <div className="mt-2.5">
                                <div id="Cloudflare" className="cf-turnstile" data-sitekey="0x4AAAAAAA7WX5YoqLQOPiIW"></div>
                            </div>
                        </div>


                        <div className="flex items-center justify-between">
                            <p className="text-muted-foreground text-xs">By clicking 'Send', you agree to our <a href="/privacy-policy" target="_blank" className="text-body hover:text-foreground">Privacy Policy</a>.</p>
                        </div>

                        <div className="flex justify-start">

                            <button disabled={isSubmitting} type="submit" className="cursor-pointer inline-flex items-center px-3 py-1 border border-transparent rounded-md shadow-sm text-xs font-medium text-primary-foreground bg-primary hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring">
                                {isSubmitting ? 'Sending...' : 'Send'}
                            </button>

                        </div>
                        {isError && (<p className="flex gap-1"><XCircle weight="fill" aria-hidden="true" className="text-red-500" /><span className="text-xs text-foreground">There was an issue. Please email <a className="underline" href="mailto:digital@unltd.org.uk">digital@unltd.org.uk</a>.</span></p>)}
                    </form>
                )}
            </Popover.Panel>
        </Popover>
    );
}