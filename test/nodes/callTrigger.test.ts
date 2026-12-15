import type { IDataObject, IHttpRequestOptions, IPollFunctions } from 'n8n-workflow';
import { assert, describe, it } from '../harness';
import { DialoraCallTrigger } from '../../nodes/DialoraCallTrigger/DialoraCallTrigger.node';
import {
	ANALYSIS_WAIT_MS,
	callsToCheck,
	EMITTED_TTL_MS,
	ENDED_STATUSES,
	nextCursor,
	pruneEmitted,
	shouldWaitForAnalysis,
	type PollState,
} from '../../nodes/DialoraCallTrigger/poll';

const NOW = Date.parse('2026-12-12T10:00:00Z');
const recent = new Date(NOW - 60_000).toISOString();

describe('MC/DC: P1 shouldWaitForAnalysis (option on && completed && no summary && updated recently)', () => {
	const waiting = { status: 'completed', summary: null, updated_at: recent };

	it('P1: (T,T,T,T): waits', () => {
		assert.equal(shouldWaitForAnalysis(waiting, true, NOW), true);
	});

	it('P1: option off (F,T,T,T): emits', () => {
		assert.equal(shouldWaitForAnalysis(waiting, false, NOW), false);
	});

	it('P1: status failed (T,F,T,T): emits', () => {
		assert.equal(shouldWaitForAnalysis({ ...waiting, status: 'failed' }, true, NOW), false);
	});

	it('P1: summary present (T,T,F,T): emits', () => {
		assert.equal(shouldWaitForAnalysis({ ...waiting, summary: 'Booked' }, true, NOW), false);
	});

	it('P1: updated exactly ANALYSIS_WAIT_MS ago (T,T,T,F): emits', () => {
		const old = new Date(NOW - ANALYSIS_WAIT_MS).toISOString();

		assert.equal(shouldWaitForAnalysis({ ...waiting, updated_at: old }, true, NOW), false);
	});

	it('P1: summary key missing counts as no summary', () => {
		assert.equal(
			shouldWaitForAnalysis({ status: 'completed', updated_at: recent }, true, NOW),
			true,
		);
	});
});

describe('MC/DC: P2 callsToCheck takes an id (not empty && not emitted && not taken yet)', () => {
	it('P2: new id (T,T,T): taken', () => {
		assert.deepEqual(callsToCheck([{ id: 'c1' }], {}), ['c1']);
	});

	it('P2: empty id (F,-,-): skipped', () => {
		assert.deepEqual(callsToCheck([{ id: '' }, {}], {}), []);
	});

	it('P2: already emitted (T,F,T): skipped', () => {
		assert.deepEqual(callsToCheck([{ id: 'c1' }], { emitted: { c1: NOW } }), []);
	});

	it('P2: listed twice (T,T,F): taken once', () => {
		assert.deepEqual(callsToCheck([{ id: 'c1' }, { id: 'c1' }], {}), ['c1']);
	});

	it('P2: pending ids follow the listed ones, without repeats or emitted ones', () => {
		const state: PollState = { pending: ['c9', 'c1', 'c5'], emitted: { c5: NOW } };

		assert.deepEqual(callsToCheck([{ id: 'c1' }], state), ['c1', 'c9']);
	});
});

describe('MC/DC: P3 nextCursor advances (updated_at is a string && later than the cursor)', () => {
	const cursor = '2026-12-12T09:00:00.000Z';

	it('P3: later string (T,T): advances', () => {
		assert.equal(
			nextCursor(cursor, [{ updated_at: '2026-12-12T09:30:00.000Z' }]),
			'2026-12-12T09:30:00.000Z',
		);
	});

	it('P3: not a string (F,-): stays', () => {
		assert.equal(nextCursor(cursor, [{ updated_at: 5 }]), cursor);
	});

	it('P3: earlier string (T,F): stays', () => {
		assert.equal(nextCursor(cursor, [{ updated_at: '2026-12-12T08:00:00.000Z' }]), cursor);
	});

	it('P3: takes the latest of several', () => {
		const rows = [
			{ updated_at: '2026-12-12T09:10:00.000Z' },
			{ updated_at: '2026-12-12T09:20:00.000Z' },
		];

		assert.equal(nextCursor(cursor, rows), '2026-12-12T09:20:00.000Z');
	});
});

