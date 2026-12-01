import type { APIRoute } from "astro";
import { getFamilyUser } from "../../lib/auth";
import { launcherData, launcherFor } from "../../lib/services";

/**
 * The signed-in person's apps, for the apps launcher in every bridgewater.digital
 * app's header (the style guide's Header fetches this with credentials). Same
 * list, favorites and order as the hub's own launcher; 401 when signed out.
 *
 * Other apps call it cross-origin, so credentialed CORS is allowed for https
 * sites on this hub's parent domain (social.bridgewater.digital ->
 * *.bridgewater.digital). The Authelia cookie must be scoped to that domain.
 */
const site = new URL(process.env.EMDASH_SITE_URL ?? "https://social.example.com");
const parent = site.hostname.split(".").slice(1).join(".");

function corsHeaders(origin: string | null): Record<string, string> {
	if (!origin) return {};
	let host: string;
	try {
		const url = new URL(origin);
		if (url.protocol !== "https:" && url.origin !== site.origin) return {};
		host = url.hostname;
	} catch {
		return {};
	}
	if (host !== site.hostname && !(parent.includes(".") && host.endsWith(`.${parent}`))) return {};
	return { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Credentials": "true" };
}

export const GET: APIRoute = async ({ request }) => {
	const headers = {
		"Content-Type": "application/json",
		"Cache-Control": "private, no-store",
		Vary: "Origin, Cookie",
		...corsHeaders(request.headers.get("origin")),
	};
	const user = await getFamilyUser(request);
	if (!user) return new Response(JSON.stringify({ error: "Sign in first" }), { status: 401, headers });

	const launcher = await launcherFor(user);
	return new Response(JSON.stringify(launcherData(launcher, site)), { headers });
};
