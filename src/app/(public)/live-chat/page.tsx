import type { Metadata } from "next";
import { LiveChatClient } from "./LiveChatClient";

export const metadata: Metadata = {
  title: "Live Chat with EcoBot — SmartWaste",
  description:
    "Chat with EcoBot, SmartWaste's AI recycling assistant, for waste sorting, composting and pickup guidance.",
};

export default function LiveChatPage() {
  return <LiveChatClient />;
}
