import { createContext, useContext, type ReactNode } from "react";
import type { CommerceActions, CommerceFacts, RenderMode } from "../types/commerce.js";

export interface CommerceContextValue {
  facts: CommerceFacts;
  actions: CommerceActions;
  disabled: boolean;
  mode: RenderMode;
  locale: string;
}

const DEFAULT_CONTEXT: CommerceContextValue = {
  facts: { products: {} },
  actions: {},
  disabled: false,
  mode: "consumer",
  locale: "en-US",
};

const CommerceContext = createContext<CommerceContextValue>(DEFAULT_CONTEXT);

export interface CommerceProviderProps {
  facts: CommerceFacts;
  actions?: CommerceActions;
  disabled?: boolean;
  mode?: RenderMode;
  locale?: string;
  children: ReactNode;
}

export function CommerceProvider({
  facts,
  actions = {},
  disabled = false,
  mode = "consumer",
  locale = "en-US",
  children,
}: CommerceProviderProps) {
  return (
    <CommerceContext.Provider value={{ facts, actions, disabled, mode, locale }}>
      {children}
    </CommerceContext.Provider>
  );
}

export function useCommerce(): CommerceContextValue {
  return useContext(CommerceContext);
}
