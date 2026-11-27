import { site } from "@/lib/site";

export const dynamic = "force-static";

export default function robots() {
  return {
    rules: [
      { userAgent: "*", allow: "/" },
      // Roboții ChatGPT sunt permiși explicit (ChatGPT aduce vizitatori pe site): căutarea
      // (OAI-SearchBot), vizitele la cererea utilizatorului (ChatGPT-User) și GPTBot.
      { userAgent: ["OAI-SearchBot", "ChatGPT-User", "GPTBot"], allow: "/" },
    ],
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
