import { defineRule } from "vite-plus/lint/plugins";
import { isAstNode } from "../naming/ast-utils.ts";
import { fileDirectives, type RuleContext } from "../rule-context.ts";

function directiveRule(directive: string, description: string, fix: string) {
  return defineRule({
    meta: {
      type: "problem",
      docs: { description },
      messages: { placement: `"${directive}" is not allowed here. ${fix}` },
    },
    create(context: Readonly<RuleContext>) {
      return {
        Program(program: unknown): void {
          if (!isAstNode(program)) return;
          if (fileDirectives(program).includes(directive)) {
            context.report({ node: program, messageId: "placement" });
          }
        },
      };
    },
  });
}

export const clientDirectivePlacement = directiveRule(
  "use client",
  "Keep client boundaries in UI folders",
  "Put interactive components in features/<name>/ui/ or packages/ui/src/components/.",
);
