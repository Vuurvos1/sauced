import { expect, test } from '@playwright/test';

// Better Auth serves these endpoints itself, so the forms' validation is not enough.
const signUp = (username: string, password = 'ValidPassword1') => ({
	data: {
		email: `${crypto.randomUUID()}@test.local`,
		password,
		name: 'API User',
		username
	},
	headers: { origin: 'http://localhost:4173' }
});

test.describe('auth API', () => {
	test('sign-up rejects a username the form would refuse', async ({ request }) => {
		const response = await request.post('/api/auth/sign-up/email', signUp('not valid/../name'));
		expect(response.status()).toBe(400);
	});

	test('sign-up rejects a password the form would refuse', async ({ request }) => {
		const response = await request.post(
			'/api/auth/sign-up/email',
			signUp(`user${Date.now()}`, 'alllowercase')
		);
		expect(response.status()).toBe(400);
	});

	test('sign-up accepts valid input', async ({ request }) => {
		const response = await request.post('/api/auth/sign-up/email', signUp(`user${Date.now()}`));
		expect(response.ok()).toBe(true);
	});
});
