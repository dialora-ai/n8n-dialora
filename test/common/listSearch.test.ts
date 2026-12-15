import { assert, describe, it } from '../harness';
import { buildListQuery, phoneNumberMatches, toSearchResult } from '../../nodes/common/listSearch';

describe('MC/DC: L1 buildListQuery sends q (searchable && filter not empty)', () => {
	it('L1: searchable, filter "acme" (T,T): q sent', () => {
		assert.equal(buildListQuery({ filter: 'acme', searchable: true }).q, 'acme');
	});

	it('L1: not searchable, filter "acme" (F,T): no q', () => {
		assert.equal(buildListQuery({ filter: 'acme', searchable: false }).q, undefined);
	});

	it('L1: searchable, filter of spaces (T,F): no q', () => {
		assert.equal(buildListQuery({ filter: '   ', searchable: true }).q, undefined);
	});
});

describe('MC/DC: L2 buildListQuery forwards account_id (is a string && not empty)', () => {
	it('L2: "acc_1" (T,T): account_id sent', () => {
		assert.equal(buildListQuery({ searchable: true, accountId: 'acc_1' }).account_id, 'acc_1');
	});

	it('L2: a number (F,-): no account_id', () => {
		assert.equal(buildListQuery({ searchable: true, accountId: 42 }).account_id, undefined);
	});

	it('L2: "" (T,F): no account_id', () => {
		assert.equal(buildListQuery({ searchable: true, accountId: '' }).account_id, undefined);
	});
});

describe('L3 buildListQuery page comes from the pagination token', () => {
	it('L3: no token: page 1, limit 100', () => {
		assert.deepEqual(buildListQuery({ searchable: false }), { limit: 100, page: 1 });
	});

	it('L3: token "3": page 3', () => {
		assert.equal(buildListQuery({ searchable: false, paginationToken: '3' }).page, 3);
	});
});

describe('MC/DC: L4 toSearchResult returns a next token (has_more === true)', () => {
	const toItem = (row: { id?: unknown }) => ({ name: String(row.id), value: String(row.id) });

	it('L4: has_more true on page 2: token "3"', () => {
		const result = toSearchResult(
			{ data: [{ id: 'a' }], pagination: { page: 2, has_more: true } },
			toItem,
		);

		assert.equal(result.paginationToken, '3');
		assert.deepEqual(result.results, [{ name: 'a', value: 'a' }]);
	});

	it('L4: has_more false: no token', () => {
		const result = toSearchResult({ data: [], pagination: { page: 2, has_more: false } }, toItem);

		assert.equal(result.paginationToken, undefined);
	});

	it('L4: no pagination block (has_more undefined): no token', () => {
		const result = toSearchResult({ data: [{ id: 'a' }] }, toItem);

		assert.equal(result.paginationToken, undefined);
	});

	it('L4: keep() drops rows', () => {
		const result = toSearchResult(
			{ data: [{ id: 'a' }, { id: 'b' }], pagination: { page: 1, has_more: false } },
			toItem,
			(row) => row.id === 'b',
		);

		assert.deepEqual(result.results, [{ name: 'b', value: 'b' }]);
	});
});

describe('L5 phoneNumberMatches (no digits typed, or the number contains them)', () => {
	it('L5: no filter: matches', () => {
		assert.equal(phoneNumberMatches({ phone_number: '+12125550123' }, undefined), true);
	});

	it('L5: formatted filter "(212) 555" contained: matches', () => {
		assert.equal(phoneNumberMatches({ phone_number: '+12125550123' }, '(212) 555'), true);
	});

	it('L5: filter "999" not contained: no match', () => {
		assert.equal(phoneNumberMatches({ phone_number: '+12125550123' }, '999'), false);
	});
});
