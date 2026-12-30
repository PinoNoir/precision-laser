"use client";

import type { ReactNode } from "react";
import {
  cssVarsToStyleString,
  MotionUIThemeProvider,
} from "@/components/motion-ui/ui-theme";
import motionTheme from "@/motion.theme";

const themeCss = cssVarsToStyleString(motionTheme);

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionUIThemeProvider theme={motionTheme}>
      <style dangerouslySetInnerHTML={{ __html: themeCss }} />
      {children}
    </MotionUIThemeProvider>
  );
}
