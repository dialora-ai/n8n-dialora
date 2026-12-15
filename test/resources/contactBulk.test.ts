import type { IDataObject, IExecuteFunctions, IHttpRequestOptions } from 'n8n-workflow';
import { assert, describe, it } from '../harness';
import {
	buildContactRow,
	contactCreateMany,
	mapBulkResults,
	planBulkRequests,
	type BulkRow,
} from '../../nodes/Dialora/resources/account/contact/bulk';
import { fakeNode } from '../helpers';

function row(itemIndex: number, groupId: string, accountId = 'acc_1'): BulkRow {
	return {
		itemIndex,
		accountId,
		groupId,
		contact: { phone: `+1212555${String(itemIndex).padStart(4, '0')}` },
	};
}

describe('MC/DC: B1 planBulkRequests starts a request (none open for the group || open one is full)', () => {
	it('B1: first row of a group (T,-): one new request', () => {
		const requests = planBulkRequests([row(0, 'grp_a')], 2);

		assert.equal(requests.length, 1);
	});

	it('B1: second row, request not full (F,F): appended', () => {
		const requests = planBulkRequests([row(0, 'grp_a'), row(1, 'grp_a')], 2);

		assert.deepEqual(
			requests.map((request) => request.rows.map((r) => r.itemIndex)),
			[[0, 1]],
		);
	});

	it('B1: third row, request full at 2 (F,T): new request', () => {
		const requests = planBulkRequests([row(0, 'grp_a'), row(1, 'grp_a'), row(2, 'grp_a')], 2);

		assert.deepEqual(
			requests.map((request) => request.rows.map((r) => r.itemIndex)),
			[[0, 1], [2]],
		);
	});

	it('B1: same group in another account is another request', () => {
		const requests = planBulkRequests([row(0, 'grp_a', 'acc_1'), row(1, 'grp_a', 'acc_2')], 2);

		assert.deepEqual(
			requests.map((request) => request.accountId),
			['acc_1', 'acc_2'],
		);
	});

	it('B1: interleaved groups keep one open request each', () => {
		const requests = planBulkRequests([row(0, 'grp_a'), row(1, 'grp_b'), row(2, 'grp_a')], 1000);

		assert.deepEqual(
			requests.map((request) => [request.groupId, request.rows.map((r) => r.itemIndex)]),
			[
				['grp_a', [0, 2]],
				['grp_b', [1]],
			],
		);
	});
});

describe('B2 buildContactRow sends email only when it has text', () => {
	const base = { firstName: 'Ada', lastName: 'Lovelace', phone: '+12125550123' };

	it('B2: no email: left out', () => {
		assert.deepEqual(buildContactRow(base), {
			first_name: 'Ada',
			last_name: 'Lovelace',
			phone: '+12125550123',
		});
	});

	it('B2: spaces only: left out', () => {
		assert.equal(buildContactRow({ ...base, email: '  ' }).email, undefined);
	});

	it('B2: " ada@example.com ": trimmed and sent', () => {
		assert.equal(buildContactRow({ ...base, email: ' ada@example.com ' }).email, 'ada@example.com');
	});
});

describe('B3 buildContactRow sends context only when set', () => {
	const base = { firstName: 'Ada', lastName: '', phone: '+12125550123' };

	it('B3: undefined: left out', () => {
		assert.equal('context' in buildContactRow(base), false);
	});

	it('B3: an object: sent', () => {
		assert.deepEqual(buildContactRow({ ...base, context: { plan: 'pro' } }).context, {
			plan: 'pro',
		});
	});
});

describe('MC/DC: B4 mapBulkResults skips a result (no result || no row at its index)', () => {
	const request = {
		accountId: 'acc_1',
		groupId: 'grp_a',
		rows: [row(4, 'grp_a'), row(7, 'grp_a')],
	};

	it('B4: hole in results (T,-): skipped', () => {
		const results = [
			undefined,
			{ index: 1, status: 'created', id: 'c_7' },
		] as unknown as Parameters<typeof mapBulkResults>[1];

		assert.deepEqual(
			mapBulkResults(request, results).map((r) => r.itemIndex),
			[7],
		);
	});

	it('B4: index past the rows (F,T): skipped', () => {
		assert.deepEqual(mapBulkResults(request, [{ index: 5, status: 'created' }]), []);
	});

	it('B4: created row (F,F): mapped to its item with the id', () => {
		assert.deepEqual(mapBulkResults(request, [{ index: 0, status: 'created', id: 'c_4' }]), [
			{
				itemIndex: 4,
				json: { status: 'created', group_id: 'grp_a', phone: '+12125550004', id: 'c_4' },
			},
		]);
	});

	it('B4: failed row: carries the error', () => {
		const error = { code: 'invalid_phone', message: 'bad' };

		assert.deepEqual(
			mapBulkResults(request, [{ index: 1, status: 'failed', error }])[0]?.json.error,
			error,
		);
	});
});

