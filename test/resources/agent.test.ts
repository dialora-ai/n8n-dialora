import type { IExecuteSingleFunctions, IHttpRequestOptions } from 'n8n-workflow';
import { assert, describe, it } from '../harness';
import {
	parseLanguages,
	sendLanguages,
} from '../../nodes/Dialora/resources/account/agent/languages';

describe('A1 parseLanguages splits, trims and drops empties', () => {
	it('A1: "en-US, es-ES": both, trimmed', () => {
		assert.deepEqual(parseLanguages('en-US, es-ES'), ['en-US', 'es-ES']);
	});

	it('A1: an array from an expression: kept', () => {
		assert.deepEqual(parseLanguages(['en-US', ' fr-FR ']), ['en-US', 'fr-FR']);
	});

	it('A1: "en-US,,": empties dropped', () => {
		assert.deepEqual(parseLanguages('en-US,,'), ['en-US']);
	});
});

describe('A2 parseLanguages returns nothing when no language is left', () => {
	it('A2: "": undefined', () => {
		assert.equal(parseLanguages(''), undefined);
	});

	it('A2: " , ": undefined', () => {
		assert.equal(parseLanguages(' , '), undefined);
	});

	it('A2: undefined: undefined', () => {
		assert.equal(parseLanguages(undefined), undefined);
	});
});

describe('A3 sendLanguages sets body.languages only when there are some', () => {
	function context(value: unknown): IExecuteSingleFunctions {
		return { getNodeParameter: () => value } as unknown as IExecuteSingleFunctions;
	}

	it('A3: "en-US": body gains languages', async () => {
		const request: IHttpRequestOptions = { url: '/x', body: { name: 'Front desk' } };

		const result = await sendLanguages('languages').call(context('en-US'), request);

		assert.deepEqual(result.body, { name: 'Front desk', languages: ['en-US'] });
	});

	it('A3: "": body unchanged (a template supplies them)', async () => {
		const request: IHttpRequestOptions = { url: '/x', body: { template_id: 'tpl_1' } };

		const result = await sendLanguages('languages').call(context(''), request);

		assert.deepEqual(result.body, { template_id: 'tpl_1' });
	});
});
