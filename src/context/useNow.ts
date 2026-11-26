import { useContext } from "react";

import { NowContext } from "./TickProvider";

export function useNow(): number {
  return useContext(NowContext);
}