interface FakeRun {
	context: IExecuteFunctions;
	requests: IHttpRequestOptions[];
}

function fakeRun(
	items: IDataObject[],
	respond: (request: IHttpRequestOptions) => unknown,
	continueOnFail = false,
): FakeRun {
	const requests: IHttpRequestOptions[] = [];
	const context = {
		getInputData: () => items.map((json) => ({ json })),
		getNodeParameter: (name: string, itemIndex: number, fallback?: unknown) =>
			items[itemIndex]?.[name] ?? fallback,
		getNode: () => fakeNode(),
		getCredentials: async () => ({ baseUrl: 'https://api.example.com/' }),
		continueOnFail: () => continueOnFail,
		helpers: {
			httpRequestWithAuthentication: async (_name: string, request: IHttpRequestOptions) => {
				requests.push(request);

				return respond(request);
			},
		},
	} as unknown as IExecuteFunctions;

	return { context, requests };
}

function item(phone: string, groupId: string, accountId = 'acc_1'): IDataObject {
	return { accountId, groupId, firstName: 'Ada', lastName: 'L', phone, additionalFields: {} };
}

function created(request: IHttpRequestOptions) {
	const body = request.body as { contacts: unknown[] };

	return {
		data: {
			results: body.contacts.map((_, index) => ({ index, status: 'created', id: `c_${index}` })),
		},
	};
}

describe('contactCreateMany sends one bulk request per group and outputs per item', () => {
	it('two groups: two requests, outputs in input order with paired items', async () => {
		const { context, requests } = fakeRun(
			[item('+12125550001', 'grp_a'), item('+12125550002', 'grp_b'), item('+12125550003', 'grp_a')],
			created,
		);

		const [output] = await contactCreateMany.call(context);

		assert.equal(requests.length, 2);
		assert.equal(requests[0]?.url, 'https://api.example.com/api/v1/contacts/bulk');
		assert.deepEqual(requests[0]?.qs, { account_id: 'acc_1' });
		assert.equal((requests[0]?.body as { group_id: string }).group_id, 'grp_a');
		assert.deepEqual(
			output?.map((out) => [out.json.phone, out.pairedItem]),
			[
				['+12125550001', { item: 0 }],
				['+12125550002', { item: 1 }],
				['+12125550003', { item: 2 }],
			],
		);
	});

	it('account key (no account picked): no account_id sent', async () => {
		const { context, requests } = fakeRun([item('+12125550001', 'grp_a', '')], created);

		await contactCreateMany.call(context);

		assert.deepEqual(requests[0]?.qs, {});
	});

	it('invalid Context JSON on an item: throws before any request', async () => {
		const { context, requests } = fakeRun(
			[{ ...item('+12125550001', 'grp_a'), additionalFields: { context: '{oops' } }],
			created,
		);

		await assert.rejects(contactCreateMany.call(context), /"Context" is not valid JSON/);
		assert.equal(requests.length, 0);
	});
});

describe('B5 contactCreateMany on a failed request (continue on fail)', () => {
	const failing = () => {
		throw new Error('422 validation_failed');
	};

	it('B5: continue on fail on: one error item per row', async () => {
		const { context } = fakeRun(
			[item('+12125550001', 'grp_a'), item('+12125550002', 'grp_a')],
			failing,
			true,
		);

		const [output] = await contactCreateMany.call(context);

		assert.deepEqual(
			output?.map((out) => out.json.error),
			['422 validation_failed', '422 validation_failed'],
		);
	});

	it('B5: continue on fail off: throws', async () => {
		const { context } = fakeRun([item('+12125550001', 'grp_a')], failing, false);

		await assert.rejects(contactCreateMany.call(context));
	});
});
