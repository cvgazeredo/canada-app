"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      position="bottom-right"
      theme="light"
      toastOptions={{
        classNames: {
          toast:
            "border border-zinc-200 bg-white text-zinc-900 shadow-sm",
          success:
            "border border-emerald-200 bg-emerald-50 text-emerald-800",
          error: "border border-red-200 bg-red-50 text-red-800",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
