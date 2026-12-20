import { redirect } from "next/navigation";

/** Old Live Chat link: open the floating EcoBot chat on the home page. */
export default function LiveChatRedirectPage() {
  redirect("/?chat=open");
}
