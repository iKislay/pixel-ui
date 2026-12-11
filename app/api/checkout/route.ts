import { cookies, headers } from "next/headers";
import { auth } from "@/lib/auth";
import { POLAR_API, PRO_PRODUCT_ID, PRO_SALE_DISCOUNT_ID, REF_COOKIE, cleanRef, forgetPro, onSale } from "@/lib/pro";

async function checkout(request: Request) {
  const pricing = new URL("/pricing", request.url);

  try {
    const session = await auth.api.getSession({ headers: await headers() });
    // pro lives on the account, so the buyer signs in first and google brings them back here
    if (!session) return Response.redirect(new URL("/sign-in?next=/api/checkout", request.url), 303);

    const ref = cleanRef((await cookies()).get(REF_COOKIE)?.value);
    const res = await fetch(`${POLAR_API}/v1/checkouts/`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${process.env.POLAR_ACCESS_TOKEN}`,
      },
      body: JSON.stringify({
        products: [PRO_PRODUCT_ID],
        external_customer_id: session.user.id,
        customer_email: session.user.email,
        ...(onSale() && { discount_id: PRO_SALE_DISCOUNT_ID }),
        ...(ref && { metadata: { ref } }),
        success_url: `${pricing}?checkout=success`,
      }),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);

    await forgetPro(session.user.id);
    const { url } = await res.json();
    return Response.redirect(url, 303);
  } catch (error) {
    console.error("checkout not created", error);
    return Response.redirect(`${pricing}?checkout=failed`, 303);
  }
}

export { checkout as GET, checkout as POST };
