import { RuleTester } from "vite-plus/lint/plugins-dev";
import { describe, expect, it } from "vite-plus/test";
import webAppPlugin from "../web-app-rules.ts";

RuleTester.describe = (name, callback): void => {
  void describe(name, callback);
};
RuleTester.it = (name, callback): void => {
  it(name, callback);
};

const tester = new RuleTester({
  languageOptions: { parserOptions: { lang: "tsx" } },
});
const rules = webAppPlugin.rules;

tester.run("client-directive-placement", rules["client-directive-placement"], {
  valid: ["export default function Page() { return null; }", "'use strict';"],
  invalid: [
    {
      code: "'use client'; export default function Page() { return null; }",
      errors: [{ messageId: "placement" }],
    },
  ],
});

tester.run("no-success-flag-effect", rules["no-success-flag-effect"], {
  valid: [
    "useEffect(() => { refresh(); }, []);",
    "if (mutation.isSuccess) refresh();",
  ],
  invalid: [
    {
      code: "useEffect(() => { if (mutation.isSuccess) router.navigate({ to: '/settings' }); }, [mutation.isSuccess]);",
      errors: [{ messageId: "success" }],
    },
    {
      code: "React.useLayoutEffect(() => { if (wasSuccessful) refresh(); }, [wasSuccessful]);",
      errors: [{ messageId: "success" }],
    },
  ],
});

it("registers the web app rules", () => {
  expect(Object.keys(rules)).toEqual([
    "client-directive-placement",
    "no-success-flag-effect",
  ]);
});
