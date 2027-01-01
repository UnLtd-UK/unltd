import { supportServices } from "@lib/awards"

// What an award gives, in a line: its grant and its support services, with the plus that is between the two wherever an
// award is explained (AwardParts in award-terms.tsx). It is said in words, as the services' icons mean little this small
// and two services can have the same one. In a narrow card it breaks before the plus.
export function AwardGives({ amount, services }: { amount: string; services: number }) {
  return (
    <>
      {amount && (
        <>
          <span className="whitespace-nowrap">{amount}</span>{" "}
        </>
      )}
      <span className="whitespace-nowrap">
        {amount && <span className="font-bold text-highlight">+ </span>}
        {supportServices(services)}
      </span>
    </>
  )
}
