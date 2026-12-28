"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getRules } from "@/lib/storage";

export default function Home() {
  const router = useRouter();
  useEffect(() => {
    router.replace(getRules() ? "/guard" : "/onboarding");
  }, [router]);
  return null;
}