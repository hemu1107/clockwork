import type { Metadata } from "next";
import "@fontsource-variable/geist";
import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/newsreader/opsz-italic.css";
import "./globals.css";
import { Toaster } from "sonner";
import Sidebar from "@/components/Sidebar";
import Topbar from "@/components/Topbar";
import RunTheater from "@/components/RunTheater";
import CommandBar from "@/components/CommandBar";

export const metadata: Metadata = {
  title: "Clockwork",
  description: "It cuts risk on its own. It never adds risk without your name on it.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <div className="flex min-h-screen">
          <Sidebar />
          <div className="canvas-wash flex min-w-0 flex-1 flex-col">
            <Topbar />
            <main className="flex-1 px-6 py-7 lg:px-10 lg:py-8">{children}</main>
          </div>
        </div>
        <RunTheater />
        <CommandBar />
        <Toaster position="bottom-right" richColors closeButton />
      </body>
    </html>
  );
}
