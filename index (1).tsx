import { createFileRoute } from "@tanstack/react-router";

import johnWilliamsPortrait from "@/assets/john-williams-portrait.jpg.asset.json";
import sellerMarketingPage from "@/assets/john-williams-seller-marketing.html?raw";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "John Williams Seller Marketing" },
      {
        name: "description",
        content:
          "Real estate marketing and SMS follow-up support for US wholesalers and investors. Explore campaign results, conversation samples, and GoHighLevel services.",
      },
      { property: "og:title", content: "John Williams Seller Marketing" },
      {
        property: "og:description",
        content:
          "Real estate marketing and SMS follow-up support for US wholesalers and investors.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const page = sellerMarketingPage.replace(
    "__JOHN_WILLIAMS_PORTRAIT_URL__",
    johnWilliamsPortrait.url,
  );

  return (
    <iframe
      title="John Williams Seller Marketing"
      srcDoc={page}
      allow="clipboard-write"
      className="block h-dvh w-full border-0"
    />
  );
}