describe('P4 pruneEmitted keeps ids younger than EMITTED_TTL_MS', () => {
	it('P4: one ms under the TTL: kept; exactly the TTL: dropped', () => {
		const kept = pruneEmitted({ young: NOW - EMITTED_TTL_MS + 1, old: NOW - EMITTED_TTL_MS }, NOW);

		assert.deepEqual(Object.keys(kept), ['young']);
	});
});

interface FakeApi {
	list: IDataObject[];
	details: Record<string, IDataObject>;
	requests: IHttpRequestOptions[];
}

function pollContext(
	api: FakeApi,
	state: PollState,
	mode = 'trigger',
	params: IDataObject = {},
): IPollFunctions {
	return {
		getCredentials: async () => ({ baseUrl: 'https://api.example.com' }),
		getNodeParameter: (name: string, fallback: unknown) => params[name] ?? fallback,
		getMode: () => mode,
		getWorkflowStaticData: () => state,
		helpers: {
			returnJsonArray: (rows: IDataObject[]) => rows.map((json) => ({ json })),
			httpRequestWithAuthentication: async (_name: string, request: IHttpRequestOptions) => {
				api.requests.push(request);
				const id = request.url.split('/api/v1/calls/')[1];

				if (id !== undefined) return { data: api.details[id] };

				return { data: api.list, pagination: { page: 1, has_more: false } };
			},
		},
	} as unknown as IPollFunctions;
}

describe('poll() end to end against a fake API', () => {
	const trigger = new DialoraCallTrigger();

	it('first poll only records the cursor and emits nothing', async () => {
		const api: FakeApi = { list: [{ id: 'c1' }], details: {}, requests: [] };
		const state: PollState = {};

		const result = await trigger.poll.call(pollContext(api, state));

		assert.equal(result, null);
		assert.equal(api.requests.length, 0);
		assert.equal(typeof state.cursor, 'string');
	});

	it('emits ended calls once, holds a completed call without summary, then emits it when the summary lands', async () => {
		const updatedAt = new Date(Date.now() - 1000).toISOString();
		const api: FakeApi = {
			list: [
				{ id: 'done', updated_at: updatedAt },
				{ id: 'nosummary', updated_at: updatedAt },
				{ id: 'busy', updated_at: updatedAt },
			],
			details: {
				done: { id: 'done', status: 'completed', summary: 'Booked', updated_at: updatedAt },
				nosummary: { id: 'nosummary', status: 'completed', summary: null, updated_at: updatedAt },
				busy: { id: 'busy', status: 'busy', summary: null, updated_at: updatedAt },
			},
			requests: [],
		};
		const state: PollState = { cursor: '2026-01-01T00:00:00.000Z', emitted: {}, pending: [] };

		const first = await trigger.poll.call(
			pollContext(api, state, 'trigger', { accountId: 'acc_1' }),
		);

		assert.deepEqual(
			first?.[0]?.map((item) => item.json.id),
			['done', 'busy'],
		);
		assert.deepEqual(state.pending, ['nosummary']);
		assert.equal(state.cursor, updatedAt);
		assert.deepEqual(api.requests[0]?.qs, {
			status: ENDED_STATUSES.join(','),
			account_id: 'acc_1',
			updated_after: '2026-01-01T00:00:00.000Z',
			sort_by: 'updated_at',
			sort_order: 'asc',
			limit: 100,
			page: 1,
		});

		api.details.nosummary = { ...api.details.nosummary, summary: 'Call back Friday' };

		const second = await trigger.poll.call(pollContext(api, state));

		assert.deepEqual(
			second?.[0]?.map((item) => item.json.id),
			['nosummary'],
		);
		assert.deepEqual(state.pending, []);

		const third = await trigger.poll.call(pollContext(api, state));

		assert.equal(third, null);
	});

	it('manual mode returns the latest ended call with its details', async () => {
		const api: FakeApi = {
			list: [{ id: 'last' }],
			details: { last: { id: 'last', status: 'completed', summary: 'Hi' } },
			requests: [],
		};

		const result = await trigger.poll.call(pollContext(api, {}, 'manual'));

		assert.deepEqual(result?.[0]?.[0]?.json, { id: 'last', status: 'completed', summary: 'Hi' });
		assert.equal(api.requests[0]?.qs?.sort_order, 'desc');
	});

	it('manual mode with no ended call: null', async () => {
		const api: FakeApi = { list: [], details: {}, requests: [] };

		assert.equal(await trigger.poll.call(pollContext(api, {}, 'manual')), null);
	});
});
