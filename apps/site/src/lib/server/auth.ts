import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '#lib/server/db.js';
import { schema } from '@app/db';
import { BETTER_AUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } from '$app/env/private';
import { PUBLIC_BASE_URL } from '$app/env/public';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';
import { haveIBeenPwned, lastLoginMethod } from 'better-auth/plugins';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { z } from 'zod';
import { passwordSchema, usernameSchema } from '#lib/validation/index.js';
import { sendEmailVerificationEmail, sendPasswordResetEmail } from './email';

const signUpSchema = z.object({
	name: z.string().max(100),
	username: usernameSchema,
	password: passwordSchema
});

/**
 * The forms validate before calling Better Auth, but its own endpoints take the same
 * fields straight from a request, so the rules are enforced here as well.
 */
const validateCredentials = createAuthMiddleware(async (ctx) => {
	const body = (ctx.body ?? {}) as Record<string, unknown>;

	let result: z.ZodSafeParseResult<unknown> | undefined;
	switch (ctx.path) {
		case '/sign-up/email':
			result = signUpSchema.safeParse(body);
			break;
		case '/update-user':
			if (body.username !== undefined) result = usernameSchema.safeParse(body.username);
			break;
		case '/reset-password':
		case '/change-password':
		case '/set-password':
			result = passwordSchema.safeParse(body.newPassword);
			break;
	}

	if (result && !result.success) {
		throw new APIError('BAD_REQUEST', { message: result.error.issues[0].message });
	}
});

export const auth = betterAuth({
	// Without this the origin is inferred from the incoming request, which makes
	// OAuth callbacks and redirects unreliable behind a proxy.
	baseURL: PUBLIC_BASE_URL,
	secret: BETTER_AUTH_SECRET,
	database: drizzleAdapter(db, { provider: 'pg', schema }),
	// The default counter lives in memory, and every Workers isolate has its own.
	rateLimit: { storage: 'database' },
	advanced: {
		// Cloudflare sets this one itself; X-Forwarded-For, the default, is the client's to
		// write, which would let it dodge the rate limit.
		ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] }
	},
	hooks: { before: validateCredentials },
	session: {
		cookieCache: {
			enabled: true,
			maxAge: 5 * 60
		}
	},
	user: {
		additionalFields: {
			username: {
				type: 'string',
				required: true,
				unique: true,
				input: true
			}
		}
	},
	emailAndPassword: {
		enabled: true,
		requireEmailVerification: true,
		sendResetPassword: async ({ user, url }) => {
			await sendPasswordResetEmail(user.email, url);
		}
	},
	emailVerification: {
		sendOnSignUp: true,
		autoSignInAfterVerification: true,
		sendVerificationEmail: async ({ user, url }) => {
			await sendEmailVerificationEmail(user.email, url);
		}
	},
	socialProviders: {
		google: {
			clientId: GOOGLE_CLIENT_ID,
			clientSecret: GOOGLE_CLIENT_SECRET
		}
	},
	// sveltekitCookies must come last: plugins whose `hooks.after` runs after it
	// set cookies that would otherwise never reach SvelteKit's cookie store.
	plugins: [lastLoginMethod(), haveIBeenPwned(), sveltekitCookies(getRequestEvent)]
});
