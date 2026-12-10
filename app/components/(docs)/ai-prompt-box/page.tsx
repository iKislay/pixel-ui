import JsonLd from "@/components/JsonLd";
import ProDemo from "@/components/ProDemo";
import { componentJsonLd, componentPageMetadata } from "@/lib/seo";

const HREF = "/components/ai-prompt-box";

export const metadata = componentPageMetadata(HREF);

export default function Page() {
  return (
    <>
      <JsonLd data={componentJsonLd(HREF)} />
      <ProDemo name="ai-prompt-box" />
    </>
  );
}
