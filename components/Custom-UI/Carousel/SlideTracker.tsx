import React from "react";
import { motion } from "framer-motion";

const SlideTracker = ({
  length,
  current,
  className,
}: {
  length: number;
  current: number;
  className?: string;
}) => {
  return (
    <div
      className={`text-center w-full md:hidden flex gap-1 items-center justify-center h-8 ${className}`}
    >
      {Array.from({ length: length }).map((_, index) => (
        <motion.div
          key={index}
          animate={{ width: current === index + 1 ? 20 : 8 }}
          className={`h-2 rounded-full transition-colors ${
            current === index + 1
              ? "bg-brandLight dark:bg-brandDark"
              : "bg-darkBackground dark:bg-white"
          }`}
        ></motion.div>
      ))}
    </div>
  );
};

export default SlideTracker;
