import { definePlugin } from "vite-plus/lint/plugins";
import {
  contractExplicitPick,
  contractFromContractsModule,
  noRawBodyRead,
} from "./boundary/contracts.ts";
import { noReExport } from "./boundary/re-export.ts";

export default definePlugin({
  meta: { name: "boundary" },
  rules: {
    "no-raw-body-read": noRawBodyRead,
    "contract-from-contracts-module": contractFromContractsModule,
    "contract-explicit-pick": contractExplicitPick,
    "no-re-export": noReExport,
  },
});
