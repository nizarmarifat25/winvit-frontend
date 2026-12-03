import * as React from "react"
import * as AccordionPrimitive from "@radix-ui/react-accordion"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

const Accordion = AccordionPrimitive.Root

const AccordionItem = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Item>
>(({ className, ...props }, ref) => (
  <AccordionPrimitive.Item
    ref={ref}
    className={cn(
      "rounded-2xl border border-[#E5DDD5] bg-white px-5 sm:px-6 transition-all duration-300 hover:border-[#D5C7B8] data-[state=open]:border-[#C89B57]/80 data-[state=open]:shadow-[0_14px_32px_-18px_rgba(44,32,24,0.16)]",
      className
    )}
    {...props}
  />
))
AccordionItem.displayName = "AccordionItem"

const AccordionTrigger = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Trigger>
>(({ className, children, ...props }, ref) => (
  <AccordionPrimitive.Header className="flex">
    <AccordionPrimitive.Trigger
      ref={ref}
      className={cn(
        "group flex flex-1 items-center justify-between gap-4 py-4 sm:py-5 text-left text-sm sm:text-[15px] font-bold text-[#2C2018] transition-colors cursor-pointer",
        className
      )}
      {...props}
    >
      <span className="flex items-center gap-3 min-w-0">{children}</span>
      <span className="w-7 h-7 rounded-full shrink-0 grid place-items-center bg-[#FAF6F1] border border-[#E5DDD5] text-[#8C7868] transition-all duration-300 group-hover:border-[#C89B57]/60 group-hover:text-[#2C2018] group-data-[state=open]:bg-[#2C2018] group-data-[state=open]:border-[#2C2018] group-data-[state=open]:text-[#E5C27A] group-data-[state=open]:rotate-180">
        <ChevronDown className="h-3.5 w-3.5" />
      </span>
    </AccordionPrimitive.Trigger>
  </AccordionPrimitive.Header>
))
AccordionTrigger.displayName = AccordionPrimitive.Trigger.displayName

const AccordionContent = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <AccordionPrimitive.Content
    ref={ref}
    className="overflow-hidden text-xs sm:text-sm text-[#6B5B4E] data-[state=open]:animate-accordion-down data-[state=closed]:animate-accordion-up"
    {...props}
  >
    <div className={cn("pb-5 pt-0 leading-relaxed", className)}>{children}</div>
  </AccordionPrimitive.Content>
))
AccordionContent.displayName = AccordionPrimitive.Content.displayName

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent }

