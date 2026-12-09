import { cookies } from "next/headers";
import { POLAR_API, PRO_PRODUCT_ID, PRO_SALE_DISCOUNT_ID, REF_COOKIE, cleanRef, onSale } from "@/lib/pro";

export async function POST(request: Request) {
  const pricing = new URL("/pricing", request.url);
  const ref = cleanRef((await cookies()).get(REF_COOKIE)?.value);

  try {
    const res = await fetch(`${POLAR_API}/v1/checkouts/`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${process.env.POLAR_ACCESS_TOKEN}`,
      },
      body: JSON.stringify({
        products: [PRO_PRODUCT_ID],
        ...(onSale() && { discount_id: PRO_SALE_DISCOUNT_ID }),
        ...(ref && { metadata: { ref } }),
        success_url: `${pricing}?checkout=success`,
      }),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);

    const { url } = await res.json();
    return Response.redirect(url, 303);
  } catch (error) {
    console.error("checkout not created", error);
    return Response.redirect(`${pricing}?checkout=failed`, 303);
  }
}
