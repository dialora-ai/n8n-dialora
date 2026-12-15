import type { IExecuteSingleFunctions, IHttpRequestOptions } from 'n8n-workflow';
import { assert, describe, it } from '../harness';
import {
	buildCallingWindow,
	sendCallingWindow,
} from '../../nodes/Dialora/resources/account/campaign/callingWindow';

describe('W1 buildCallingWindow sends a window only when days are picked', () => {
	it('W1: no days: no window', () => {
		assert.equal(buildCallingWindow({ callingStart: '08:00' }), undefined);
	});

	it('W1: empty days: no window', () => {
		assert.equal(buildCallingWindow({ callingDays: [] }), undefined);
	});

	it('W1: days with times: the window', () => {
		assert.deepEqual(
			buildCallingWindow({ callingDays: ['monday'], callingStart: '08:00', callingEnd: '12:00' }),
			{
				days: ['monday'],
				start_time: '08:00',
				end_time: '12:00',
			},
		);
	});
});

describe('MC/DC: W2 default times (time empty || missing) per bound', () => {
	it('W2: start and end missing: 09:00 to 17:00', () => {
		assert.deepEqual(buildCallingWindow({ callingDays: ['friday'] }), {
			days: ['friday'],
			start_time: '09:00',
			end_time: '17:00',
		});
	});

	it('W2: start "" end "18:00": start defaults, end kept', () => {
		const window = buildCallingWindow({
			callingDays: ['friday'],
			callingStart: '',
			callingEnd: '18:00',
		});

		assert.equal(window?.start_time, '09:00');
		assert.equal(window?.end_time, '18:00');
	});
});

describe('W3 sendCallingWindow adds calling_window to the body', () => {
	function context(additionalFields: object): IExecuteSingleFunctions {
		return { getNodeParameter: () => additionalFields } as unknown as IExecuteSingleFunctions;
	}

	it('W3: days picked: body keeps its fields and gains calling_window', async () => {
		const request: IHttpRequestOptions = { url: '/x', body: { title: 'T' } };

		const result = await sendCallingWindow.call(context({ callingDays: ['monday'] }), request);

		assert.deepEqual(result.body, {
			title: 'T',
			calling_window: { days: ['monday'], start_time: '09:00', end_time: '17:00' },
		});
	});

	it('W3: no days: body unchanged', async () => {
		const request: IHttpRequestOptions = { url: '/x', body: { title: 'T' } };

		const result = await sendCallingWindow.call(context({}), request);

		assert.deepEqual(result.body, { title: 'T' });
	});
});
