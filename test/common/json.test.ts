import { assert, describe, it } from '../harness';
import type { IExecuteSingleFunctions, IHttpRequestOptions } from 'n8n-workflow';
import { parseJsonObject, sendJsonField } from '../../nodes/common/json';
import { fakeNode } from '../helpers';

describe('MC/DC: J1 parseJsonObject treats input as unset (undefined || null || "")', () => {
	it('J1: undefined (T,F,F): undefined', () => {
		assert.equal(parseJsonObject(fakeNode(), undefined, 'Variables'), undefined);
	});

	it('J1: null (F,T,F): undefined', () => {
		assert.equal(parseJsonObject(fakeNode(), null, 'Variables'), undefined);
	});

	it('J1: "" (F,F,T): undefined', () => {
		assert.equal(parseJsonObject(fakeNode(), '', 'Variables'), undefined);
	});

	it('J1: a JSON string (F,F,F): parsed', () => {
		assert.deepEqual(parseJsonObject(fakeNode(), '{"a":1}', 'Variables'), { a: 1 });
	});
});

describe('J2 parseJsonObject rejects a string that is not JSON', () => {
	it('J2: "{oops": throws naming the field', () => {
		assert.throws(
			() => parseJsonObject(fakeNode(), '{oops', 'Variables'),
			/"Variables" is not valid JSON/,
		);
	});
});

describe('MC/DC: J3 parseJsonObject rejects non-objects (not object || null || array)', () => {
	it('J3: "5" (T,F,F): throws', () => {
		assert.throws(() => parseJsonObject(fakeNode(), '5', 'Variables'), /must be a JSON object/);
	});

	it('J3: "null" (F,T,F): throws', () => {
		assert.throws(() => parseJsonObject(fakeNode(), 'null', 'Variables'), /must be a JSON object/);
	});

	it('J3: an array (F,F,T): throws', () => {
		assert.throws(() => parseJsonObject(fakeNode(), [1, 2], 'Variables'), /must be a JSON object/);
	});

	it('J3: an object passed by an expression (F,F,F): returned as is', () => {
		assert.deepEqual(parseJsonObject(fakeNode(), { plan: 'pro' }, 'Variables'), { plan: 'pro' });
	});
});

describe('J4 parseJsonObject turns an empty object into unset', () => {
	it('J4: "{}": undefined', () => {
		assert.equal(parseJsonObject(fakeNode(), '{}', 'Variables'), undefined);
	});
});

function context(value: unknown): IExecuteSingleFunctions {
	return {
		getNode: () => fakeNode(),
		getNodeParameter: () => value,
	} as unknown as IExecuteSingleFunctions;
}

describe('S1 sendJsonField places the object in the body', () => {
	it('S1: field empty: request unchanged', async () => {
		const request: IHttpRequestOptions = { url: '/x', body: { name: 'A' } };

		const result = await sendJsonField('additionalFields.config', 'Config').call(
			context(''),
			request,
		);

		assert.deepEqual(result.body, { name: 'A' });
	});

	it('S1: with a body property: nested under it', async () => {
		const request: IHttpRequestOptions = { url: '/x', body: { name: 'A' } };

		const result = await sendJsonField('additionalFields.variables', 'Variables', 'variables').call(
			context('{"lead":"x"}'),
			request,
		);

		assert.deepEqual(result.body, { name: 'A', variables: { lead: 'x' } });
	});

	it('S1: without a body property: merged, node fields win', async () => {
		const request: IHttpRequestOptions = { url: '/x', body: { name: 'A' } };

		const result = await sendJsonField('additionalFields.config', 'Config').call(
			context('{"name":"B","llm":{"model":"m"}}'),
			request,
		);

		assert.deepEqual(result.body, { name: 'A', llm: { model: 'm' } });
	});

	it('S1: no body yet: becomes the object', async () => {
		const request: IHttpRequestOptions = { url: '/x' };

		const result = await sendJsonField('additionalFields.config', 'Config').call(
			context('{"a":1}'),
			request,
		);

		assert.deepEqual(result.body, { a: 1 });
	});
});
