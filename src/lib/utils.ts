import { createCn } from "cn/config"

// Teach class merging about the design.md scale, so `text-small` is a size (not a colour) and doesn't drop `text-on-primary`.
export const cn = createCn({
  extend: {
    theme: {
      text: ["display", "hero", "page", "section", "panel", "body", "small", "tag"],
      radius: ["tag", "control", "panel", "popover", "paper"],
      shadow: ["popover", "paper"],
    },
  },
})
