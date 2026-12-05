import { Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 p-6">
      <section className="w-full max-w-lg rounded-2xl border bg-card p-10 shadow-sm">
        <Sparkles aria-hidden="true" className="mb-6 size-8" />
        <p className="text-sm text-muted-foreground">SENTIA</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          从这里开始
        </h1>
        <p className="mt-4 leading-7 text-muted-foreground">
          应用已准备就绪。这是一个简单的初始页面，等待你的第一个想法。
        </p>
        <Button className="mt-8" variant="secondary">
          <Check aria-hidden="true" />
          环境已就绪
        </Button>
      </section>
    </main>
  );
}
