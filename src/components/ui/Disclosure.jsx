import React from 'react'
import { Disclosure } from '@headlessui/react';
import { CaretDown } from '@phosphor-icons/react/dist/ssr/CaretDown';

function classNames(...classes) {
    return classes.filter(Boolean).join(' ')
}

export default function DisclosureComp({ item }) {
    return <Disclosure as="div" className="-mx-3">
        {({ open }) => (
            <>
                <Disclosure.Button className="flex w-full items-center justify-between rounded-lg py-2 pl-3 pr-3.5 text-base font-semibold leading-7 text-foreground hover:bg-muted">
                    {item.name}
                    <CaretDown
                        weight="bold"
                        className={classNames(open ? 'rotate-180' : '', 'h-5 w-5 flex-none text-muted-foreground')}
                        aria-hidden="true"
                    />
                </Disclosure.Button>
                <Disclosure.Panel className="mt-2 space-y-2">
                    {[...item.items, ...item.actions].map((child) => (
                        <React.Fragment key={child.name}>
                            <Disclosure.Button
                                as="a"
                                href={child.href}
                                className="block rounded-lg py-2 pl-6 pr-3 text-sm font-semibold leading-7 text-body hover:bg-muted"
                            >
                                {child.name}
                            </Disclosure.Button>
                            {child.children?.map((nested) => (
                                <Disclosure.Button
                                    key={nested.id}
                                    as="a"
                                    href={nested.href}
                                    className="ml-9 flex items-center gap-x-3 rounded-lg py-2 pl-3 pr-3 text-sm leading-6 text-body hover:bg-muted"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="h-4 w-1 flex-none rounded-full bg-input"
                                        style={nested.accent ? { backgroundColor: nested.accent } : undefined}
                                    />
                                    <span>
                                        {nested.name}
                                        {nested.kind && <span className="block text-xs text-muted-foreground">Award programme</span>}
                                    </span>
                                </Disclosure.Button>
                            ))}
                        </React.Fragment>
                    ))}
                </Disclosure.Panel>
            </>
        )}
    </Disclosure>
};