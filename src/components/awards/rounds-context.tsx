import { createContext, useContext } from "react"

import type { AwardRound } from "@/lib/awards"

// Every round there is, for what depends on the others: whether a round's eligibility check has to
// wait for the round before it on the same route. Without it a round is judged on its own.
export const RoundsContext = createContext<AwardRound[]>([])

export const useRounds = () => useContext(RoundsContext)
