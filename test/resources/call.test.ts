import { assert, describe, it } from '../harness';
import { flattenCreatedCall } from '../../nodes/Dialora/resources/account/call/responses';

describe('C1 flattenCreatedCall keeps the webhook secret (webhook_secret is a string)', () => {
	it('C1: secret "whsec_1": the call plus webhook_secret', async () => {
		const [item] = await flattenCreatedCall([
			{ json: { data: { id: 'call_1' }, webhook_secret: 'whsec_1' } },
		]);

		assert.deepEqual(item?.json, { id: 'call_1', webhook_secret: 'whsec_1' });
	});

	it('C1: secret null (no webhook URL): the call alone', async () => {
		const [item] = await flattenCreatedCall([
			{ json: { data: { id: 'call_1' }, webhook_secret: null } },
		]);

		assert.deepEqual(item?.json, { id: 'call_1' });
	});

	it('C1: a dry run (data only): the dry-run result', async () => {
		const [item] = await flattenCreatedCall([{ json: { data: { dry_run: true } } }]);

		assert.deepEqual(item?.json, { dry_run: true });
	});
});
