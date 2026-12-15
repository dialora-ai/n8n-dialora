import { assert, describe, it } from '../harness';
import { buildCallAndWaitRequest } from '../../nodes/DialoraCallAndWait/request';

const base = {
	agentId: 'agent_1',
	fromNumber: ' +12125550123 ',
	toNumber: '+442071838750',
	resumeUrl: 'https://n8n.example.com/webhook-waiting/1',
};

describe('W4 buildCallAndWaitRequest body', () => {
	it('W4: required fields, from number trimmed, resume URL as webhook_url', () => {
		assert.deepEqual(buildCallAndWaitRequest(base).body, {
			agent_id: 'agent_1',
			from_number: '+12125550123',
			to_number: '+442071838750',
			webhook_url: 'https://n8n.example.com/webhook-waiting/1',
		});
	});

	it('W4: variables and metadata sent when set', () => {
		const { body } = buildCallAndWaitRequest({
			...base,
			variables: { name: 'Alex' },
			metadata: { lead: '1' },
		});

		assert.deepEqual(body.variables, { name: 'Alex' });
		assert.deepEqual(body.metadata, { lead: '1' });
	});
});

describe('MC/DC: W5 buildCallAndWaitRequest sends account_id (is a string && not empty)', () => {
	it('W5: "acc_1" (T,T): account_id sent', () => {
		assert.deepEqual(buildCallAndWaitRequest({ ...base, accountId: 'acc_1' }).qs, {
			account_id: 'acc_1',
		});
	});

	it('W5: undefined, version 1 has no Account field (F,-): no account_id', () => {
		assert.deepEqual(buildCallAndWaitRequest(base).qs, {});
	});

	it('W5: "" (T,F): no account_id', () => {
		assert.deepEqual(buildCallAndWaitRequest({ ...base, accountId: '' }).qs, {});
	});
});
