import { TokenManager as TokenManagerImplementation } from "./token-manager";

export class TokenManager extends TokenManagerImplementation {}

export default {
  fetch(): Response {
    return new Response("Not found", { status: 404 });
  },
};
